import 'server-only';
import type { Api } from '@cargo-ai/api';
import { isBuyer } from '../../../lib/buyerRule';
import { describeEngagements } from '../../../lib/summary';
import type { EngagementKind, JudgedPerson, PostAnalysis, Role } from '../../../types';
import { engagerModelSlug, engagerTable } from './engagerColumns';

const bulkSize = 500;

type Row = Record<string, unknown>;

/** One model row per person, as the engagers model declares its columns. */
export function buildEngagerRow(postID: string, person: JudgedPerson, judgedAt: string): Row {
  return {
    post_id: postID,
    handle: person.handle,
    name: person.name,
    title: person.title,
    company: person.company,
    website: person.website,
    role: person.judgement.role,
    buyer_score: person.judgement.buyerScore,
    genuine_interest: person.judgement.genuineInterest,
    set_aside: person.promoter.isSetAside,
    set_aside_reason: person.promoter.reason,
    how_engaged: describeEngagements(person.engagements),
    what_they_wrote: person.texts.join('\n\n'),
    email: person.email !== null ? person.email : '',
    judged_at: judgedAt
  };
}

async function findModelUuid(api: Api): Promise<string> {
  const { models } = await api.storage.model.all();
  const model = models.find((candidate) => candidate.slug === engagerModelSlug);
  if (model === undefined) throw new Error('The Realreach model is missing. Open the app again.');
  return model.uuid;
}

/** Appends this read's rows: a post read twice keeps both reads, told apart by judged_at. */
export async function writeEngagers(api: Api, analysis: PostAnalysis): Promise<void> {
  const modelUuid = await findModelUuid(api);
  const rows = analysis.people.map((person) =>
    buildEngagerRow(analysis.post.postID, person, analysis.judgedAt)
  );
  for (let start = 0; start < rows.length; start += bulkSize) {
    await api.storage.record.createBulk({
      modelUuid,
      records: rows.slice(start, start + bulkSize).map((data) => ({ data }))
    });
  }
}

function readText(row: Row, column: string): string {
  const value = row[column];
  return typeof value === 'string'
    ? value
    : value === null || value === undefined
      ? ''
      : String(value);
}

function readNumber(row: Row, column: string): number {
  const value = Number(row[column]);
  return Number.isFinite(value) === true ? value : 0;
}

const engagementWords: Record<string, EngagementKind> = {
  reposted: 'repost',
  replied: 'reply',
  quoted: 'quote'
};

function readEngagements(text: string): EngagementKind[] {
  return text
    .toLowerCase()
    .split(',')
    .map((word) => engagementWords[word.trim()])
    .filter((kind): kind is EngagementKind => kind !== undefined);
}

/** A model row back into a person, for a read no longer in the result store. */
export function readEngagerRow(row: Row): JudgedPerson {
  const judgement = {
    role: readText(row, 'role') as Role,
    roleConfidence: 0,
    buyerScore: readNumber(row, 'buyer_score'),
    genuineInterest: readNumber(row, 'genuine_interest')
  };
  const promoter = {
    isSetAside: row.set_aside === true || row.set_aside === 'true',
    reason: readText(row, 'set_aside_reason')
  };
  const email = readText(row, 'email');
  const written = readText(row, 'what_they_wrote');
  return {
    handle: readText(row, 'handle'),
    name: readText(row, 'name'),
    bio: '',
    title: readText(row, 'title'),
    company: readText(row, 'company'),
    website: readText(row, 'website'),
    profileImageURL: '',
    followersCount: 0,
    engagements: readEngagements(readText(row, 'how_engaged')),
    texts: written !== '' ? written.split('\n\n') : [],
    judgement,
    promoter,
    isBuyer: isBuyer(judgement, promoter),
    email: email !== '' ? email : null
  };
}

function quoteText(text: string): string {
  return `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

/** The latest read of a post, from the model. Cargo reads lag writes by up to a minute. */
export async function readEngagers(
  api: Api,
  postID: string,
  judgedAt: string
): Promise<JudgedPerson[]> {
  const { rows } = await api.storage.query.execute({
    query: `SELECT * FROM ${engagerTable} WHERE post_id = ${quoteText(postID)} AND judged_at = TIMESTAMP(${quoteText(judgedAt)}) LIMIT 1000`
  });
  return (rows as Row[]).map(readEngagerRow);
}
