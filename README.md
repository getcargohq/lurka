# Realreach

[![License: MIT](https://img.shields.io/badge/license-MIT-black)](LICENSE)

Your post got views. Who could actually buy?

Paste any X post. Realreach reads everyone who reposted, replied to or quoted it, works out who the author sells to from their own profile, judges each person with Jev (TypeSafe's model), sets aside creators, bots and launch promoters, and says how many could buy. The result page is public and shareable, with its own card on X. Signing in with Cargo unlocks the list itself on the same page: who they are, why they fit, what they wrote, and their work email, kept in your own Cargo workspace.

## Run the demo

```bash
npm install
npm run demo
```

Open http://localhost:3000. Demo mode (`REALREACH_DEMO`, on unless set to `false`) serves every page from fixture data and makes no Cargo call. It has one post, Cargo's own launch of 2026-11-20 (`/p/2123850834622742627`), with the real aggregate counts (276,632 views, 121 people engaged, 20 could buy) and fictional people in the list. On demo data, Sign in with Cargo sets a cookie instead (`/demo/sign-in`) and unlocks the list on the same page; Sign out clears it.

## Run with Cargo

Put the settings in `.env.local`; `.env.example` lists every variable.

```bash
REALREACH_DEMO=false
APP_BASE_URL=https://your-tunnel.trycloudflare.com
AUTH_SESSION_SECRET=$(openssl rand -hex 32)
CARGO_API_TOKEN=...            # the hosted workspace, for public result pages
PUBLIC_DAILY_POST_CAP=50
```

```bash
npm run dev                  # http://localhost:3000
npm run build && npm start   # production build
```

### Two ways a post is read

- **Public result pages** run in one hosted Cargo workspace, with `CARGO_API_TOKEN`. That token is the only shared credential in the app. It is used for nothing else: never for a signed-in person, never to show a name. A public page shows counts only; the judged people stay on the server. Each post is read once and cached. New posts count against `PUBLIC_DAILY_POST_CAP` per UTC day (default 50). Without a token, public pages for unread posts say the hosted reader is off. The hosted workspace needs an X connector.
- **Signed in**, the list is unlocked in the person's own workspace, as them, on their credits. When the public read already judged everyone for the same "sells to" line, its people are reused and only the buyers' work emails are looked up (`email_waterfall`). Editing the line reads the post again in their workspace. Every person judged is written to the `realreach_engagers` model, and the post is added to their history (the Cargo app meta). Their workspace needs its own X connector only when the post is read again there.

Sign in with Cargo works as in Tiltly: no OAuth client and no Cargo secret. The app serves its own client metadata at `<APP_BASE_URL>/auth/client.json`, which Cargo fetches, so `APP_BASE_URL` must be public HTTPS (a tunnel locally). A workspace admin allows the app in Cargo (Settings, Apps) before its workspace is listed.

`CARGO_AUTH_ISSUER` and `CARGO_API_URL` are optional and default to `https://api.getcargo.io`. `CARGO_WORKSPACE_UUID` picks the hosted workspace when the token reaches more than one. `REALREACH_CACHE_DIR` moves the result cache (default `.cache/`).

### The pipeline

All calls are Cargo connector actions, made from the server through `@cargo-ai/api` (`orchestration.action.execute`, waiting for the run), the call `cargo-ai orchestration action execute --wait-until-finished` makes. For v1 the pipeline is orchestrated in the app rather than deployed as a Cargo workflow: it needs live progress, per-person concurrency and a rate limit across steps, which are simpler here. `skill/SKILL.md` has every call.

1. `x.getPostDetails`, then `x.getRetweeters`, `x.getPostComments` and `x.getQuoteTweets` (limits from the post's own counts, at most 500). Likes are private on X, so `getPostLikers` is never called. X calls are spaced at 10 a second.
2. Replies older than the post and quotes of other posts are dropped; people are deduped by lowercased handle, the author is dropped, and the list stops at 500.
3. Who the author sells to: one `openAi.instruct` call on the author's bio, website address and post (`src/lib/sellsTo.ts`), with "a B2B software product" as the fallback.
4. One `typesafe.evaluate` per person, about 10 at once, with three questions: `role`, `potentialBuyer` and `genuineInterest` (`src/lib/jev.ts`).
5. Buyer candidates (`potentialBuyer >= 0.7`) get the promoter check, two at a time: `x.getUserPosts` (20 posts, retried when it answers `fallbackErrorMessage`) and two Jev questions. Every threshold is in `src/lib/promoterConfig.ts`.
6. A buyer is `potentialBuyer >= 0.7` and not set aside (`src/lib/buyerRule.ts`).

Results are kept behind the `ResultStore` interface (`src/server/store`): memory plus JSON files for v1, replaceable by a key-value store such as Vercel KV.

### Agents

`public/llms.txt` and `skill/SKILL.md` describe how an agent runs the same pipeline with the Cargo CLI (`cargo-ai login`, then the action calls above).

## Deploy

A standard Next.js app. On Vercel, set these in Production:

| Variable | Value |
| --- | --- |
| `REALREACH_DEMO` | `false` |
| `APP_BASE_URL` | the public URL, no trailing slash |
| `AUTH_SESSION_SECRET` | `openssl rand -hex 32`; changing it signs everyone out |
| `CARGO_API_TOKEN` | a token for the hosted workspace (public pages only) |
| `PUBLIC_DAILY_POST_CAP` | new public reads per day, default 50 |

Reads run after the response with `after()` and can take a few minutes: the routes that start them ask for 300 seconds (Vercel Fluid compute). On Vercel the file cache only lives as long as an instance (`REALREACH_CACHE_DIR=/tmp/realreach`); swap in a key-value store before real traffic. Keep deployment protection off the production domain, since Cargo fetches `/auth/client.json`.

## Cargo project

`cargo/` declares one model, `realreach_engagers` (post_id, handle, name, title, company, website, role, buyer_score, genuine_interest, set_aside, set_aside_reason, how_engaged, what_they_wrote, email, judged_at), in a `🔒 Realreach` folder. The app deploys it itself, as Tiltly does: picking a workspace deploys it the first time, and a newer version updates it in the background. `npm run cargo:check` validates it offline.

## What is here

- `src/app` routes: `/` and `/p/[postId]` (with its OpenGraph and X card images), `/leaderboard`, `/app/onboarding`
- `src/product` screens and components; `src/client` browser helpers
- `src/server` sign-in, server actions, the pipeline (`pipeline/`), the data layer (`data/`), the result store, the card image
- `src/lib` pure helpers: filters, Jev questions and answers, the buyer and promoter rules, CSV
- `data/leaderboard.json` this week's launches; v1 is a clearly marked sample, the weekly job comes later

## Checks

```bash
npm run ci   # lint, type-check, tests, cargo check, build, navigation tests
```

The navigation tests need Chromium once: `npx playwright install chromium`.

## License

MIT. Built on Cargo.
