import { beforeEach, describe, expect, it, vi } from 'vitest';
import { recordFeedbackAction, saveOrganizationAction } from './organizations';

const refresh = vi.hoisted(() => vi.fn());
const queries: string[] = [];
const writes: string[] = [];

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
  cookies: async () => ({ get: () => undefined, set: () => undefined })
}));

vi.mock('@cargo-ai/api', () => ({ buildApi: () => buildApi() }));

const organizationRow = { id: '41592649210', name: 'Northwind', is_saved: false };

function buildApi() {
  return {
    oauth: { meta: { get: async () => undefined } },
    storage: {
      query: {
        execute: async ({ query }: { query: string }) => {
          queries.push(query);
          return { rows: query.includes('scored_organizations') ? [organizationRow] : [] };
        }
      },
      model: {
        all: async () => ({
          models: [
            { slug: 'tiltly_company_state', uuid: 'company-state-uuid' },
            { slug: 'tiltly_feedback', uuid: 'feedback-uuid' }
          ]
        })
      },
      column: {
        insertCustomValues: async () => {
          writes.push('insertCustomValues');
          return {};
        }
      },
      record: {
        create: async () => {
          writes.push('create');
          return { record: {} };
        }
      }
    },
    user: { get: async () => ({ user: { firstName: 'Camille', lastName: 'Martin' } }) }
  };
}

describe('small company writes from the company page', () => {
  beforeEach(() => {
    refresh.mockClear();
    queries.length = 0;
    writes.length = 0;
    vi.stubEnv('TILTLY_DEMO', 'false');
    vi.stubEnv('AUTH_SESSION_SECRET', 'cookie-secret');
  });

  it('saves with one company read and one write, without rebuilding the page', async () => {
    const result = await saveOrganizationAction('41592649210', true);

    expect(result).toMatchObject({ isOk: true, data: { isSaved: true } });
    expect(queries.filter((query) => query.includes('scored_organizations'))).toHaveLength(1);
    expect(writes).toEqual(['create']);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('records feedback without rebuilding the page', async () => {
    const result = await recordFeedbackAction('41592649210', false);

    expect(result.isOk).toBe(true);
    expect(writes).toEqual(['create']);
    expect(refresh).not.toHaveBeenCalled();
  });
});
