# Realreach

[![License: MIT](https://img.shields.io/badge/license-MIT-black)](LICENSE)

Paste any post on X and see who, among the people who engaged with it, could actually buy from you.

Realreach reads everyone who replied to, reposted or quoted the post (likes are private on X), sorts each person with Jev, TypeSafe's model, sets aside creators, bots and paid promoters, and answers with two numbers: how many engaged, and how many could buy. The answer is public and needs no sign-up. It shows counts, the crowd, and blurred rows with a paraphrase of what each buyer said, never a name. **Sign in with Cargo** unlocks the names and turns every post you check into a small board: people warmest first, the companies they name, and how to reach them (a DM on X, or a work email when one is found). Realreach never posts, likes or messages anyone. You reply yourself.

X only. Sorted by TypeSafe, powered by Cargo.

## Run the demo

```bash
npm install
npm run demo        # http://localhost:3000
```

Demo mode (`REALREACH_DEMO=true`) runs every page on fixtures and makes no Cargo call, so it needs no token.

| Where | What it shows |
| --- | --- |
| `/` | The landing page, built around our launch (276,632 views, 121 engaged, 20 could buy: real counts) |
| Paste `x.com/aureeaubert/status/2123850834622742627` | The reading screen for about nine seconds, then the answer |
| `/p/2124466200000000001` | A tips post where nobody could buy (sample) |
| `/p/<any other id>` | The could-not-read state |
| `/leaderboard` | The weekly leaderboard (sample data; the first edition is written by hand) |
| See who they are, free | A demo sign-in cookie, then the board: `/app/posts/...`, `/app/people`, `/app/posts` |

Every person in the demo is made up. Only our launch's counts and text are real.

## Run with Cargo

Copy `.env.example` to `.env.local` and fill it in:

| Variable | What it is |
| --- | --- |
| `REALREACH_DEMO` | `false` to use Cargo. Anything else, or unset, is the demo. |
| `APP_BASE_URL` | Where the app is served, public HTTPS. Cargo fetches `<APP_BASE_URL>/auth/client.json`. |
| `AUTH_SESSION_SECRET` | `openssl rand -hex 32`. Seals the session cookie; changing it signs everyone out. |
| `CARGO_API_TOKEN` | A token for the hosted workspace that reads posts for public answers. Never used for anyone signed in. |
| `CARGO_WORKSPACE_UUID` | Optional: the hosted workspace, when the token reaches more than one. |
| `PUBLIC_DAILY_POST_CAP` | New posts the hosted workspace reads per UTC day. Default 50. |
| `PUBLIC_VISITOR_DAILY_CAP` | New posts one visitor can have read per UTC day. Default 5. |
| `REALREACH_CACHE_DIR` | Where results are cached. Default `.cache/`. |
| `CARGO_API_URL`, `CARGO_AUTH_ISSUER` | Optional, default `https://api.getcargo.io`. |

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
- Every person sorted is written to the `realreach_engagers` model, and the post is added to the user's list (the app meta).

### How a post is read

All calls are Cargo connector actions made from the server (`orchestration.action.execute`, waiting for the run). `skill/SKILL.md` has every call.

1. The post: `x.getPostDetails`, and when it fails or answers without the post (it failed on every post on 2026-11-28), the first item of `x.getPostComments`, which is the post itself. A post neither returns gets the could-not-read state.
2. Who engaged: `getRetweeters`, `getPostComments` and `getQuoteTweets` at once. Replies older than the post and quotes of other posts are dropped, people are deduped by handle, the author is dropped, and the list stops at 500.
3. Who the author sells to: one `openAi.instruct` call on the author's profile and post.
4. Jev (`typesafe.evaluate`) on every person, ten at once: `role`, `potentialBuyer`, `genuineInterest`.
5. The paid promoter check on likely buyers only (`potentialBuyer >= 0.5`), six at once, alongside the sorting: `x.getUserPosts` (20 posts, retried with backoff when X rate-limits), with reposts counted apart from what they wrote, then two Jev questions. Anyone who boosted three or more launches by other accounts in the week of the post is set aside whatever Jev says.
6. A buyer: `potentialBuyer >= 0.7` and not set aside. Public answers also get one `openAi.instruct` call that paraphrases what the top buyers said; a paraphrase that lifts four words of the original, or names anyone, is replaced by a plain "Asked a question".

Every threshold is in `src/lib/realreachConfig.ts`. Public reads are cached per post and counted against the daily and per-visitor caps; the cache sits behind the `ResultStore` interface (`src/server/store`), files for v1.

Measured on 2026-11-28 against a real post with 39 people engaged: the answer took 131 seconds and 1.47 credits.

## Deploy

A standard Next.js app. On Vercel, set the variables above in Production. Reads run after the response with `after()` and can take a few minutes, so the routes that start them ask for 300 seconds (Fluid compute). The file cache lives only as long as an instance (`REALREACH_CACHE_DIR=/tmp/realreach`): swap in a key-value store before real traffic. Keep deployment protection off the production domain, since Cargo fetches `/auth/client.json`.

## Cargo project

`cargo/` declares one model, `realreach_engagers`, in a `🔒 Realreach` folder. The app deploys it itself: picking a workspace deploys it the first time, and a newer version updates it in the background. `npm run cargo:check` validates it offline.

## What is where

- `src/app`: `/`, `/p/[postId]` and its share card, `/leaderboard`, `/app/posts`, `/app/posts/[postId]`, `/app/people`, `/app/onboarding`
- `src/product`: one folder per screen or component, on `@cargo-ai/ui`
- `src/server`: sign-in, server actions, the pipeline (`pipeline/`), the data layer (`data/`, with `demo/`), the result store, the share card
- `src/lib`: pure logic: filters, Jev, promoter rules, warmth, companies, paraphrases, the crowd, the board, CSV
- `data/leaderboard.json`: this week's launches; the first edition is sample data written by hand

## Agents

`public/llms.txt` and `skill/SKILL.md` describe how an agent runs the same pipeline with the Cargo CLI.

## Checks

```bash
npm run ci   # lint (biome, kit, code style, public text), type-check, tests, cargo check, build, e2e
```

The e2e tests need Chromium once: `npx playwright install chromium`.

## License

MIT. Built on Cargo.
