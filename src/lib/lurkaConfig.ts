/**
 * Every threshold and limit Lurka runs on, in one place. The judging numbers were
 * calibrated on real posts read on 2026-11-27 and 2026-11-28: change them here, nowhere else.
 */

export const PEOPLE_CONFIG = {
  /**
   * The most people a list reads. Lists are cheap (0.02 credits per 100 people on Cargo's X
   * connector, which allows 10,000), so "engaged" counts everyone on any real post.
   */
  listCap: 5000,
  /**
   * The most people one read sorts with TypeSafe, the cost that grows (about 2 credits per 100):
   * a public read runs on the hosted workspace's credits, a signed-in one on the user's. People
   * who wrote something are sorted first, so a sample keeps the best signal.
   */
  publicSortCap: 500,
  workspaceSortCap: 2000,
  /**
   * How long a read keeps starting to sort people. Vercel ends a request after 800 s; reading the
   * lists takes up to a minute and the paraphrases and late promoter checks need the rest. A
   * 10M-view post sorted 174 people in 300 s on 2026-11-29, so a huge post ends as a sample.
   */
  sortMilliseconds: 480_000,
  /** What sorting one person costs, measured on a 500-person read on 2026-11-28 (10.74 credits). */
  creditsPerSortedPerson: 0.022,
  /**
   * The top of the range a check shows before spending: a 117-person post cost 5.8 credits on
   * 2026-11-29, because more of a small crowd needs the paid promoter check, and X retries add up.
   */
  creditsPerSortedPersonHigh: 0.05,
  /** X's counts lag what its lists return, so lists ask for a little more than the count. */
  listMargin: 1.3,
  listExtra: 20,
  /** How many things one person wrote go to Jev. */
  textsPerPerson: 3,
  /** The `x` connector allows 10 calls a second. */
  xCallsPerSecond: 10
} as const;

export const ACTION_CONFIG = {
  /**
   * How long one Cargo action may take before it counts as hung. On 2026-11-29 a call got no
   * answer for 5 minutes and sank a whole check; X calls answer in seconds, tools like the email
   * lookup in about 90 s.
   */
  connectorTimeoutMilliseconds: 120_000,
  toolTimeoutMilliseconds: 240_000,
  /** A hung X call is tried once more: it costs a fraction of a credit. Tools are not retried. */
  connectorRetries: 1
} as const;

export const JUDGE_CONFIG = {
  /** Jev answers in about 1.8 s; ten at once keeps a 200-person post near a minute. */
  concurrency: 10,
  /** A buyer: potentialBuyer at or above this, and not set aside as a paid promoter. */
  buyerThreshold: 0.7,
  /** Likely buyers get the paid promoter check: it costs one X read and one Jev call each. */
  candidateThreshold: 0.5,
  /** What they wrote counts as interest in the product from here. */
  interestThreshold: 0.5,
  retries: 2,
  retryDelayMilliseconds: 1500
} as const;

export const PROMOTER_CONFIG = {
  /** Recent posts read with `x.getUserPosts`. */
  postLimit: 20,
  /** `getUserPosts` hit rate limits at 8 at once before; 6 with backoff stays under them. */
  concurrency: 6,
  retries: 4,
  retryDelayMilliseconds: 1500,
  /** Set aside at or above this launchPromoter probability... */
  threshold: 0.5,
  /** ...or at or above this one, for an account with this many followers or more... */
  largeAccountThreshold: 0.4,
  largeAccountFollowers: 20_000,
  /** ...or when they boosted this many launches by other accounts in the week before the post. */
  weeklyLaunchesThreshold: 3,
  weekMilliseconds: 7 * 24 * 60 * 60 * 1000,
  /** Words that mark a post as a launch: "introducing", "now live", "we just shipped". */
  launchPattern:
    /\b(introducing|launch(ed|ing)?|now live|just shipped|we shipped|product ?hunt|is live|out now|announcing|beta is open|waitlist)\b/i
} as const;

export const EMAIL_CONFIG = {
  /** `email_waterfall` takes about 89 s; a few at once keeps the board filling in. */
  concurrency: 5,
  /** Domains that say nothing about where someone works. */
  genericDomains: [
    'linkedin.com',
    'x.com',
    'twitter.com',
    'github.com',
    'linktr.ee',
    't.co',
    'youtube.com',
    'substack.com',
    'medium.com',
    'calendly.com',
    'bio.link',
    'beacons.ai',
    'instagram.com',
    'tiktok.com',
    'intro.co',
    'gmail.com',
    'notion.site',
    'carrd.co'
  ]
} as const;

export const SELLS_TO_CONFIG = {
  /** The longest "who they sell to" line a person may write, or inference may keep. */
  maxLength: 160
} as const;

export const WORKSPACE_CONFIG = {
  /**
   * Cargo reads lag writes by 20 to 60 seconds: the rows and contacts the app just wrote are
   * shown from memory for this long, and a read just saved still counts as answered.
   */
  recentWriteMilliseconds: 120_000,
  /** A signed-in read that failed says why for this long; after that it can simply start again. */
  failureMilliseconds: 10 * 60 * 1000,
  /**
   * Work email lookups that answered nothing for this long died with their instance. Each takes
   * about 90 s and gives up at 240 s, so a live one always answers sooner.
   */
  emailLookupStaleMilliseconds: 5 * 60 * 1000,
  /** A save waits for its rows to come back from a query before updating them, this often... */
  rowWaitMilliseconds: 10_000,
  /** ...and at most this many times: two minutes, twice Cargo's usual lag. */
  rowWaitAttempts: 12,
  /** Rows one query asks for at most; the board splits its reads across queries past this. */
  rowsPerQuery: 10_000,
  /**
   * After writing rows the app asks Cargo to merge them into the model (`model.refresh`), so
   * queries see them in seconds. The merge usually takes 2 to 11 s (56 s at p90); past this the
   * app goes on, and the rows still show a little later.
   */
  modelRefreshMilliseconds: 60_000,
  /**
   * A new Cargo workspace answers queries about a minute after it is created, once its
   * system of record is set up (measured at 70 to 85 s). Until then the app checks again this often...
   */
  systemOfRecordWaitStepMilliseconds: 3_000,
  /** ...for at most this long, then asks the person to try again in a minute. */
  systemOfRecordWaitMilliseconds: 150_000
} as const;

export const WARMTH_CONFIG = {
  /** Points per engagement: writing something counts more than a repost or a reaction. */
  weights: { reply: 3, comment: 3, quote: 3, repost: 1, reaction: 1 },
  /** Extra share of the points when Jev saw interest in the product itself. */
  interestBonus: 0.5,
  /** An engagement counts half as much after this many days. */
  halfLifeDays: 7,
  /** How fast points fill the 0 to 100 scale. */
  scale: 3,
  /** The fit with what the user sells scales warmth between this floor and 1. */
  fitFloor: 0.6
} as const;

export const PUBLIC_CONFIG = {
  /**
   * New posts the hosted workspace starts reading per UTC day, unless PUBLIC_DAILY_READ_BUDGET
   * (or its older name PUBLIC_DAILY_POST_CAP) says. Past it, posts wait in line for the next day.
   */
  dailyReadBudget: 600,
  /**
   * Public reads the hosted workspace runs at once, unless PUBLIC_CONCURRENT_READS says. X takes
   * 10 calls a second and a read lasts one to three minutes; the rest wait in line.
   */
  concurrentReads: 6,
  /**
   * A read that finishes this soon after its request began starts the next one in line in the
   * same request. Later, the next status poll does it, so a chain never outlasts the request.
   */
  chainWithinMilliseconds: 2 * 60 * 1000,
  /**
   * How often a public result page that is still reading, or waiting in line, asks for news. Every
   * refresh reads the hosted workspace's meta about ten times, and those reads share one Cargo API
   * limit of 1,000 a minute: at 1.5 s, a handful of open tabs would reach it.
   */
  readingRefreshMilliseconds: 3000,
  queuedRefreshMilliseconds: 5000,
  /** New posts one visitor can start per UTC day, unless PUBLIC_VISITOR_DAILY_CAP says. */
  visitorDailyCap: 5,
  /** Buyer paraphrases a public answer shows, never with a name. */
  previewCount: 6,
  /** Paraphrases written for a public answer. */
  paraphraseCount: 20,
  /** A read that said nothing for this long died with its instance and can start again. */
  staleRunMilliseconds: 15 * 60 * 1000,
  /** How many times a read that died is started again before it is answered as failed. */
  staleRetries: 1,
  /** An answer older than this offers a refresh: the post is read again, as a new check. */
  refreshAfterHours: 24,
  /**
   * Finished public reads the index keeps, newest first: the landing's recent answers and the
   * week's leaderboard come from it.
   */
  indexCap: 400,
  /**
   * How long the landing and the leaderboard show the same answers before reading the index again.
   * A new answer reaches them within this.
   */
  overviewCacheSeconds: 60,
  /** Recent answers the landing reads: the featured one, and the newest for the line under the board. */
  recentCount: 7,
  /** Rows the leaderboard shows. */
  leaderboardSize: 25,
  /** Real answers a guide page shows as proof. */
  guideProofCount: 3,
  /** Below this many ranked posts the leaderboard keeps open spots, so it never looks broken. */
  leaderboardOpenSpots: 3,
  /**
   * An author's page is listed in search and the sitemap from this many answered posts someone
   * engaged with: with one, it would only repeat that post's page.
   */
  authorIndexMinPosts: 2,
  /** Posts an author's page keeps, newest first. */
  authorPostCap: 100,
  /** Authors the sitemap's list keeps, newest read first. */
  indexedAuthorCap: 2000
} as const;

export const BOT_CONFIG = {
  /** Replies the bot posts per UTC day, unless LURKA_BOT_DAILY_REPLIES says. */
  dailyReplies: 150,
  /** Mentions answered for one author per UTC day, unless LURKA_BOT_AUTHOR_DAILY_REPLIES says. */
  authorDailyReplies: 3,
  /** Accounts younger than this are ignored, unless LURKA_BOT_MIN_ACCOUNT_DAYS says. */
  minAccountAgeDays: 30,
  /** Accounts with fewer followers are ignored, unless LURKA_BOT_MIN_FOLLOWERS says. */
  minFollowers: 20,
  /** A waiting reply is dropped after this long: an answer that late reads as spam. */
  pendingLifetimeMilliseconds: 30 * 60 * 1000,
  /** Older mentions are ignored, so a first tick or a long pause never answers a backlog. */
  mentionLifetimeMilliseconds: 30 * 60 * 1000,
  /** Mentions read per page (X allows 5 to 100), and pages read per tick at most. */
  mentionsPerPage: 100,
  mentionPages: 3,
  /** X's limit for a post. */
  replyLimit: 280
} as const;

export const AUTOPOST_CONFIG = {
  /**
   * Launches read per UTC day, unless LURKA_AUTOPOST_DAILY_READS says: by default every launch
   * the check keeps, since it sees `launchCheckSize`. Each public read costs about 11 to 25
   * hosted credits, so the default spends at most about 500 a day. Counted apart from the
   * visitor cap; the reads still join the public line and its daily budget.
   */
  dailyReads: 20,
  /** Replies under launches per UTC day, unless LURKA_AUTOPOST_DAILY_POSTS says. */
  dailyPosts: 3,
  /** A launch is replied to only when at least this many people engaged with it. */
  minPostEngaged: 5,
  /** The UTC hour from which the day's search runs, unless LURKA_AUTOPOST_DISCOVER_HOUR says. */
  discoverHourUTC: 14,
  /** The UTC hour from which the day's replies go out, unless LURKA_AUTOPOST_POST_HOUR says. */
  postHourUTC: 16,
  /** The UTC hour of the optional digest, unless LURKA_AUTOPOST_DIGEST_HOUR says. */
  digestHourUTC: 15,
  /** Launches posted between these ages, so their engagement has settled but is still news. */
  minAgeHours: 12,
  maxAgeHours: 72,
  /**
   * What recent search looks for: launch phrases, in English, never a repost or a reply. The
   * last ones are how companies announce ("Introducing…", "Now available…"); they catch posts
   * that are not launches too, which the launch check drops.
   */
  searchPhrases: [
    'launching today',
    'launched today',
    'we just launched',
    'just launched',
    'we launched',
    'is now live',
    'live on Product Hunt',
    'launched on Product Hunt',
    'excited to launch',
    'proud to launch',
    'shipping today',
    'introducing',
    'now available',
    'today we’re releasing',
    "today we're releasing",
    'now in beta',
    'rolling out',
    'available today',
    'now live',
    'we’re launching',
    "we're launching",
    'just shipped',
    'officially launched'
  ],
  /**
   * Searches a UTC day may run, an hour apart, until one finds a launch to read: a day whose
   * search finds none, or that X refuses, tries again the next hour, never past this.
   */
  discoverTriesPerDay: 4,
  /** The best ranked launches a model checks each day, in one call, before any is read. */
  launchCheckSize: 20,
  /** Results per search page (X allows 10 to 100), and pages per day at most. */
  searchPageSize: 100,
  searchPages: 5,
  /** How replies, reposts and quotes weigh in a launch's rank: people who wrote something count more. */
  weights: { reply: 2, repost: 1, quote: 3 },
  /** A launch needs this weighted score, and at least this many replies, to be read. */
  minScore: 15,
  minReplies: 2,
  /** Authors with younger accounts are skipped. */
  minAccountAgeDays: 90,
  /** More cashtags, hashtags or mentions than this reads as a shill or a giveaway. */
  maxHashtags: 4,
  maxMentions: 4,
  /** A handle or bio that says it is a bot. */
  botHandlePattern: /^bot|_bot|bot\d*$/i,
  botBioPattern: /\b(a bot|bot account|automated account|auto-?posts?|automated posts?)\b/i,
  giveawayPattern:
    /\b(giveaway|give away|airdrop|whitelist|tag \d+ friends|follow (and|&|\+) (rt|retweet|repost)|rt to win|to enter)\b/i,
  cryptoPattern:
    /\b(crypto|web3|nft|memecoin|meme coin|presale|pre-sale|token sale|tokenomics|tge|solana|ethereum|bitcoin|defi|degen|perps?|perpetuals?|prop firm|funded traders?|leverage|futures|staking|on-?chain|dex)\b|pump\.fun/i,
  /** A launch that is not a product: a feature in the press, a show, music or merch. */
  notProductPattern:
    /\b(magazine|interview|podcast|episode|album|mixtape|music video|livestream|live stream|merch|tour dates|tickets)\b/i,
  /** A launch waits this long for its read before it is dropped. */
  pendingLifetimeMilliseconds: 30 * 60 * 60 * 1000,
  /** Reads the digest lists at most: the ones with the most buyers. */
  digestSize: 3,
  /** X's limit for a post. */
  postLimit: 280
} as const;

export const SEED_CONFIG = {
  /**
   * Seed reads started per UTC day, unless LURKA_SEED_DAILY_READS says. Each costs about 11 to
   * 25 hosted credits, so the default spends at most about 500 a day. The reads join the public
   * line and count against its daily budget.
   */
  dailyReads: 20,
  /** The UTC hour from which the day's seeding runs, unless LURKA_SEED_HOUR says. */
  hourUTC: 2,
  /** Handles worked through per minute, so one tick never runs long. */
  handlesPerTick: 5,
  /** Recent posts read per handle with `x.getUserPosts`, in one call. */
  postLimit: 100,
  /** Posts between these ages: engagement has settled, and the launch is still the account's. */
  minAgeHours: 12,
  maxAgeHours: 180 * 24
} as const;
