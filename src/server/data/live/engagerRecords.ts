import 'server-only';
import type { Api } from '@cargo-ai/api';
import { z } from 'zod';
import { checkIsBuyer } from '../../../lib/buyerRule';
import { getTitle } from '../../../lib/company';
import { parseJSON } from '../../../lib/json';
import { workspaceConfig } from '../../../lib/lurkaConfig';
import { notChecked } from '../../../lib/promoter';
import {
  zodEngagerEngagements,
  zodEngagerRow,
  zodEngagerRowPost,
  zodRecordIDs
} from '../../../lib/validators';
import type { EngagerSource, JudgedPerson, PostAnalysis, ReadKey } from '../../../types';
import { engagerModelSlug, engagerTable } from './engagerColumns';

const bulkSize = 500;

/**
 * One model row per person, as the engagers model declares its columns. The post and the read
 * ride on every row, so the posts the command line saves can be listed and opened in the app.
 */
export function buildEngagerRow(
  analysis: PostAnalysis,
  person: JudgedPerson,
  source: EngagerSource
) {
  const { post, judgedAt } = analysis;
  const times = person.engagements.map((engagement) => engagement.at).filter((at) => at !== '');
  return {
    post_id: post.postID,
    handle: person.handle,
    name: person.name,
    bio: person.bio,
    title: person.title,
    company: person.company !== null ? person.company.name : '',
    company_domain: person.company !== null ? person.company.domain : '',
    company_source: person.company !== null ? person.company.source : '',
    website: person.website,
    profile_image_url: person.profileImageURL,
    followers_count: person.followersCount,
    role: person.judgement.role,
    buyer_score: person.judgement.buyerScore,
    genuine_interest: person.judgement.genuineInterest,
    is_buyer: person.isBuyer,
    set_aside: person.promoter.isSetAside,
    set_aside_reason: person.promoter.reason,
    engagements: JSON.stringify(person.engagements),
    last_engaged_at: times.length > 0 ? [...times].sort().reverse()[0] : judgedAt,
    email: person.email,
    email_status: person.emailStatus,
    phone: person.phone,
    phone_status: person.phoneStatus,
    judged_at: judgedAt,
    post_text: post.text,
    post_created_at: post.createdAt,
    post_view_count: post.viewCount,
    post_reply_count: post.replyCount,
    post_repost_count: post.repostCount,
    post_quote_count: post.quoteCount,
    post_author_handle: post.authorHandle,
    post_author_name: post.authorName,
    post_author_image_url: post.authorImageURL,
    engaged_count: analysis.counts.engaged,
    sells_to: analysis.sellsTo,
    source
  };
}

async function findModelUuid(api: Api): Promise<string> {
  const { models } = await api.storage.model.all();
  const model = models.find((candidate) => candidate.slug === engagerModelSlug);
  if (model === undefined) throw new Error('The Lurka model is missing. Open the app again.');
  return model.uuid;
}

/** Appends this read's rows: a post read twice keeps both reads, told apart by judged_at. */
export async function writeEngagers(
  api: Api,
  analysis: PostAnalysis,
  source: EngagerSource
): Promise<void> {
  const modelUuid = await findModelUuid(api);
  const rows = analysis.people.map((person) => buildEngagerRow(analysis, person, source));
  const batches = Array.from({ length: Math.ceil(rows.length / bulkSize) }, (_, index) =>
    rows.slice(index * bulkSize, (index + 1) * bulkSize)
  );
  for (const batch of batches) {
    await api.storage.record.createBulk({ modelUuid, records: batch.map((data) => ({ data })) });
  }
  await refreshEngagers(api, modelUuid);
}

/** A model row back into a person: the model is where a signed-in read lives. */
export function parseEngagerRow(row: unknown): JudgedPerson {
  const raw = zodEngagerRow.parse(row);
  const judgement = {
    role: raw.role,
    roleConfidence: 0,
    buyerScore: raw.buyer_score,
    genuineInterest: raw.genuine_interest
  };
  const promoter = { ...notChecked, isSetAside: raw.set_aside, reason: raw.set_aside_reason };
  const engagements = zodEngagerEngagements.catch([]).parse(parseJSON(raw.engagements));
  const source =
    raw.company_source === 'bio' || raw.company_source === 'website' ? raw.company_source : null;
  return {
    handle: raw.handle,
    name: raw.name,
    bio: raw.bio,
    // Titles stored before the job check could be a place or a motto; the check drops those.
    title: getTitle(raw.title),
    company:
      source !== null && raw.company !== ''
        ? {
            name: raw.company,
            key: raw.company
              .replace(/^@/, '')
              .toLowerCase()
              .replace(/[^a-z0-9]/g, ''),
            domain: raw.company_domain,
            source
          }
        : null,
    website: raw.website,
    profileImageURL: raw.profile_image_url,
    followersCount: raw.followers_count,
    engagements,
    judgement,
    promoter,
    isBuyer: checkIsBuyer(judgement, promoter),
    email: raw.email,
    // Still pending: whether a lookup is alive to answer it is the store's to say (settlePendingEmails).
    emailStatus: raw.email_status,
    phone: raw.phone,
    phoneStatus: raw.phone_status
  };
}

function quoteText(text: string): string {
  return `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

function buildReadCondition(read: ReadKey): string {
  return `(post_id = ${quoteText(read.postID)} AND judged_at = TIMESTAMP(${quoteText(read.judgedAt)}))`;
}

/**
 * Splits reads into groups whose rows fit one query's LIMIT, so no read comes back cut short.
 * A read bigger than the limit alone gets a query of its own.
 */
export function groupReadsForQueries<Read extends { peopleCount: number }>(
  reads: Read[],
  rowLimit: number
): Read[][] {
  return reads.reduce<{ groups: Read[][]; rows: number }>(
    (state, read) => {
      const last = state.groups[state.groups.length - 1];
      if (last !== undefined && state.rows + read.peopleCount <= rowLimit) {
        last.push(read);
        return { groups: state.groups, rows: state.rows + read.peopleCount };
      }
      return { groups: [...state.groups, [read]], rows: read.peopleCount };
    },
    { groups: [], rows: 0 }
  ).groups;
}

/**
 * The people of several reads, from the model, by post: one query for all of them unless their
 * rows pass `workspaceConfig.rowsPerQuery`. Cargo reads lag writes by up to a minute.
 */
export async function getReadsEngagers(
  api: Api,
  reads: (ReadKey & { peopleCount: number })[]
): Promise<Map<string, JudgedPerson[]>> {
  const limit = workspaceConfig.rowsPerQuery;
  const groups = groupReadsForQueries(reads, limit);
  const answers = await Promise.all(
    groups.map(async (group) => {
      const where = group.map(buildReadCondition).join(' OR ');
      const rowLimit = Math.max(
        limit,
        group.reduce((sum, read) => sum + read.peopleCount, 0)
      );
      const { rows } = await api.storage.query.execute({
        query: `SELECT * FROM ${engagerTable} WHERE ${where} LIMIT ${rowLimit}`
      });
      return z.array(z.unknown()).catch([]).parse(rows);
    })
  );
  const byPost = new Map<string, JudgedPerson[]>();
  for (const row of answers.flat()) {
    const postID = zodEngagerRowPost.parse(row).post_id;
    const people = byPost.get(postID);
    if (people !== undefined) people.push(parseEngagerRow(row));
    else byPost.set(postID, [parseEngagerRow(row)]);
  }
  return byPost;
}

/**
 * Waits until a query returns every row of a read just written, so the rows can be updated:
 * an update finds its rows with a query, and a query lags the write. Says whether they came.
 */
export async function waitForReadRows(
  api: Api,
  read: ReadKey,
  rowCount: number,
  attemptsLeft: number = workspaceConfig.rowWaitAttempts,
  wait: (milliseconds: number) => Promise<void> = waitFor
): Promise<boolean> {
  const ids = await findRowIDs(api, buildReadCondition(read));
  if (ids.length >= rowCount) return true;
  if (attemptsLeft <= 1) return false;
  await wait(workspaceConfig.rowWaitMilliseconds);
  return waitForReadRows(api, read, rowCount, attemptsLeft - 1, wait);
}

function waitFor(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function findRowIDs(api: Api, where: string): Promise<string[]> {
  const { rows } = await api.storage.query.execute({
    query: `SELECT id FROM ${engagerTable} WHERE ${where} LIMIT 10000`
  });
  return zodRecordIDs.parse(rows).map((row) => row.id);
}

function chunk<Item>(items: Item[]): Item[][] {
  return Array.from({ length: Math.ceil(items.length / bulkSize) }, (_, index) =>
    items.slice(index * bulkSize, (index + 1) * bulkSize)
  );
}

/** Writes a contact found for someone onto every row of theirs, on every post and read. */
export async function updateEngagerContact(
  api: Api,
  handle: string,
  data: { email: string; email_status: string } | { phone: string; phone_status: string }
): Promise<void> {
  const [modelUuid, ids] = await Promise.all([
    findModelUuid(api),
    findRowIDs(api, `handle = ${quoteText(handle)}`)
  ]);
  for (const batch of chunk(ids)) {
    await api.storage.record.updateBulk({ modelUuid, records: batch.map((id) => ({ id, data })) });
  }
  await refreshEngagers(api, modelUuid);
}

/** Removes every read of a post from the model. */
export async function removePostEngagers(api: Api, postID: string): Promise<void> {
  const [modelUuid, ids] = await Promise.all([
    findModelUuid(api),
    findRowIDs(api, `post_id = ${quoteText(postID)}`)
  ]);
  for (const batch of chunk(ids)) {
    await api.storage.record.removeBulk({ modelUuid, ids: batch });
  }
  await refreshEngagers(api, modelUuid);
}

/**
 * Asks Cargo to merge what was just written into the model, so the next query sees it. Cargo
 * stages writes and merges them only when someone reads, and a query never waits for that
 * merge, so without this a new read stays invisible to queries for 20 to 60 seconds. The write
 * already happened: a refresh that fails or runs long is logged and the app goes on.
 */
async function refreshEngagers(api: Api, modelUuid: string): Promise<void> {
  const timer = { handle: setTimeout(() => undefined, 0) };
  const timedOut = new Promise<'timedOut'>((resolve) => {
    timer.handle = setTimeout(() => resolve('timedOut'), workspaceConfig.modelRefreshMilliseconds);
  });
  try {
    const outcome = await Promise.race([api.storage.model.refresh(modelUuid), timedOut]);
    if (outcome === 'timedOut') {
      console.warn(
        `The Lurka model took over ${workspaceConfig.modelRefreshMilliseconds} ms to refresh.`
      );
    }
  } catch (error) {
    console.warn(`Could not refresh the Lurka model: ${String(error)}`);
  } finally {
    clearTimeout(timer.handle);
  }
}
