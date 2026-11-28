import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Organization, ResponseCookie } from '../../../types';
import {
  emptyRecentWrites,
  mergeRecentWrites,
  rememberOrganization
} from '../recentWrites/recentWriteStore';
import { decodeRecentWrites, encodeRecentWrites } from '../recentWrites/recentWritesCookie';
import { listRecentSaves } from '../recentWrites/withRecentWrites';
import { openLiveSession } from './session';

const sessionOptions = {
  accessToken: 'user-token',
  workspaceUuid: 'workspace-uuid',
  cookieSecret: 'cookie-secret'
};
const recentWritesSecret = 'cookie-secret:workspace-uuid';

function serializeCookie(cookie: ResponseCookie): string {
  const attributes = [
    `${cookie.name}=${encodeURIComponent(cookie.value)}`,
    `Path=${cookie.path}`,
    `Max-Age=${cookie.maxAge}`,
    cookie.httpOnly ? 'HttpOnly' : null,
    cookie.secure ? 'Secure' : null,
    'SameSite=Lax'
  ];
  return attributes.filter((attribute) => attribute !== null).join('; ');
}
const incomingCookies = new Map<string, string>();

vi.mock('next/headers', () => ({
  cookies: async () => ({
    getAll: () => [...incomingCookies].map(([name, value]) => ({ name, value }))
  })
}));

vi.mock('@cargo-ai/api', () => ({ buildApi: () => buildLaggingApi() }));

const cacheTag = vi.fn();
const revalidateTag = vi.fn();

vi.mock('next/cache', () => ({
  cacheLife: () => undefined,
  cacheTag: (tag: string) => cacheTag(tag),
  revalidateTag: (tag: string, profile: unknown) => revalidateTag(tag, profile)
}));

const savedOrganization = {
  organizationID: '41592649210',
  name: 'Northwind',
  isSaved: true,
  isInCRM: false,
  crmOwnerName: null
} as Organization;

const dayMilliseconds = 86_400_000;

function daysAgo(dayCount: number): string {
  return new Date(Date.now() - dayCount * dayMilliseconds).toISOString();
}

const eventRows = [
  {
    id: 'event-funding',
    organization_id: '41592649210',
    contact_id: 'contact-ana',
    moment_slug: 'raised-money',
    summary: 'Northwind raised a Series B',
    source_label: 'News',
    source_url: 'https://news.example.com/northwind',
    occurred_at: { value: daysAgo(2) }
  },
  {
    id: 'event-post',
    organization_id: '41592650001',
    contact_id: 'contact-leo',
    moment_slug: 'posted-about-problem',
    summary: 'Leo posted about slow lead routing',
    source_label: 'LinkedIn',
    source_url: 'https://linkedin.example.com/posts/leo',
    occurred_at: { value: daysAgo(1) }
  }
];

const organizationRows = [
  {
    id: '41592649210',
    name: 'Northwind',
    website: 'https://northwind.com',
    organization_score: 83,
    is_saved: false,
    is_in_crm: false
  },
  {
    id: '41592650001',
    name: 'Contoso',
    website: 'https://contoso.com',
    organization_score: 71,
    is_saved: false,
    is_in_crm: false
  }
];

const contactRows = [
  {
    id: 'contact-ana',
    account_id: '41592649210',
    name: 'Ana Ruiz',
    title: 'VP Sales',
    lead_score: 64,
    last_active_at: { value: daysAgo(1) }
  },
  {
    id: 'contact-leo',
    account_id: '41592650001',
    name: 'Leo Martin',
    title: 'Head of RevOps',
    lead_score: 58,
    last_active_at: { value: daysAgo(1) }
  }
];

function answerQuery(query: string): Record<string, unknown>[] {
  if (query.includes('AS total_count FROM signal_companies')) return [{ total_count: 40 }];
  if (query.includes('FROM signal_people AS contacts')) return contactRows;
  const bulkID = query.match(/WHERE id = '(bulk-\d+)'/)?.[1];
  if (bulkID) return [{ id: bulkID, name: bulkID, is_saved: false }];
  if (query.includes('organizations_with_stats')) {
    return organizationRows.filter(
      (row) => !query.includes('WHERE id = ') || query.includes(`WHERE id = '${row.id}'`)
    );
  }
  if (query.includes('SELECT * FROM object.tiltly_feed_events')) {
    return eventRows.filter(
      (row) =>
        !query.includes('organization_id =') ||
        query.includes(`organization_id = '${row.organization_id}'`)
    );
  }
  return [];
}

function buildLaggingApi() {
  return {
    oauth: { meta: { get: async () => undefined, set: async () => undefined } },
    storage: {
      query: { execute: async ({ query }: { query: string }) => ({ rows: answerQuery(query) }) },
      model: {
        all: async () => ({
          models: [
            {
              uuid: 'funding-uuid',
              slug: 'tiltly_signal_fundraising',
              name: 'Funding',
              extractorSlug: 'listenFundraising',
              config: {}
            },
            { slug: 'tiltly_organizations', uuid: 'organizations-uuid', config: {} },
            { slug: 'tiltly_company_state', uuid: 'company-state-uuid', config: {} }
          ]
        })
      },
      record: { update: async () => ({ record: {} }), create: async () => ({ record: {} }) },
      column: { insertCustomValues: async () => ({}) }
    },
    userManagement: {
      user: { getCurrent: async () => ({ user: { firstName: 'Camille', lastName: 'Martin' } }) }
    },
    workspaceManagement: {
      workspace: {
        getCurrent: async () => ({ workspace: { name: 'Northwind', uuid: 'workspace-uuid' } })
      }
    },
    connection: { connector: { list: async () => ({ connectors: [] }) } }
  };
}

function storeInBrowser(cookies: ResponseCookie[]) {
  for (const cookie of cookies) {
    if (cookie.maxAge === 0) incomingCookies.delete(cookie.name);
    else incomingCookies.set(cookie.name, cookie.value);
  }
}

function readBrowserWrites() {
  return mergeRecentWrites(
    [...incomingCookies.values()].map((value) =>
      decodeRecentWrites(value, recentWritesSecret, Date.now())
    )
  );
}

describe('openLiveSession', () => {
  beforeEach(() => {
    incomingCookies.clear();
  });

  it('sets a recent-writes cookie with the attributes the live save returned (capture 01)', async () => {
    const session = await openLiveSession(sessionOptions);
    await session.client.saveOrganization('41592649210', true);
    const cookies = session.getResponseCookies();
    expect(cookies.map(serializeCookie)).toEqual([
      expect.stringMatching(
        /^tiltly-recent-[\w-]+=[\w-]+\.[\w-]+; Path=\/; Max-Age=60; HttpOnly; Secure; SameSite=Lax$/
      )
    ]);
    storeInBrowser(cookies);
    expect(readBrowserWrites().organizations['41592649210']?.changes.isSaved).toBe(true);
  });

  it('reads the change back on the next request without sending the cookie again', async () => {
    const writes = rememberOrganization(emptyRecentWrites, savedOrganization, Date.now());
    incomingCookies.set('tiltly-recent-saved', encodeRecentWrites(writes, recentWritesSecret));
    const session = await openLiveSession(sessionOptions);
    const page = await session.client.listOrganizations({
      view: 'saved',
      search: '',
      scoreBand: 'any',
      industry: '',
      sortBy: 'organizationScore',
      sortDirection: 'descending',
      limit: 25,
      offset: 0
    } as never);
    expect(page.items.find((item) => item.organizationID === '41592649210')?.isSaved).toBe(true);
    expect(session.getResponseCookies()).toEqual([]);
  });

  it('keeps an unsave when a slower request that started before it finishes later', async () => {
    const saveSession = await openLiveSession(sessionOptions);
    await saveSession.client.saveOrganization('41592649210', true);
    storeInBrowser(saveSession.getResponseCookies());

    const slowerSession = await openLiveSession(sessionOptions);
    const unsaveSession = await openLiveSession(sessionOptions);
    await unsaveSession.client.saveOrganization('41592649210', false);
    storeInBrowser(unsaveSession.getResponseCookies());
    await slowerSession.client.saveOrganization('41592650001', true);
    storeInBrowser(slowerSession.getResponseCookies());

    expect(listRecentSaves(readBrowserWrites(), Date.now())).toEqual({
      savedOrganizationIDs: ['41592650001'],
      unsavedOrganizationIDs: ['41592649210']
    });
  });

  it('keeps at most 10 change cookies, dropping the oldest, when a rep saves many companies in a minute', async () => {
    for (let index = 0; index < 14; index += 1) {
      vi.setSystemTime(new Date('2026-11-21T06:00:00.000Z').getTime() + index * 1000);
      const session = await openLiveSession(sessionOptions);
      await session.client.saveOrganization(`bulk-${index}`, true);
      storeInBrowser(session.getResponseCookies());
    }
    vi.useRealTimers();

    const cookieHeader = [...incomingCookies].map(([name, value]) => `${name}=${value}`).join('; ');
    const browserWrites = mergeRecentWrites(
      [...incomingCookies.values()].map((value) =>
        decodeRecentWrites(
          value,
          recentWritesSecret,
          new Date('2026-11-21T06:00:14.000Z').getTime()
        )
      )
    );
    expect(incomingCookies.size).toBe(10);
    expect(cookieHeader.length).toBeLessThan(4096);
    expect(Object.keys(browserWrites.organizations).sort()).toEqual(
      [...Array(10).keys()].map((index) => `bulk-${index + 4}`).sort()
    );
  });

  it('sets no cookie when the rep has no recent changes', async () => {
    const session = await openLiveSession(sessionOptions);
    expect(session.getResponseCookies()).toEqual([]);
  });

  it('ignores a cookie signed with another workspace token', async () => {
    const writes = rememberOrganization(emptyRecentWrites, savedOrganization, Date.now());
    incomingCookies.set('tiltly-recent-saved', encodeRecentWrites(writes, 'another-token'));
    await openLiveSession(sessionOptions);
    expect(readBrowserWrites()).toEqual(emptyRecentWrites);
  });
});

describe('recent writes from another workspace', () => {
  beforeEach(() => {
    incomingCookies.clear();
  });

  it('ignores them and reads from the shared cache', async () => {
    cacheTag.mockClear();
    const writes = rememberOrganization(emptyRecentWrites, savedOrganization, Date.now());
    incomingCookies.set(
      'tiltly-recent-saved',
      encodeRecentWrites(writes, 'cookie-secret:other-workspace')
    );
    await (await openLiveSession(sessionOptions)).client.getToday();
    expect(cacheTag).toHaveBeenCalled();
  });
});

describe('shared cache of Cargo reads', () => {
  beforeEach(() => {
    incomingCookies.clear();
    cacheTag.mockClear();
    revalidateTag.mockClear();
  });

  it('serves a rep with no recent changes from the shared cache', async () => {
    await (await openLiveSession(sessionOptions)).client.getToday();

    expect(cacheTag).toHaveBeenCalled();
  });

  it('reads Cargo directly for a rep who changed something in the last minute', async () => {
    const writes = rememberOrganization(emptyRecentWrites, savedOrganization, Date.now());
    incomingCookies.set('tiltly-recent-saved', encodeRecentWrites(writes, recentWritesSecret));

    const today = await (await openLiveSession(sessionOptions)).client.getToday();

    expect(cacheTag).not.toHaveBeenCalled();
    expect(today.items.map((item) => item.organization.name)).toEqual(['Northwind']);
  });

  it('expires the shared cache as soon as settings change', async () => {
    const session = await openLiveSession(sessionOptions);
    await session.client.updateSettings({ sellerDescription: 'Payroll software for clinics.' });

    expect(revalidateTag).toHaveBeenCalledWith(expect.any(String), { expire: 0 });
  });

  it('expires the shared cache after an import', async () => {
    const session = await openLiveSession(sessionOptions);
    await session.client.importRecords({ organizations: [], contacts: [] });

    expect(revalidateTag).toHaveBeenCalledWith(expect.any(String), { expire: 0 });
  });
});
