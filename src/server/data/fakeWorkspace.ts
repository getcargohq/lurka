import type { Api } from '@cargo-ai/api';
import { z } from 'zod';
import type { FakeRecord, FakeWorkspaceOptions } from './fakeWorkspace.types';

const WHERE_READ_PATTERN = /post_id = '([^']*)' AND judged_at = TIMESTAMP\('([^']*)'\)/g;

/**
 * A stand-in for the slices of the Cargo API the signed-in data layer calls, for tests: the
 * engagers model (`record.createBulk`, `updateBulk`, `removeBulk`, `query.execute` with the
 * WHERE clauses Lurka writes), the app meta, and `email_waterfall`. Answers take the shapes
 * the app already parses; writes reach queries only after `catchUp` when lagging.
 */
export function createFakeWorkspace(options: FakeWorkspaceOptions) {
  const records: FakeRecord[] = [];
  const pendingUpdates: { id: string; data: Record<string, unknown> }[] = [];
  const queries: string[] = [];
  const refreshes: string[] = [];
  const meta = new Map<string, unknown>();
  const counter = { next: 1 };

  const matches = (record: FakeRecord, where: string): boolean => {
    const reads = [...where.matchAll(WHERE_READ_PATTERN)];
    if (reads.length > 0) {
      return (
        reads.some(
          (read) => record.data.post_id === read[1] && record.data.judged_at === read[2]
        ) === true
      );
    }
    const handle = where.match(/^handle = '([^']*)'$/);
    if (handle !== null) return record.data.handle === handle[1];
    const post = where.match(/^post_id = '([^']*)'$/);
    if (post !== null) return record.data.post_id === post[1];
    throw new Error(`The fake cannot answer WHERE ${where}`);
  };

  const answer = (query: string): unknown[] => {
    // The check that the workspace's system of record answers.
    if (query === 'select 1') return [{ '?column?': 1 }];
    if (query.includes('GROUP BY') === true) return [];
    const parsed = query.match(/^SELECT (\*|id) FROM \S+ WHERE (.*) LIMIT \d+$/);
    const [, selected, where] = parsed !== null ? parsed : [];
    if (where === undefined) throw new Error(`The fake cannot answer ${query}`);
    const found = records.filter(
      (record) => record.isVisible === true && matches(record, where) === true
    );
    return found.map((record) => (selected === 'id' ? { id: record.id } : { ...record.data }));
  };

  const api = {
    storage: {
      model: {
        all: async () => ({ models: [{ uuid: 'model-1', slug: 'lurka_engagers' }] }),
        // As Cargo's refresh: it merges what was staged, so queries see every write after it.
        refresh: async (uuid: string) => {
          refreshes.push(uuid);
          if (options.isRefreshStuck !== true) catchUp();
          return {};
        }
      },
      record: {
        createBulk: async (payload: { records: { data: Record<string, unknown> }[] }) => {
          for (const { data } of payload.records) {
            records.push({
              id: `record-${counter.next}`,
              data,
              isVisible: options.isLagging === false
            });
            counter.next += 1;
          }
          return { records: [] };
        },
        updateBulk: async (payload: {
          records: { id: string; data: Record<string, unknown> }[];
        }) => {
          pendingUpdates.push(...payload.records);
          if (options.isLagging === false) catchUp();
          return { records: [] };
        },
        removeBulk: async (payload: { ids: string[] }) => {
          const kept = records.filter((record) => payload.ids.includes(record.id) === false);
          records.splice(0, records.length, ...kept);
        }
      },
      query: {
        execute: async ({ query }: { query: string }) => {
          queries.push(query);
          return { rows: answer(query) };
        }
      }
    },
    workspaceManagement: {
      meta: {
        get: async (key: string) =>
          meta.has(key) === true ? { value: meta.get(key), version: 1 } : undefined,
        set: async ({ key, value }: { key: string; value: unknown }) => {
          meta.set(key, value);
          return { outcome: 'set', version: 1 };
        }
      }
    },
    connection: { connector: { list: async () => ({ connectors: [] }) } },
    orchestration: {
      action: {
        execute: async ({ data }: { data: unknown }) => {
          const firstName = z
            .object({ firstName: z.string() })
            .catch({ firstName: '' })
            .parse(data);
          const email = options.emails[firstName.firstName];
          return {
            run: { status: 'success', errorMessage: null, executions: [] },
            runContext: { action: { email: email !== undefined ? email : '' } }
          };
        }
      }
    }
  } as unknown as Api;

  function catchUp(): void {
    for (const record of records) record.isVisible = true;
    for (const update of pendingUpdates.splice(0, pendingUpdates.length)) {
      const record = records.find((candidate) => candidate.id === update.id);
      if (record !== undefined) record.data = { ...record.data, ...update.data };
    }
  }

  return { api, records, queries, refreshes, meta, catchUp };
}
