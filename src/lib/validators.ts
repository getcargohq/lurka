import { z } from 'zod';
import type { PostAnalysis } from '../types';

export const sellsToLimit = 160;

export const postURLBody = z
  .string({ error: 'Paste a link to an X post.' })
  .trim()
  .min(1, { error: 'Paste a link to an X post.' })
  .max(500, { error: 'That link is too long to be an X post.' });

export const sellsToBody = z
  .string({ error: 'Say who they sell to, in plain words.' })
  .trim()
  .max(sellsToLimit, { error: `Keep it under ${sellsToLimit} characters.` });

export const workspaceNameBody = z
  .string({ error: 'Name the workspace.' })
  .trim()
  .min(1, { error: 'Name the workspace.' })
  .max(80, { error: 'Keep the name under 80 characters.' });

export const contactBody = z.object({
  handle: z.string().regex(/^\w{1,15}$/, 'That is not an X handle.'),
  kind: z.enum(['email', 'phone'], 'Ask for an email or a phone.')
});

/** The loop steps a browser reports itself: the clicks that leave the page. */
export const loopClickBody = z.object({ event: z.enum(['shareClicked', 'unlockClicked']) });
const xReferenceSchema = z.object({
  type: z.string(),
  id: z.string()
});

const xTweetSchema = z.object({
  id: z.string(),
  text: z.string().catch(''),
  author_id: z.string().catch(''),
  created_at: z.string().catch(''),
  conversation_id: z.string().catch(''),
  referenced_tweets: z.array(xReferenceSchema).catch([]),
  entities: z
    .object({ urls: z.array(z.object({ expanded_url: z.string().catch('') })).catch([]) })
    .catch({ urls: [] })
});

const xUserSchema = z.object({
  id: z.string(),
  created_at: z.string().catch(''),
  public_metrics: z.object({ followers_count: z.number().catch(0) }).catch({ followers_count: 0 })
});

/** `GET /2/users/:id/mentions`, with the referenced posts and authors expanded. */
export const xMentionsBody = z.object({
  data: z.array(xTweetSchema).catch([]),
  includes: z
    .object({
      users: z.array(xUserSchema).catch([]),
      tweets: z.array(xTweetSchema).catch([])
    })
    .catch({ users: [], tweets: [] }),
  meta: z
    .object({
      newest_id: z.string().optional(),
      next_token: z.string().optional()
    })
    .catch({})
});

/** `POST /2/tweets`. */
export const xPostedBody = z.object({
  data: z.object({ id: z.string() })
});

/** The reply bot's waiting replies, as kept in the result store. */
export const pendingRepliesBody = z
  .array(
    z.object({
      mentionID: z.string(),
      postID: z.string(),
      authorID: z.string(),
      at: z.string()
    })
  )
  .catch([]);

/** The newest mention the bot has read, as kept in the result store. */
export const sinceIDBody = z.string().nullable().catch(null);

/** An X handle without the @, as the bot account's is set. */
export const xHandleBody = z.string().regex(/^\w{1,15}$/);

/** What `/p/<postID>/answer.json` answers: whether the public answer is finished. */
export const publicAnswerStatusBody = z.object({ isAnswered: z.boolean() });

const keptAnalysisShape = z
  .object({ post: z.object({ postID: z.string() }).loose(), people: z.array(z.unknown()) })
  .loose();

/** An answer `lurka check` kept on this machine. It wrote the file itself, from a PostAnalysis. */
export const keptAnswerBody = z.object({
  keptAt: z.string(),
  isSaved: z.boolean(),
  analysis: z.custom<PostAnalysis>((value) => keptAnalysisShape.safeParse(value).success === true)
});

const storageText = z
  .union([z.string(), z.number().transform(String)])
  .nullable()
  .catch('')
  .transform((value) => (value === null ? '' : value));

const storageCount = z.coerce.number().catch(0);

/** A date column as storage SQL answers it, as an ISO string, or '' when it is not a date. */
const storageDate = z
  .union([z.string(), z.object({ value: z.string() }).transform((date) => date.value)])
  .transform((value) => new Date(value))
  .transform((date) => (Number.isNaN(date.getTime()) === true ? '' : date.toISOString()))
  .catch('');

/**
 * One read of a post as the engagers model groups it: the post and read columns every row of
 * the read carries, and how many people and buyers it has. Rows saved before the model carried
 * the post have no `source`, and are not a post that can be shown.
 */
export const engagerPostRowBody = z.object({
  post_id: z.union([z.string(), z.number().transform(String)]),
  judged_at: storageDate,
  source: z.enum(['app', 'cli']),
  post_text: storageText,
  post_created_at: storageDate,
  post_view_count: storageCount,
  post_reply_count: storageCount,
  post_repost_count: storageCount,
  post_quote_count: storageCount,
  post_author_handle: storageText,
  post_author_name: storageText,
  post_author_image_url: storageText,
  engaged_count: storageCount,
  sells_to: storageText,
  people_count: storageCount,
  buyer_count: storageCount
});

/** Posts deleted in the app, as kept in its meta. */
export const deletedPostsBody = z
  .object({ posts: z.array(z.object({ postID: z.string(), deletedAt: z.string() })) })
  .catch({ posts: [] });

/** What a signed-in read's store key says it is; anything else is a value from an older Lurka. */
export const workspaceRunStatusBody = z.object({ status: z.enum(['running', 'failed', 'saved']) });

export const savedWorkspaceReadBody = z.object({
  status: z.literal('saved'),
  judgedAt: z.string(),
  updatedAt: z.string(),
  isFindingEmails: z.boolean()
});

/** The post an engagers row belongs to, to group one query's rows by read. */
export const engagerRowPostBody = z
  .object({ post_id: z.union([z.string(), z.number().transform(String)]) })
  .catch({ post_id: '' });

/** The contacts a browser found in the last minutes, as its cookie carries them. */
export const recentContactsBody = z
  .array(
    z.object({
      workspaceUuid: z.string(),
      handle: z.string(),
      kind: z.enum(['email', 'phone']),
      value: z.string(),
      expiresAt: z.number()
    })
  )
  .catch([]);
