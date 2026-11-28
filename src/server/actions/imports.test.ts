import { beforeEach, describe, expect, it, vi } from 'vitest';
import { importCsvFiles } from './imports';

type RecordedCall = {
  endpoint: string;
  payload: unknown;
};

const setCookieNames: string[] = [];
const calls: RecordedCall[] = [];

const refresh = vi.hoisted(() => vi.fn());

vi.mock('next/cache', () => ({
  refresh,
  cacheLife: () => undefined,
  cacheTag: () => undefined,
  revalidateTag: () => undefined
}));

vi.mock('../cargo/auth', () => ({ getCargoAccessToken: async () => 'user-token' }));

vi.mock('../cargo/selection', () => ({
  getSelectedWorkspaceUuid: async () => 'workspace-uuid'
}));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: () => undefined,
    getAll: () => [],
    set: ({ name }: { name: string }) => {
      setCookieNames.push(name);
    }
  })
}));

vi.mock('@cargo-ai/api', () => ({ buildApi: () => buildApi() }));

const existingOrganizationRows = [
  { id: '41592649210', website: 'https://northwind.com', first_seen_at: '2026-11-01' }
];

function answerQuery(query: string): Record<string, unknown>[] {
  if (query.includes('FROM object.tiltly_organizations')) return existingOrganizationRows;
  return [];
}

function buildApi() {
  return {
    storage: {
      query: { execute: async ({ query }: { query: string }) => ({ rows: answerQuery(query) }) },
      model: {
        all: async () => ({
          models: [
            { slug: 'tiltly_organizations', uuid: 'organizations-uuid' },
            { slug: 'tiltly_contacts', uuid: 'contacts-uuid' }
          ]
        })
      },
      column: {
        insertCustomValuesBulk: async (payload: unknown) => {
          calls.push({ endpoint: 'insertCustomValuesBulk', payload });
          return {};
        }
      },
      record: {
        createBulk: async (payload: { modelUuid: string; records: unknown[] }) => {
          calls.push({ endpoint: 'createBulk', payload });
          return {
            records: payload.records.map((_, index) => ({ id: `${payload.modelUuid}-${index}` }))
          };
        }
      }
    }
  };
}

const organizationsCsv = [
  'Organization Name,Website,Industry,Employee Count,LinkedIn URL,Location',
  'Northwind,https://northwind.com,Software,120,,Paris',
  'Test B,https://test-import-b.example,Software,12,,Lyon'
].join('\n');

const contactsCsv = [
  'First Name,Last Name,Email,Job Title,Organization Domain',
  'Ana,Ruiz,ana@test-import-b.example,VP Sales,',
  'Leo,Martin,leo@elsewhere.example,Head of RevOps,'
].join('\n');

describe('importing CSV files from the app', () => {
  beforeEach(() => {
    setCookieNames.length = 0;
    calls.length = 0;
    refresh.mockClear();
    vi.stubEnv('TILTLY_DEMO', 'false');
    vi.stubEnv('AUTH_SESSION_SECRET', 'cookie-secret');
  });

  it('adds only new companies and the people who work at one, then refreshes the page', async () => {
    const result = await importCsvFiles({ organizationsCsv, contactsCsv });

    expect(result).toMatchObject({
      isOk: true,
      data: { addedOrganizationCount: 1, addedContactCount: 1, skippedContactCount: 1 }
    });
    const created = calls.filter((call) => call.endpoint === 'createBulk');
    expect(created.map((call) => call.payload)).toMatchObject([
      { modelUuid: 'organizations-uuid', records: [{ data: { name: 'Test B' } }] },
      {
        modelUuid: 'contacts-uuid',
        records: [{ data: { email: 'ana@test-import-b.example' } }]
      }
    ]);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(setCookieNames.filter((name) => name.startsWith('tiltly-recent'))).toEqual([]);
  });

  it('asks for a file when none was chosen, without calling Cargo', async () => {
    const result = await importCsvFiles({});

    expect(result).toEqual({ isOk: false, message: 'Choose at least one file.' });
    expect(calls).toEqual([]);
    expect(refresh).not.toHaveBeenCalled();
  });
});
