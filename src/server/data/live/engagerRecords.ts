import 'server-only';
import type { Api } from '@cargo-ai/api';
import { z } from 'zod';
import { checkIsBuyer } from '../../../lib/buyerRule';
import { notChecked } from '../../../lib/promoter';
import { roleDefinitions } from '../../../lib/roles';
import type { EngagerSource, JudgedPerson, PostAnalysis } from '../../../types';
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
}

const zodText = z
  .union([z.string(), z.number().transform(String)])
  .nullable()
  .catch('')
  .transform((value) => (value === null ? '' : value));
const zodNumber = z.coerce.number().catch(0);
const zodFlag = z
  .union([
    z.boolean(),
    z.literal('true').transform(() => true),
    z.literal('false').transform(() => false)
  ])
  .catch(false);
const zodEngagements = z.array(
  z.object({
    kind: z.enum(['repost', 'reply', 'quote']),
    postID: z.string().catch(''),
    text: z.string().catch(''),
    at: z.string().catch('')
  })
);

const zodRow = z.object({
  handle: zodText,
  name: zodText,
  bio: zodText,
  title: zodText,
  company: zodText,
  company_domain: zodText,
  company_source: zodText,
  website: zodText,
  profile_image_url: zodText,
  followers_count: zodNumber,
  role: z.enum(roleDefinitions.map((definition) => definition.role)).catch('unrelated'),
  buyer_score: zodNumber,
  genuine_interest: zodNumber,
  set_aside: zodFlag,
  set_aside_reason: zodText,
  engagements: zodText,
  email: zodText,
  email_status: z
    .enum(['notLooked', 'notEligible', 'pending', 'found', 'notFound'])
    .catch('notLooked'),
  phone: zodText.catch(''),
  phone_status: z.enum(['notLooked', 'found', 'notFound']).catch('notLooked')
});

/** A model row back into a person, for a read the result store no longer holds. */
export function parseEngagerRow(row: unknown): JudgedPerson {
  const raw = zodRow.parse(row);
  const judgement = {
    role: raw.role,
    roleConfidence: 0,
    buyerScore: raw.buyer_score,
    genuineInterest: raw.genuine_interest
  };
  const promoter = { ...notChecked, isSetAside: raw.set_aside, reason: raw.set_aside_reason };
  const engagements = zodEngagements.catch([]).parse(parseJSON(raw.engagements));
  const source =
    raw.company_source === 'bio' || raw.company_source === 'website' ? raw.company_source : null;
  return {
    handle: raw.handle,
    name: raw.name,
    bio: raw.bio,
    title: raw.title,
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
    // A lookup still pending when the store was lost will not answer any more.
    emailStatus: raw.email_status === 'pending' ? 'notFound' : raw.email_status,
    phone: raw.phone,
    phoneStatus: raw.phone_status
  };
}

export function quoteText(text: string): string {
  return `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

/** The latest read of a post, from the model. Cargo reads lag writes by up to a minute. */
export async function getEngagers(
  api: Api,
  postID: string,
  judgedAt: string
): Promise<JudgedPerson[]> {
  const { rows } = await api.storage.query.execute({
    query: `SELECT * FROM ${engagerTable} WHERE post_id = ${quoteText(postID)} AND judged_at = TIMESTAMP(${quoteText(judgedAt)}) LIMIT 1000`
  });
  return z.array(z.unknown()).catch([]).parse(rows).map(parseEngagerRow);
}

function parseJSON(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

const zodIDs = z.array(z.object({ id: z.union([z.string(), z.number().transform(String)]) }));

async function findRowIDs(api: Api, where: string): Promise<string[]> {
  const { rows } = await api.storage.query.execute({
    query: `SELECT id FROM ${engagerTable} WHERE ${where} LIMIT 10000`
  });
  return zodIDs.parse(rows).map((row) => row.id);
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
