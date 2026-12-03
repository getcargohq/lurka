import 'server-only';
import type { Api } from '@cargo-ai/api';
import { z } from 'zod';
import { WORKSPACE_CONFIG } from '../../../lib/lurkaConfig';
import { zodEngagerRowPost, zodRecordIDs } from '../../../lib/validators';
import type { EngagerSource, JudgedPerson, PostAnalysis, ReadKey } from '../../../types';
import { ENGAGER_MODEL_SLUG, ENGAGER_TABLE } from './engagerColumns';
import { buildEngagerRow, parseEngagerRow } from './engagerRow';
import { groupReadsForQueries } from './readGroups';

const BULK_SIZE = 500;

/**
 * Appends this read's rows: a post read twice keeps both reads, told apart by judged_at. Cargo
 * starts merging them into the model on its own a second after the write, so queries see them
 * a few seconds later; the app covers that gap with its recent writes.
 */
export async function writeEngagers(
  api: Api,
  analysis: PostAnalysis,
  source: EngagerSource
): Promise<void> {
  const modelUuid = await findModelUuid(api);
  const rows = analysis.people.map((person) => buildEngagerRow(analysis, person, source));
  const batches = Array.from({ length: Math.ceil(rows.length / BULK_SIZE) }, (_, index) =>
    rows.slice(index * BULK_SIZE, (index + 1) * BULK_SIZE)
  );
  for (const batch of batches) {
    await api.storage.record.createBulk({ modelUuid, records: batch.map((data) => ({ data })) });
  }
}

/**
 * The people of several reads, from the model, by post: one query for all of them unless their
 * rows pass `workspaceConfig.rowsPerQuery`. Cargo reads lag writes by seconds, a minute at worst.
 */
export async function getReadsEngagers(
  api: Api,
  reads: (ReadKey & { peopleCount: number })[]
): Promise<Map<string, JudgedPerson[]>> {
  const limit = WORKSPACE_CONFIG.rowsPerQuery;
  const groups = groupReadsForQueries(reads, limit);
  const answers = await Promise.all(
    groups.map(async (group) => {
      const where = group.map(buildReadCondition).join(' OR ');
      const rowLimit = Math.max(
        limit,
        group.reduce((sum, read) => sum + read.peopleCount, 0)
      );
      const { rows } = await api.storage.query.execute({
        query: `SELECT * FROM ${ENGAGER_TABLE} WHERE ${where} LIMIT ${rowLimit}`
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
  attemptsLeft: number = WORKSPACE_CONFIG.rowWaitAttempts,
  wait: (milliseconds: number) => Promise<void> = waitFor
): Promise<boolean> {
  const ids = await findRowIDs(api, buildReadCondition(read));
  if (ids.length >= rowCount) return true;
  if (attemptsLeft <= 1) return false;
  await wait(WORKSPACE_CONFIG.rowWaitMilliseconds);
  return waitForReadRows(api, read, rowCount, attemptsLeft - 1, wait);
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
}

async function findModelUuid(api: Api): Promise<string> {
  const { models } = await api.storage.model.all();
  const model = models.find((candidate) => candidate.slug === ENGAGER_MODEL_SLUG);
  if (model === undefined) throw new Error('The Lurka model is missing. Open the app again.');
  return model.uuid;
}

function quoteText(text: string): string {
  return `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

function buildReadCondition(read: ReadKey): string {
  return `(post_id = ${quoteText(read.postID)} AND judged_at = TIMESTAMP(${quoteText(read.judgedAt)}))`;
}

function waitFor(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function findRowIDs(api: Api, where: string): Promise<string[]> {
  const { rows } = await api.storage.query.execute({
    query: `SELECT id FROM ${ENGAGER_TABLE} WHERE ${where} LIMIT 10000`
  });
  return zodRecordIDs.parse(rows).map((row) => row.id);
}

function chunk<Item>(items: Item[]): Item[][] {
  return Array.from({ length: Math.ceil(items.length / BULK_SIZE) }, (_, index) =>
    items.slice(index * BULK_SIZE, (index + 1) * BULK_SIZE)
  );
}
