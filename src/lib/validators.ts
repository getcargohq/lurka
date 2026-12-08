import { z } from 'zod';
import type { PostAnalysis } from '../types';
import { SELLS_TO_CONFIG } from './lurkaConfig';
import { checkIsHandle } from './platform';
import { ROLE_DEFINITIONS } from './roles';

export const zodPostURLInput = z
  .string({ error: 'Paste a link to a post on X or LinkedIn.' })
  .trim()
  .min(1, { error: 'Paste a link to a post on X or LinkedIn.' })
  .max(500, { error: 'That link is too long to be a post.' });

export const zodSellsToInput = z
  .string({ error: 'Say who they sell to, in plain words.' })
  .trim()
  .max(SELLS_TO_CONFIG.maxLength, {
    error: `Keep it under ${SELLS_TO_CONFIG.maxLength} characters.`
  });

export const zodWorkspaceNameInput = z
  .string({ error: 'Name the workspace.' })
  .trim()
  .min(1, { error: 'Name the workspace.' })
  .max(80, { error: 'Keep the name under 80 characters.' });

export const zodContactRequest = z.object({
  handle: z.string().refine(checkIsHandle, 'That is not a handle.'),
  kind: z.enum(['email', 'phone'], 'Ask for an email or a phone.')
});

/** The loop steps a browser reports itself: the clicks that leave the page. */
export const zodLoopClick = z.object({ event: z.enum(['shareClicked', 'unlockClicked']) });
const zodXReference = z.object({
  type: z.string(),
  id: z.string()
});

const zodXTweet = z.object({
  id: z.string(),
  text: z.string().catch(''),
  author_id: z.string().catch(''),
  created_at: z.string().catch(''),
  conversation_id: z.string().catch(''),
  referenced_tweets: z.array(zodXReference).catch([]),
  entities: z
    .object({ urls: z.array(z.object({ expanded_url: z.string().catch('') })).catch([]) })
    .catch({ urls: [] })
});

const zodXMentionUser = z.object({
  id: z.string(),
  created_at: z.string().catch(''),
  public_metrics: z.object({ followers_count: z.number().catch(0) }).catch({ followers_count: 0 })
});

/** `GET /2/users/:id/mentions`, with the referenced posts and authors expanded. */
export const zodXMentions = z.object({
  data: z.array(zodXTweet).catch([]),
  includes: z
    .object({
      users: z.array(zodXMentionUser).catch([]),
      tweets: z.array(zodXTweet).catch([])
    })
    .catch({ users: [], tweets: [] }),
  meta: z
    .object({
      newest_id: z.string().optional(),
      next_token: z.string().optional()
    })
    .catch({})
});

/** The reply bot's waiting replies, as kept in the result store. */
export const zodPendingReplies = z
  .array(
    z.object({
      mentionID: z.string(),
      postID: z.string(),
      authorID: z.string(),
      at: z.string()
    })
  )
  .catch([]);

const zodXSearchCount = z.number().nonnegative().catch(0);

const zodXSearchPost = z.object({
  id: z.string(),
  text: z.string().catch(''),
  author_id: z.string().catch(''),
  created_at: z.string().catch(''),
  public_metrics: z
    .object({
      reply_count: zodXSearchCount,
      retweet_count: zodXSearchCount,
      quote_count: zodXSearchCount,
      like_count: zodXSearchCount
    })
    .catch({ reply_count: 0, retweet_count: 0, quote_count: 0, like_count: 0 }),
  entities: z
    .object({
      cashtags: z.array(z.unknown()).catch([]),
      hashtags: z.array(z.unknown()).catch([]),
      mentions: z.array(z.unknown()).catch([])
    })
    .catch({ cashtags: [], hashtags: [], mentions: [] })
});

/** One of a search post's `entities.mentions`: X's reference gives each its `username`. */
export const zodXSearchMention = z.object({ username: z.string() });

const zodXSearchUser = z.object({
  id: z.string(),
  username: z.string().catch(''),
  description: z.string().catch(''),
  created_at: z.string().catch(''),
  public_metrics: z
    .object({ followers_count: zodXSearchCount, following_count: zodXSearchCount })
    .catch({ followers_count: 0, following_count: 0 })
});

/** `GET /2/tweets/search/recent`, with its authors expanded. */
export const zodXSearch = z.object({
  data: z.array(zodXSearchPost).catch([]),
  includes: z.object({ users: z.array(zodXSearchUser).catch([]) }).catch({ users: [] }),
  meta: z.object({ next_token: z.string().optional() }).catch({})
});

/** Autopost's picked launches waiting for their reads, as kept in the result store. */
export const zodAutopostPending = z
  .array(z.object({ postID: z.string(), day: z.string(), pickedAt: z.string() }))
  .catch([]);

/** The company handle autopost keeps for a launch it read, as kept in the result store. */
export const zodStoredCompanyHandle = z.string().nullable().catch(null);

/** Post ids autopost keeps in a list, as kept in the result store. */
export const zodPostIDList = z.array(z.string()).catch([]);

/** The newest mention the bot has read, as kept in the result store. */
export const zodSinceID = z.string().nullable().catch(null);

/** An X handle without the @, as the bot account's is set. */
export const zodXHandle = z.string().regex(/^\w{1,15}$/);

/** What `/p/<postID>/answer.json` answers: whether the public answer is finished. */
export const zodPublicAnswerStatus = z.object({ isAnswered: z.boolean() });

const zodKeptAnalysis = z
  .object({ post: z.object({ postID: z.string() }).loose(), people: z.array(z.unknown()) })
  .loose();

/** An answer `lurka check` kept on this machine. It wrote the file itself, from a PostAnalysis. */
export const zodKeptAnswer = z.object({
  keptAt: z.string(),
  isSaved: z.boolean(),
  analysis: z.custom<PostAnalysis>((value) => zodKeptAnalysis.safeParse(value).success === true)
});

const zodStorageText = z
  .union([z.string(), z.number().transform(String)])
  .nullable()
  .catch('')
  .transform((value) => (value === null ? '' : value));

const zodStorageCount = z.coerce.number().catch(0);

/** A date column as storage SQL answers it, as an ISO string, or '' when it is not a date. */
const zodStorageDate = z
  .union([z.string(), z.object({ value: z.string() }).transform((date) => date.value)])
  .transform((value) => new Date(value))
  .transform((date) => (Number.isNaN(date.getTime()) === true ? '' : date.toISOString()))
  .catch('');

/**
 * One read of a post as the engagers model groups it: the post and read columns every row of
 * the read carries, and how many people and buyers it has. Rows saved before the model carried
 * the post have no `source`, and are not a post that can be shown.
 */
export const zodEngagerPostRow = z.object({
  post_id: z.union([z.string(), z.number().transform(String)]),
  judged_at: zodStorageDate,
  source: z.enum(['app', 'cli']),
  post_text: zodStorageText,
  post_created_at: zodStorageDate,
  post_view_count: zodStorageCount,
  post_reply_count: zodStorageCount,
  post_repost_count: zodStorageCount,
  post_quote_count: zodStorageCount,
  post_author_handle: zodStorageText,
  post_author_name: zodStorageText,
  post_author_image_url: zodStorageText,
  engaged_count: zodStorageCount,
  sells_to: zodStorageText,
  people_count: zodStorageCount,
  buyer_count: zodStorageCount
});

/** Posts deleted in the app, as kept in its meta. */
export const zodDeletedPosts = z
  .object({ posts: z.array(z.object({ postID: z.string(), deletedAt: z.string() })) })
  .catch({ posts: [] });

/** What a signed-in read's store key says it is; anything else is a value from an older Lurka. */
export const zodWorkspaceRunStatus = z.object({ status: z.enum(['running', 'failed', 'saved']) });

export const zodSavedWorkspaceRead = z.object({
  status: z.literal('saved'),
  judgedAt: z.string(),
  updatedAt: z.string(),
  isFindingEmails: z.boolean()
});

/** The post an engagers row belongs to, to group one query's rows by read. */
export const zodEngagerRowPost = z
  .object({ post_id: z.union([z.string(), z.number().transform(String)]) })
  .catch({ post_id: '' });

/** The contacts a browser found in the last minutes, as its cookie carries them. */
export const zodRecentContacts = z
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

/** A Cargo run as `orchestration.run.execute` answers it, with the credits it used. */
export const zodExecutedRun = z.object({
  run: z.object({
    status: z.string(),
    errorMessage: z.string().nullable().catch(null),
    executions: z
      .array(z.object({ creditsUsedCount: z.number().nullable().catch(0) }).loose())
      .catch([])
  }),
  runContext: z.record(z.string(), z.unknown()).catch({})
});

/** An error that carries an HTTP status, as Cargo's client throws them. */
export const zodErrorStatus = z.object({ status: z.number() });

/** One post of the signed-in list, as kept in the app meta. */
export const zodReadPost = z.object({
  post: z.object({
    postID: z.string(),
    text: z.string(),
    createdAt: z.string(),
    viewCount: z.number(),
    replyCount: z.number().catch(0),
    repostCount: z.number().catch(0),
    quoteCount: z.number().catch(0),
    authorHandle: z.string(),
    authorName: z.string(),
    authorImageURL: z.string().catch('')
  }),
  buyerCount: z.number(),
  peopleCount: z.number(),
  engagedCount: z.number().catch(0),
  sellsTo: z.string(),
  judgedAt: z.string()
});

/** The signed-in list of posts in the app meta, each checked on its own. */
export const zodStoredPosts = z.object({ posts: z.array(z.unknown()) }).catch({ posts: [] });

const zodStorageFlag = z
  .union([
    z.boolean(),
    z.literal('true').transform(() => true),
    z.literal('false').transform(() => false)
  ])
  .catch(false);
export const zodEngagerEngagements = z.array(
  z.object({
    kind: z.enum(['repost', 'reply', 'quote', 'reaction', 'comment']),
    postID: z.string().catch(''),
    text: z.string().catch(''),
    at: z.string().catch('')
  })
);

/** One row of the engagers model: a person of one read. */
export const zodEngagerRow = z.object({
  handle: zodStorageText,
  name: zodStorageText,
  bio: zodStorageText,
  title: zodStorageText,
  company: zodStorageText,
  company_domain: zodStorageText,
  company_source: zodStorageText,
  website: zodStorageText,
  profile_image_url: zodStorageText,
  followers_count: zodStorageCount,
  role: z.enum(ROLE_DEFINITIONS.map((definition) => definition.role)).catch('unrelated'),
  buyer_score: zodStorageCount,
  genuine_interest: zodStorageCount,
  set_aside: zodStorageFlag,
  set_aside_reason: zodStorageText,
  engagements: zodStorageText,
  email: zodStorageText,
  email_status: z
    .enum(['notLooked', 'notEligible', 'pending', 'found', 'notFound'])
    .catch('notLooked'),
  phone: zodStorageText.catch(''),
  phone_status: z.enum(['notLooked', 'found', 'notFound']).catch('notLooked')
});

/** Rows a storage query answers with their record ids. */
export const zodRecordIDs = z.array(
  z.object({ id: z.union([z.string(), z.number().transform(String)]) })
);

/** The state record Lurka keeps in the app meta. */
export const zodStateRecord = z.object({
  stateUuid: z.string().min(1),
  version: z.string().catch('')
});

/** A deploy state's contents, as far as telling a Lurka one apart needs. */
export const zodStateContents = z.object({ resources: z.record(z.string(), z.unknown()) });

/** An `openAi.instruct` action, whose `answer` is a JSON object or its text. */
export const zodActionAnswer = z.object({ answer: z.unknown() }).catch({ answer: undefined });

/** The paraphrases `openAi.instruct` writes for the blurred rows. */
export const zodParaphrases = z.object({
  items: z.array(z.object({ index: z.number(), said: z.string() })).catch([])
});

/** Which posts the launch check calls launches, as `openAi.instruct` answers it. */
export const zodLaunchVerdicts = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      isLaunch: z.boolean(),
      // A missing or unusable handle counts as none: the launch is still kept.
      companyHandle: z.string().nullable().catch(null)
    })
  )
});

/** What an `x` action answers instead of a list when X refused, as a rate limit. */
export const zodXFallbackError = z
  .object({ fallbackErrorMessage: z.string() })
  .catch({ fallbackErrorMessage: 'no posts' });

/** What the user sells, as `openAi.instruct` answers it. */
export const zodSellsTo = z.object({ sellsTo: z.string() });

/** What the user sells, as kept in the app meta; empty when never set. */
export const zodStoredSellsTo = zodSellsTo.catch({ sellsTo: '' });

export const zodEmail = z.email();

/** Where an `email_waterfall` run context was seen to put the email. */
export const zodEmailPlaces = z
  .object({
    action: z.unknown().optional(),
    end: z.unknown().optional(),
    nodes: z.object({ end: z.unknown().optional() }).catch({ end: undefined }),
    email: z.unknown().optional()
  })
  .catch({ action: undefined, end: undefined, nodes: { end: undefined }, email: undefined });

export const zodEmailPlace = z.object({ email: z.string() });

/** The profile `linkedin` search puts in `runContext.action`. */
export const zodLinkedInProfile = z.object({
  action: z.object({
    linkedin_profile_url: z.string().catch(''),
    company_name: z.string().catch('')
  })
});

/** Where a `phone_waterfall` run context may put the phone. */
export const zodPhonePlaces = z
  .object({
    action: z.unknown().optional(),
    end: z.unknown().optional(),
    phone: z.unknown().optional()
  })
  .catch({ action: undefined, end: undefined, phone: undefined });

export const zodPhonePlace = z.object({ phone: z.string() });

/** Jev's answers to the promoter check. */
export const zodPromoterOutput = z
  .object({
    answers: z
      .object({
        launchPromoter: z.unknown(),
        promoCount: z
          .object({
            score: z.number().catch(-1),
            legend: z.record(z.string(), z.string()).catch({})
          })
          .catch({ score: -1, legend: {} })
      })
      .catch({ launchPromoter: undefined, promoCount: { score: -1, legend: {} } })
  })
  .catch({ answers: { launchPromoter: undefined, promoCount: { score: -1, legend: {} } } });

/** Jev's answers: probabilities clamped to 0 to 1, anything missing as 0. */
const zodProbability = z
  .number()
  .catch(0)
  .transform((value) => Math.min(1, Math.max(0, value)));
export const zodNoul = z.object({ noul: zodProbability }).catch({ noul: 0 });

const zodJudgeAnswers = z.object({
  role: z
    .object({ choice: z.string().catch(''), confidence: zodProbability })
    .catch({ choice: '', confidence: 0 }),
  potentialBuyer: zodNoul,
  genuineInterest: zodNoul
});

/** Jev's judgement of one person; a missing answer reads as an empty one. */
export const zodJudgeOutput = z
  .object({ answers: zodJudgeAnswers.catch(zodJudgeAnswers.parse({})) })
  .catch({ answers: zodJudgeAnswers.parse({}) });

/** Any Jev output that answered at all. */
export const zodAnyAnswers = z.object({ answers: z.record(z.string(), z.unknown()) });

const zodText = z.union([z.string(), z.number().transform(String)]).catch('');
const zodCount = z.coerce.number().pipe(z.number().nonnegative()).catch(0);

/** An X account as the `x` connector answers it, every field defaulted. */
export const zodXUser = z.object({
  user_id: zodText,
  handle: zodText,
  name: zodText,
  bio: zodText,
  location: zodText,
  followers_count: zodCount,
  following_count: zodCount,
  tweet_count: zodCount,
  verified: z.boolean().catch(false),
  created_at: zodText,
  profile_image_url: zodText,
  website: zodText
});

export const EMPTY_X_USER = zodXUser.parse({});

/** An X post as the `x` connector answers it, every field defaulted. */
export const zodXPost = z.object({
  tweet_id: zodText,
  text: zodText,
  created_at: zodText,
  like_count: zodCount,
  retweet_count: zodCount,
  reply_count: zodCount,
  quote_count: zodCount,
  view_count: zodCount,
  is_retweet: z.boolean().catch(false),
  author: zodXUser.catch(EMPTY_X_USER),
  quoted_tweet: z
    .object({ tweet_id: zodText, text: zodText, author: zodXUser.catch(EMPTY_X_USER) })
    .catch({ tweet_id: '', text: '', author: EMPTY_X_USER }),
  retweeted_tweet: z
    .object({ text: zodText, author: zodXUser.catch(EMPTY_X_USER) })
    .catch({ text: '', author: EMPTY_X_USER })
});

export const EMPTY_X_POST = zodXPost.parse({});

/** `linkedin.enrichPost`, as observed on 2026-12-04. */
export const zodLinkedInPost = z.object({
  linkedin_post_id: zodText,
  content_text: zodText,
  published_date: zodText,
  full_name: zodText,
  linkedin_profile_url: zodText,
  reaction_count: zodCount,
  comment_count: zodCount,
  repost_count: zodCount
});

/** `linkedin.enrichProfile`, as observed on 2026-12-04, for the post's author. */
export const zodLinkedInAuthor = z.object({
  urn: zodText,
  full_name: zodText,
  headline: zodText,
  location: zodText,
  profile_image_url: zodText,
  follower_count: zodCount,
  company_website: zodText
});

const zodLinkedInPerson = z.object({
  name: zodText,
  headline: zodText,
  linkedin_url: zodText,
  image_url: zodText,
  urn: zodText
});

export const EMPTY_LINKEDIN_PERSON = zodLinkedInPerson.parse({});

/** One item of `linkedin.searchPostReactions`: who reacted, never a profile photo. */
export const zodLinkedInReaction = z.object({
  reactor: zodLinkedInPerson.catch(EMPTY_LINKEDIN_PERSON)
});

const zodLinkedInReply = z.object({
  commenter: zodLinkedInPerson.catch(EMPTY_LINKEDIN_PERSON),
  created_at: zodCount,
  text: zodText
});

/** One item of `linkedin.searchPostComments`, its replies nested under it. */
export const zodLinkedInComment = zodLinkedInReply.extend({
  replies: z
    .array(zodLinkedInReply.catch({ commenter: EMPTY_LINKEDIN_PERSON, created_at: 0, text: '' }))
    .catch([])
});

/** The one line `cargo/deploy/deployFromApp.ts` writes last: what the deploy did, or why not. */
export const zodDeployResult = z.discriminatedUnion('isDeployed', [
  z.object({
    isDeployed: z.literal(true),
    created: z.number(),
    updated: z.number(),
    removed: z.number(),
    started: z.number()
  }),
  z.object({ isDeployed: z.literal(false), error: z.string() })
]);

/** A JSON map the store keeps; anything else reads as empty. */
export const zodStoredMap = z.record(z.string(), z.unknown()).catch({});

/** A claim bucket kept in Cargo's meta: uses so far, and when the bucket goes (epoch ms). */
export const zodMetaClaim = z.object({ used: z.number(), expiresAt: z.number() });

/** The one field of GitHub's repository answer the header shows: its stars. */
export const zodGitHubRepo = z.object({ stargazers_count: z.number() });
