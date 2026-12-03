import 'server-only';
import { cookies } from 'next/headers';
import { after } from 'next/server';
import { cache } from 'react';
import { WORKSPACE_CONFIG } from '../../lib/lurkaConfig';
import type {
  Board,
  ContactKind,
  ReadPost,
  RecentContact,
  Settings,
  ShellAccount,
  WorkspaceAccess,
  WorkspaceResult
} from '../../types';
import { getCargoUser } from '../cargo/auth';
import { getCurrent } from '../cargo/current';
import { AccessRefusedError, WorkspaceNotPickedError } from '../cargo/errors';
import { getSessionSecret } from '../cargo/settings';
import { getResultStore } from '../store/resultStore';
import { fixtureNow, getFixtureAnalysis, getFixtureBoard, getFixtureReadPosts } from './fixtures';
import { getDefaultSellsTo, saveDefaultSellsTo } from './live/appMeta';
import { getCredits, getMintedBuyCreditsURL } from './live/credits';
import {
  addCookieContact,
  decodeRecentContacts,
  encodeRecentContacts,
  RECENT_CONTACTS_COOKIE
} from './recentWrites/recentContactsCookie';
import {
  deleteWorkspacePost as deletePost,
  getPostBusyMessage as getBusyMessage,
  getWorkspaceResult as getReadResult,
  getWorkspaceBoard,
  listReadPosts
} from './workspaceReads';
import type { ContactLookup, WorkspaceContext } from './workspaceReads.types';
import {
  lookUpContact as lookUpPersonContact,
  startWorkspaceRead as startRead
} from './workspaceWrites';

/** Every post the user checked, in the app or from the command line, newest first. */
export const getReadPosts = cache(async (): Promise<ReadPost[]> => {
  const workspace = await openWorkspace();
  if (workspace.outcome === 'fixtures') return getFixtureReadPosts();
  return listReadPosts(workspace.api);
});

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: Math.ceil(WORKSPACE_CONFIG.recentWriteMilliseconds / 1000)
};

/** The signed-in workspace as the data layer acts on it, once per request. */
const getContext = cache(async (): Promise<WorkspaceContext | null> => {
  const workspace = await openWorkspace();
  if (workspace.outcome === 'fixtures') return null;
  return {
    api: workspace.api,
    workspaceUuid: workspace.workspaceUuid,
    store: getResultStore(),
    getReadPosts,
    cookieContacts: await getCookieContacts(workspace.workspaceUuid),
    runInBackground: (task) => after(task),
    getNow: () => Date.now()
  };
});

/** The board: everyone who could buy across every post read, warmest first. */
export const getBoard = cache(async (): Promise<Board> => {
  const context = await getContext();
  if (context === null) return getFixtureBoard();
  return getWorkspaceBoard(context);
});

/** What the sidebar shows: who, which workspace, credits and the two counts. */
export const getShellAccount = cache(async (): Promise<ShellAccount> => {
  const workspace = await openWorkspace();
  const [posts, board] = await Promise.all([getReadPosts(), getBoard()]);
  if (workspace.outcome === 'fixtures') {
    return {
      userName: 'Sam',
      workspaceName: 'Cargo',
      isFixtures: true,
      credits: {
        left: 482,
        planRemaining: 82,
        planIncluded: 100,
        additional: 400,
        resetsAt: '2026-12-01T00:00:00.000Z',
        buyURL: 'https://app.getcargo.io'
      },
      postCount: posts.length,
      peopleCount: board.people.length
    };
  }
  const [user, current, credits] = await Promise.all([
    getCargoUser(),
    workspace.api.workspaceManagement.workspace.getCurrent().catch(() => null),
    getCredits(workspace.api, workspace.workspaceUuid)
  ]);
  return {
    userName: user !== undefined ? (user.firstName !== '' ? user.firstName : user.name) : '',
    workspaceName: current !== null ? current.workspace.name : 'Cargo',
    isFixtures: false,
    credits,
    postCount: posts.length,
    peopleCount: board.people.length
  };
});

/** The clock pages show ages and warmth by: the fixtures' own, so they stay put. */
export async function getNow(): Promise<number> {
  const workspace = await getCurrent();
  return workspace.outcome === 'fixtures' ? fixtureNow : Date.now();
}

export async function getWorkspaceResult(postID: string): Promise<WorkspaceResult> {
  const context = await getContext();
  if (context === null) {
    const analysis = getFixtureAnalysis(postID);
    return analysis !== undefined
      ? { outcome: 'done', analysis, refreshFailure: null }
      : { outcome: 'notRead' };
  }
  return getReadResult(context, postID);
}

/** Unlocks a post for the signed-in user, or reads it again when `isFresh`. */
export async function startWorkspaceRead(
  postID: string,
  sellsTo: string | null,
  isFresh = false
): Promise<void> {
  const context = await getContext();
  if (context === null) return;
  await startRead(context, postID, sellsTo, isFresh);
}

/**
 * Looks up one person's email or phone when the user asks. The answer also rides in the
 * browser's cookie for a couple of minutes, so the refresh that follows shows it on any
 * instance before Cargo's reads return it.
 */
export async function lookUpContact(handle: string, kind: ContactKind): Promise<ContactLookup> {
  const context = await getContext();
  if (context === null) {
    return { outcome: 'refused', message: 'Test fixtures look nobody up.' };
  }
  const { lookup, recent } = await lookUpPersonContact(context, handle, kind);
  const secret = getSessionSecret();
  if (recent !== null && secret !== undefined) {
    const contacts = addCookieContact(context.cookieContacts, recent);
    (await cookies()).set(
      RECENT_CONTACTS_COOKIE,
      encodeRecentContacts(contacts, secret),
      COOKIE_OPTIONS
    );
  }
  return lookup;
}

/** Settings: who is signed in, the workspace and its credits, and what the user sells. */
export async function getSettings(): Promise<Settings> {
  const workspace = await openWorkspace();
  const account = await getShellAccount();
  if (workspace.outcome === 'fixtures') {
    return { ...pickAccount(account), email: 'you@example.com', sellsTo: '' };
  }
  const [user, sellsTo] = await Promise.all([getCargoUser(), getDefaultSellsTo(workspace.api)]);
  return {
    ...pickAccount(account),
    userName: user !== undefined ? user.name : account.userName,
    email: user !== undefined ? user.email : '',
    sellsTo
  };
}

/** Saves what the user sells; empty goes back to a guess from each post. */
export async function setDefaultSellsTo(sellsTo: string): Promise<void> {
  const workspace = await openWorkspace();
  if (workspace.outcome === 'fixtures') return;
  await saveDefaultSellsTo(workspace.api, sellsTo.trim());
}

/**
 * Deletes a post from the user's workspace: it leaves Posts, its people leave People unless
 * another post has them, and its rows leave the workspace model.
 */
export async function deleteWorkspacePost(postID: string): Promise<void> {
  const context = await getContext();
  if (context === null) return;
  await deletePost(context, postID);
}

/** Why a post cannot be read again or deleted right now, or null when it can. */
export async function getPostBusyMessage(postID: string): Promise<string | null> {
  const context = await getContext();
  if (context === null) return null;
  return getBusyMessage(context, postID);
}

/** Where Buy credits goes: Cargo's buy page with a short-lived token, minted on the click. */
export async function getBuyCreditsURL(): Promise<string> {
  const workspace = await openWorkspace();
  if (workspace.outcome === 'fixtures') return 'https://app.getcargo.io';
  return getMintedBuyCreditsURL(workspace.api, workspace.workspaceUuid);
}

async function openWorkspace(): Promise<WorkspaceAccess> {
  const current = await getCurrent();
  if (current.outcome === 'fixtures') return { outcome: 'fixtures' };
  if (current.outcome === 'signedOut') throw new AccessRefusedError(401, 'Sign in to continue.');
  if (current.outcome === 'notPicked') throw new WorkspaceNotPickedError();
  return {
    outcome: 'live',
    api: current.session.api,
    workspaceUuid: current.session.workspaceUuid
  };
}

async function getCookieContacts(workspaceUuid: string): Promise<RecentContact[]> {
  const secret = getSessionSecret();
  if (secret === undefined) return [];
  const cookie = (await cookies()).get(RECENT_CONTACTS_COOKIE);
  return decodeRecentContacts(
    cookie !== undefined ? cookie.value : undefined,
    secret,
    workspaceUuid,
    Date.now()
  );
}

function pickAccount(account: ShellAccount) {
  return {
    isFixtures: account.isFixtures,
    userName: account.userName,
    workspaceName: account.workspaceName,
    credits: account.credits
  };
}
