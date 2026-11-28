import { describe, expect, it } from 'vitest';
import type { Organization, OrganizationListQuery, SuggestedMessage } from '../../../types';
import type { CargoClient, RecentSaves } from '../client.types';
import { emptyRecentWrites, recentWriteLifetimeMs, rememberOrganization } from './recentWriteStore';
import type { RecentWrites } from './recentWrites.types';
import { decodeRecentWrites, encodeRecentWrites } from './recentWritesCookie';
import { listRecentSaves, withRecentWrites } from './withRecentWrites';

const secret = 'workspace-token';

const storedOrganization = {
  organizationID: 'org-1',
  name: 'Northwind',
  isSaved: false,
  isInCRM: false,
  crmOwnerName: null
} as Organization;

const storedMessage: SuggestedMessage = { text: 'Version 0', variantIndex: 0 };

const receivedMessages: (SuggestedMessage | null)[] = [];

const firstWriteCount = { count: 0 };

function buildLaggingClient(): CargoClient {
  return {
    getToday: async () => ({
      userFirstName: 'Camille',
      items: [{ organization: storedOrganization }],
      quietOrganizationCount: 0,
      foundCompanyCount: 0,
      week: { worthHelloCount: 0, reachedCount: 0, repliedCount: 0 }
    }),
    listOrganizations: async () => ({ items: [storedOrganization], total: 1 }),
    getOrganization: async () => ({
      organization: storedOrganization,
      whyNow: { eventID: 'event-1' },
      suggestedMessage: storedMessage,
      feedback: null
    }),
    writeFirstMessage: async () => {
      firstWriteCount.count += 1;
      return { text: 'First version', variantIndex: 0 };
    },
    rewriteMessage: async (_: string, currentMessage?: SuggestedMessage | null) => {
      receivedMessages.push(currentMessage ?? null);
      const variantIndex = (currentMessage ?? storedMessage).variantIndex + 1;
      return { text: `Version ${variantIndex}`, variantIndex };
    },
    recordFeedback: async (_: string, isUseful: boolean) => isUseful,
    saveOrganization: async (_: string, shouldSave: boolean) => ({
      ...storedOrganization,
      isSaved: shouldSave
    }),
    addOrganizationToCRM: async () => ({
      ...storedOrganization,
      isInCRM: true,
      crmOwnerName: 'Camille Martin'
    })
  } as unknown as CargoClient;
}

function reload(writes: RecentWrites, now: number) {
  const cookie = encodeRecentWrites(writes, secret);
  return withRecentWrites(buildLaggingClient(), decodeRecentWrites(cookie, secret, now), () => now)
    .client;
}

describe('recent changes while Cargo reads lag', () => {
  it('a reload shows a saved company on every page', async () => {
    const first = withRecentWrites(buildLaggingClient(), emptyRecentWrites, () => 0);
    await first.client.saveOrganization('org-1', true);

    const client = reload(first.getRecentWrites(), 1_000);

    expect((await client.getOrganization('org-1'))?.organization.isSaved).toBe(true);
    expect((await client.getToday()).items[0]?.organization.isSaved).toBe(true);
    const query = { view: 'all' } as Parameters<CargoClient['listOrganizations']>[0];
    expect((await client.listOrganizations(query)).items[0]?.isSaved).toBe(true);
  });

  it('the Saved tab asks Cargo to include a just-saved company, then leave it out once unsaved', async () => {
    const requestedSaves: RecentSaves[] = [];
    const laggingClient = buildLaggingClient();
    const session = withRecentWrites(
      {
        ...laggingClient,
        listOrganizations: async (query, recentSaves) => {
          if (recentSaves) requestedSaves.push(recentSaves);
          return laggingClient.listOrganizations(query, recentSaves);
        }
      },
      emptyRecentWrites,
      () => 0
    );
    const savedQuery = { view: 'saved' } as OrganizationListQuery;

    await session.client.saveOrganization('org-1', true);
    await session.client.listOrganizations(savedQuery);
    await session.client.saveOrganization('org-1', false);
    await session.client.listOrganizations(savedQuery);

    expect(requestedSaves).toEqual([
      { savedOrganizationIDs: ['org-1'], unsavedOrganizationIDs: [] },
      { savedOrganizationIDs: [], unsavedOrganizationIDs: ['org-1'] }
    ]);
  });

  it('the Saved tab stops adding a company once Cargo has had time to catch up', () => {
    const writes = rememberOrganization(
      emptyRecentWrites,
      { ...storedOrganization, isSaved: true },
      0
    );

    expect(listRecentSaves(writes, recentWriteLifetimeMs + 1)).toEqual({
      savedOrganizationIDs: [],
      unsavedOrganizationIDs: []
    });
  });

  it('the newer change wins', async () => {
    const session = withRecentWrites(buildLaggingClient(), emptyRecentWrites, () => 0);
    await session.client.saveOrganization('org-1', true);
    await session.client.saveOrganization('org-1', false);

    const client = reload(session.getRecentWrites(), 1_000);

    expect((await client.getOrganization('org-1'))?.organization.isSaved).toBe(false);
  });

  it('changes stop showing once Cargo has had time to catch up', async () => {
    const first = withRecentWrites(buildLaggingClient(), emptyRecentWrites, () => 0);
    await first.client.addOrganizationToCRM('org-1');

    const client = reload(first.getRecentWrites(), recentWriteLifetimeMs + 1);

    expect((await client.getOrganization('org-1'))?.organization.isInCRM).toBe(false);
  });

  it('a reload keeps the answer to "Was this useful"', async () => {
    const first = withRecentWrites(buildLaggingClient(), emptyRecentWrites, () => 0);
    await first.client.recordFeedback('org-1', false);

    const client = reload(first.getRecentWrites(), 1_000);

    expect((await client.getOrganization('org-1'))?.feedback).toBe(false);
  });

  it('a reload shows the rewritten message and the next rewrite starts from it', async () => {
    receivedMessages.length = 0;
    const first = withRecentWrites(buildLaggingClient(), emptyRecentWrites, () => 0);
    await first.client.rewriteMessage('org-1');

    const client = reload(first.getRecentWrites(), 1_000);
    const shown = (await client.getOrganization('org-1'))?.suggestedMessage;
    await client.rewriteMessage('org-1');

    expect(shown).toEqual({ text: 'Version 1', variantIndex: 1 });
    expect(receivedMessages).toEqual([null, { text: 'Version 1', variantIndex: 1 }]);
  });

  it('opening the company again in the next minute does not write a second first message', async () => {
    firstWriteCount.count = 0;
    const first = withRecentWrites(buildLaggingClient(), emptyRecentWrites, () => 0);
    await first.client.writeFirstMessage('org-1');

    const client = reload(first.getRecentWrites(), 1_000);

    expect(await client.writeFirstMessage('org-1')).toEqual({
      text: 'First version',
      variantIndex: 0
    });
    expect(firstWriteCount.count).toBe(1);
  });

  it('a rewritten message gives way to the stored one once Cargo has caught up', async () => {
    const first = withRecentWrites(buildLaggingClient(), emptyRecentWrites, () => 0);
    await first.client.rewriteMessage('org-1');
    await first.client.rewriteMessage('org-1');

    const client = reload(first.getRecentWrites(), recentWriteLifetimeMs + 1);

    expect((await client.getOrganization('org-1'))?.suggestedMessage).toEqual(storedMessage);
  });

  it('ignores a cookie that was changed or signed for another workspace', () => {
    const writes = withRecentWrites(buildLaggingClient(), emptyRecentWrites, () => 0);
    const cookie = encodeRecentWrites(writes.getRecentWrites(), secret);
    const [payload] = cookie.split('.');

    expect(decodeRecentWrites(`${payload}.forged`, secret, 0)).toEqual(emptyRecentWrites);
    expect(decodeRecentWrites(cookie, 'other-token', 0)).toEqual(emptyRecentWrites);
  });
});
