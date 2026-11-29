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
