# Lurka

Find buyers lurking in your audience.

[![License: MIT](https://img.shields.io/badge/license-MIT-black)](LICENSE)

Paste any post on X and see who, among the people who engaged with it, could actually buy from you.

Lurka reads everyone who replied to, reposted or quoted the post (likes are private on X), sorts each person with Jev, TypeSafe's model, sets aside creators, bots and paid promoters, and answers with two numbers: how many engaged, and how many could buy. The answer is public and needs no sign-up. It shows counts, the crowd, and blurred rows with a paraphrase of what each buyer said, never a name. **Sign in with Cargo** unlocks the names and turns every post you check into a small board: people warmest first, the companies they name, and how to reach them (a DM on X, or a work email when one is found). Lurka never posts, likes or messages anyone. You reply yourself.

X only. Sorted by TypeSafe, powered by Cargo.

## Run it

Copy `.env.example` to `.env.local` and fill it in:

| Variable | What it is |
| --- | --- |
| `APP_BASE_URL` | Where the app is served, public HTTPS. Cargo fetches `<APP_BASE_URL>/auth/client.json`. |
| `AUTH_SESSION_SECRET` | `openssl rand -hex 32`. Seals the session cookie; changing it signs everyone out. |
| `CARGO_API_TOKEN` | A token for the hosted workspace that reads posts for public answers. Never used for anyone signed in. |
| `CARGO_WORKSPACE_UUID` | Optional: the hosted workspace, when the token reaches more than one. |
| `PUBLIC_DAILY_READ_BUDGET` | New posts the hosted workspace starts reading per UTC day. Past it, posts wait in line for the next day. Default 600. `PUBLIC_DAILY_POST_CAP` is read when it is unset. |
| `PUBLIC_CONCURRENT_READS` | Public reads the hosted workspace runs at once; the rest wait in line and the page shows their place. Default 6. |
| `PUBLIC_VISITOR_DAILY_CAP` | New posts one visitor can have read per UTC day. Default 5. |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Redis over the Upstash REST API, required in production. Set by Vercel when a KV (Upstash for Redis) store is added to the project. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | The same, under the names the Upstash integration and console give. Set one pair. |
| `LURKA_CACHE_DIR` | Development without Redis: where results are kept. Default `.cache/`. |
| `CARGO_API_URL`, `CARGO_AUTH_ISSUER` | Optional, default `https://api.getcargo.io`. |
| `LURKA_TEST_FIXTURES` | For the end-to-end suite only, which sets it. Leave it unset. |

```bash
npm run dev                  # http://localhost:3000
npm run build && npm start   # production build
```

The hosted workspace needs an X connector. TypeSafe and OpenAI run on Cargo's managed connectors.

### Sign in with Cargo

Sign in works as in Tiltly and Olna, with `@cargo-ai/auth`: there is no OAuth client to register and no Cargo secret. The app serves its own client metadata at `<APP_BASE_URL>/auth/client.json`, Cargo fetches it, and the user signs in with PKCE; tokens live in an encrypted cookie. The proxy (`src/proxy.ts`) mounts `/auth/login`, `/auth/callback` and `/auth/logout` and refreshes the session. Because Cargo fetches the metadata, `APP_BASE_URL` must be reachable from the internet: a tunnel when running locally. A workspace admin allows the app in Cargo (Settings, Apps) before its workspace is listed. After sign-in the user picks a workspace once (`/app/onboarding`), and the app deploys its one model there.

Signed in, everything runs in the user's own workspace, on its credits:

- Unlocking a post reuses the people the public read already sorted when the "sells to" line is the same; otherwise it reads the post again.
- Work emails are looked up in the background with `email_waterfall` (about 90 seconds each, a few at once) for buyers with a plain full name and a company domain. The board fills in as they land; everyone else is reached by a DM on X.
- Every person sorted is written to the `lurka_engagers` model, and the post is added to the user's list (the app meta).

### How a post is read

All calls are Cargo connector actions made from the server (`orchestration.action.execute`, waiting for the run). `skill/SKILL.md` has every call.

1. The post: `x.getPostDetails`, and when it fails or answers without the post (it failed on every post on 2026-11-28), the first item of `x.getPostComments`, which is the post itself. A post neither returns gets the could-not-read state.
2. Who engaged: `getRetweeters`, `getPostComments` and `getQuoteTweets` at once. Replies older than the post and quotes of other posts are dropped, people are deduped by handle, the author is dropped, and the list stops at 500.
3. Who the author sells to: one `openAi.instruct` call on the author's profile and post.
4. Jev (`typesafe.evaluate`) on every person, ten at once: `role`, `potentialBuyer`, `genuineInterest`.
5. The paid promoter check on likely buyers only (`potentialBuyer >= 0.5`), six at once, alongside the sorting: `x.getUserPosts` (20 posts, retried with backoff when X rate-limits), with reposts counted apart from what they wrote, then two Jev questions. Anyone who boosted three or more launches by other accounts in the week of the post is set aside whatever Jev says.
6. A buyer: `potentialBuyer >= 0.7` and not set aside. Public answers also get one `openAi.instruct` call that paraphrases what the top buyers said; a paraphrase that lifts four words of the original, or names anyone, is replaced by a plain "Asked a question".

Every threshold is in `src/lib/lurkaConfig.ts`. Public reads are cached per post and counted against the daily and per-visitor caps; the cache sits behind the `ResultStore` interface (`src/server/store`), see [Storage](#storage).

### The landing and the leaderboard

Both show real public reads, never a sample. When a public read finishes, its post id goes to the front of one list in the store, `public-index` (newest first, each post once, the latest 400 kept: `ResultStore.prepend`). A finished answer the list does not know yet (read before the list existed, or carried over from another store) is added the first time its page is viewed.

- The landing features the read with the most people who could buy among the latest seven, and lists the others under "Checked recently". With no read yet it shows an empty crowd waiting for the first answer.
- The leaderboard ranks this week's reads (since Monday 00:00 UTC, by when they were read) by people who could buy, then by the share of them. Posts nobody could buy from are left off. Below three posts it keeps open spots; with none it invites the first one.

Both show the post and the counts, never anyone who engaged.

Measured on 2026-11-28 against a real post with 39 people engaged: the answer took 131 seconds and 1.47 credits.

## Storage

Results, the public index and the daily caps live behind one interface, `ResultStore` (`src/server/store`), with two implementations. `getResultStore()` picks Redis when a URL and token pair is set, and files otherwise.

- **Development** keeps each key as a JSON file under `.cache/` (or `LURKA_CACHE_DIR`), with a copy in memory. Nothing to set up.
- **Production** needs Redis over the Upstash REST API (Vercel KV is Upstash). A production server without it fails every store call with an error naming the variables to set, rather than falling back to files: Vercel's filesystem is read-only and each instance has its own, so results would vanish and the caps would count per instance. The one exception is the end-to-end suite, whose production build runs with `LURKA_TEST_FIXTURES=true` on files.

Each value is stored as JSON under the same key in both stores:

| Keys | What it holds | Size | Expires |
| --- | --- | --- | --- |
| `public:<postID>` | A public read: running with its progress, failed, or the finished counts and paraphrases (never a name). | About 1 KB | Never |
| `public-people:<postID>` | The sorted people behind a public answer, so signing in unlocks them without reading again. Kept on the server only. | About 0.75 KB per person sorted, so up to about 400 KB at the 500-person public cap | Never |
| `workspace:<workspaceUuid>:<postID>` | A signed-in read of a post: progress, failure, or the full analysis. Deleting the post removes it. | About 0.75 KB per person, up to about 1.5 MB at the 2,000-person workspace cap | Never |
| `public-index` | Every finished public read, newest first, each post once, the latest 400 (`publicConfig.indexCap`). | Under 10 KB | Never |
| `claims:public:<YYYY-MM-DD>` | How many new posts the hosted workspace read that UTC day, for the daily cap and the weekly count. | A number | 8 days after the day's first claim |
| `claims:visitor:<hash>` | How many new posts one visitor had read that UTC day. The hash changes daily and names nobody. | A number | 8 days after the first claim |

Sizes per person were measured on the fixture reads; real posts with long replies run larger. Check the Redis plan's request and value size limits against the largest workspace read.

In Redis, `claim` and `prepend` run as Lua scripts (`EVAL`), which Redis runs one at a time, so two requests on different instances never both take the last slot of a cap, and two reads finishing together both land in the index. A Redis call that fails or takes more than 4 seconds throws, and is logged, rather than answering as if the key were empty: a page shows an error instead of a wrong answer, and an unreachable store never passes for a post nobody read, which would read it again.

## Deploy

A standard Next.js app. On Vercel, set the variables above in Production. Reads run after the response with `after()` and can take a few minutes, so the routes that start them ask for 300 seconds (Fluid compute). Add a KV (Upstash for Redis) store to the project, which sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`; without one, every page that uses the store fails with an error naming them (see [Storage](#storage)). Keep deployment protection off the production domain, since Cargo fetches `/auth/client.json`.

### The reply bot

Anyone can reply to a post on X mentioning the bot account ("@lurka who could buy?"), and the bot answers in that thread with the counts and the link: "41 of 2,300 people who engaged could buy. See the breakdown: https://lurka.example/p/<id>". Replies carry counts only, never a name or a handle.

Vercel cron calls `/api/bot/tick` every minute (`vercel.json`; running it every minute needs a paid Vercel plan). Each tick reads new mentions with X API v2 (`GET /2/users/:id/mentions`), starts a public read for each one the limits let through, and posts the answer (`POST /2/tweets`) once the read is done. The post asked about is a post link in the mention, else the post it replies to. A read that fails gets one short reply; a post that cannot be read (private or deleted) gets none; a reply still waiting after 30 minutes is dropped.

The limits live in `botConfig` (`src/lib/lurkaConfig.ts`): each mention is weighed once; one author gets three answers per UTC day; a post gets one answer per UTC hour; 150 replies per UTC day in all; mentions older than 30 minutes, the bot's own posts, replies in the bot's threads, accounts younger than 30 days and accounts under 20 followers are ignored. Bot reads still count against `PUBLIC_DAILY_POST_CAP`, but not against the visitor cap.

| Variable | What it is |
| --- | --- |
| `LURKA_BOT_ENABLED` | `true` turns the bot on. Anything else and the tick does nothing. |
| `CRON_SECRET` | Vercel sends it as `Authorization: Bearer …` with each cron call; any other caller is refused. |
| `X_BOT_CONSUMER_KEY`, `X_BOT_CONSUMER_SECRET` | The X app's API key and secret. |
| `X_BOT_ACCESS_TOKEN`, `X_BOT_ACCESS_SECRET` | The bot account's access token and secret, with read and write permission (OAuth 1.0a user context). |
| `X_BOT_USER_ID`, `X_BOT_HANDLE` | The bot account's numeric id and handle. |
| `LURKA_BOT_DAILY_REPLIES` | Optional. Replies per UTC day, default 150. |
| `LURKA_BOT_AUTHOR_DAILY_REPLIES`, `LURKA_BOT_MIN_ACCOUNT_DAYS`, `LURKA_BOT_MIN_FOLLOWERS` | Optional. Default 3, 30 and 20. |

The X API plan must allow reading the mentions timeline and posting, at one mentions call per minute plus one post per reply. Its state lives in the result store: `bot:since-id` (the newest mention read), `bot:pending` (mentions waiting for their read), and `claims:bot:*` buckets for the caps and for answering each mention once.

## Cargo project

`cargo/` declares one model, `lurka_engagers`, in a `🔒 Lurka` folder. The app deploys it itself: picking a workspace deploys it the first time, and a newer version updates it in the background. `npm run cargo:check` validates it offline.

## What is where

- `src/app`: `/`, `/p/[postId]` and its share card, `/leaderboard`, `/app/posts`, `/app/posts/[postId]`, `/app/people`, `/app/onboarding`
- `src/product`: one folder per screen or component, on `@cargo-ai/ui`
- `src/server`: sign-in, server actions, the pipeline (`pipeline/`), the data layer (`data/`, with the end-to-end suite's `fixtures/`), the result store, the share cards
- `src/lib`: pure logic: filters, Jev, promoter rules, warmth, companies, paraphrases, the crowd, the board, CSV

## Agents

`public/llms.txt` and `skill/SKILL.md` describe how an agent runs the same pipeline with the Cargo CLI.

## Checks

```bash
npm run ci   # lint (biome, kit, code style, public text), type-check, tests, cargo check, build, e2e
```

The e2e tests need Chromium once: `npx playwright install chromium`. They build and start the app with `LURKA_TEST_FIXTURES=true` on an empty store of their own (`.cache-e2e-<port>/`): public reads play back fixture posts (made-up people, only our launch's counts are real) and make no Cargo call, and `/test/sign-in` sets a cookie in place of signing in. That route answers 404 without the variable. `E2E_PORT` runs the suite beside a server already on 3100.

## License

MIT. Built on Cargo.
