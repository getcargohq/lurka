import { createHttpMetaAdapter } from '../../src/server/store/cargoMetaAdapter';
import { createCargoResultStore } from '../../src/server/store/cargoResultStore';
import { encodeMetaKey } from '../../src/server/store/metaKeys';
import { getKeyGroup, planMigration } from './planMigration';
import type { MigrationStep, RedisEntry } from './planMigration.types';

/**
 * Copies every key of Lurka's Redis into the hosted workspace's Cargo meta, once, so
 * LURKA_STORE=cargo starts with the results, the index, the queue and the day's caps.
 * Running it again writes the same values again. It prints counts, never a value.
 *
 *   KV_REST_API_URL=... KV_REST_API_TOKEN=... CARGO_API_TOKEN=... npm run store:migrate
 *   ... npm run store:migrate -- --apply
 *
 * Without --apply it only reads Redis and says what it would write.
 */

const keysPerScan = 500;

function getRequired(...names: string[]): string {
  for (const name of names) {
    const value = process.env[name];
    if (value !== undefined && value.trim() !== '') return value.trim();
  }
  throw new Error(`Set ${names.join(' or ')}.`);
}

const redisURL = getRequired('KV_REST_API_URL', 'UPSTASH_REDIS_REST_URL').replace(/\/+$/, '');
const redisToken = getRequired('KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_TOKEN');
const isApplying = process.argv.includes('--apply');

async function callRedis(commands: (string | number)[][]): Promise<unknown[]> {
  const response = await fetch(`${redisURL}/pipeline`, {
    method: 'POST',
    headers: { authorization: `Bearer ${redisToken}`, 'content-type': 'application/json' },
    body: JSON.stringify(commands.map((command) => command.map(String)))
  });
  if (response.ok === false) throw new Error(`Redis answered HTTP ${response.status}.`);
  const answers = (await response.json()) as { result?: unknown; error?: string }[];
  return answers.map((answer) => {
    if (answer.error !== undefined) throw new Error(`Redis error: ${answer.error}`);
    return answer.result;
  });
}

async function getAllKeys(cursor = '0', found: string[] = []): Promise<string[]> {
  const [answer] = await callRedis([['SCAN', cursor, 'COUNT', keysPerScan]]);
  const [next, keys] = answer as [string, string[]];
  const all = [...found, ...keys];
  return next === '0' ? [...new Set(all)] : getAllKeys(next, all);
}

async function getEntries(keys: string[]): Promise<RedisEntry[]> {
  const answers = await callRedis(
    keys.flatMap((key) => [
      ['GET', key],
      ['PTTL', key]
    ])
  );
  return keys.map((key, index) => ({
    key,
    raw: answers[index * 2] as string | null,
    ttlMilliseconds: Number(answers[index * 2 + 1])
  }));
}

async function main() {
  const keys = await getAllKeys();
  const now = Date.now();
  const steps: MigrationStep[] = [];
  for (const start of Array.from({ length: Math.ceil(keys.length / 100) }, (_, i) => i * 100)) {
    const entries = await getEntries(keys.slice(start, start + 100));
    steps.push(...entries.map((entry) => planMigration(entry, now)));
  }

  const counts = new Map<string, number>();
  for (const step of steps) {
    const label = step.kind === 'skip' ? `skipped (${step.reason})` : getKeyGroup(step.key);
    counts.set(label, (counts.get(label) !== undefined ? Number(counts.get(label)) : 0) + 1);
  }
  console.log(
    `${keys.length} Redis keys${isApplying === true ? '' : ' (dry run, nothing written)'}`
  );
  for (const [label, count] of [...counts.entries()].sort()) console.log(`  ${label}: ${count}`);
  if (isApplying === false) return;

  const adapter = createHttpMetaAdapter({
    baseURL:
      process.env.CARGO_API_URL !== undefined
        ? process.env.CARGO_API_URL
        : 'https://api.getcargo.io',
    token: getRequired('CARGO_API_TOKEN'),
    workspaceUuid: process.env.CARGO_WORKSPACE_UUID
  });
  const store = createCargoResultStore(adapter);
  const written = { values: 0, claims: 0 };
  for (const step of steps) {
    if (step.kind === 'value') {
      await store.write(step.key, step.value);
      written.values += 1;
    }
    if (step.kind === 'claim') {
      await adapter.set(
        encodeMetaKey(step.key),
        { used: step.used, expiresAt: step.expiresAt },
        { expiresInSeconds: Math.max(1, Math.ceil((step.expiresAt - Date.now()) / 1000)) }
      );
      written.claims += 1;
    }
  }
  console.log(`Wrote ${written.values} values and ${written.claims} claim buckets to Cargo meta.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
