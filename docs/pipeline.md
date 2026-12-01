# How a post is read

Every step is a Cargo connector action made from the server (`orchestration.action.execute`, waiting for the run). Every threshold lives in `src/lib/lurkaConfig.ts`, and `skill/SKILL.md` lists every call for an agent running the same pipeline with the Cargo CLI.

1. **The post.** `x.getPostDetails`, and when it fails or answers without the post, the first item of `x.getPostComments`, which is the post itself. A post neither returns gets the could-not-read state.
2. **Who engaged.** `getRetweeters`, `getPostComments` and `getQuoteTweets` at once, up to 5,000 people (`PEOPLE_CONFIG.listCap`). Replies older than the post and quotes of other posts are dropped, people are deduped by handle, and the author and their own company accounts are dropped. People who wrote something (replies, then quotes) come before reposters, so a sample keeps the best signal.
3. **Who the author sells to.** One `openAi.instruct` call on the author's profile and post, unless the signed-in user set it in Settings or on the post.
4. **Sorting.** Jev (`typesafe.evaluate`) on each person, ten at once: `role`, `potentialBuyer`, `genuineInterest`. A public answer sorts up to 500 people (`publicSortCap`), a signed-in read up to 2,000 (`workspaceSortCap`). Sorting stops starting new people 8 minutes into the read (`sortMilliseconds`), so a huge post still finishes inside Vercel's 800-second request; the answer then says it is a sample.
5. **The paid promoter check**, on likely buyers only (`potentialBuyer >= 0.5`), six at once, alongside the sorting: `x.getUserPosts` (20 posts, retried with backoff when X rate-limits), reposts counted apart from what they wrote, then two Jev questions. Anyone who boosted three or more launches by other accounts in the week of the post is set aside whatever Jev says. Company accounts are never buyers.
6. **The answer.** A buyer has `potentialBuyer >= 0.7` and is not set aside. A public answer also gets one `openAi.instruct` call that paraphrases what the top buyers said; a paraphrase that lifts four words of the original, or names anyone, is replaced by a plain "Asked a question".

## Public checks

A public check runs in the hosted workspace (`CARGO_API_TOKEN`), on its credits, and is kept per post: the second visitor gets the answer at once.

- **The line.** At most `PUBLIC_CONCURRENT_READS` checks run at once; the rest wait in line and their page shows their place. A finished check starts the next one, and so does every status poll of a waiting post, since there is no worker on Vercel.
- **The budget.** `PUBLIC_DAILY_READ_BUDGET` checks start per UTC day. Past it, posts stay in line for the next day; nobody is refused.
- **Per visitor.** `PUBLIC_VISITOR_DAILY_CAP` new posts per visitor per UTC day, by a hash of the address that changes daily.
- **Dead checks.** A check that said nothing for 15 minutes died with its instance. It is started once more; if it dies again, its page says the post was too big to read here and points to signing in.

Measured on 2026-11-28: a post with 39 people engaged took 131 seconds and 1.47 credits; sorting costs about 0.022 credits a person.

## Signed in

Everything runs in the user's own workspace, on its credits.

- Unlocking a post reuses the people the public check already sorted when "what you sell" is the same; otherwise it reads the post again.
- Work emails come from `email_waterfall` (about 90 seconds each, a few at once) for buyers with a plain full name and a company domain. Phone numbers, on request, from `linkedin.findProfileUrl` then `phone_waterfall`.
- Every person sorted is written to the `lurka_engagers` model, and the post is added to the user's list.

## Sign in with Cargo

Sign in works as in Olna, with `@cargo-ai/auth`: no OAuth client to register and no Cargo secret. The app serves its own client metadata at `<APP_BASE_URL>/auth/client.json`, Cargo fetches it, and the user signs in with PKCE; tokens live in an encrypted cookie. `src/proxy.ts` mounts `/auth/login`, `/auth/callback` and `/auth/logout`. Cargo vouches for lurka.ai, so workspaces on the default app policy list it without an admin step. After sign-in the user picks a workspace once (`/app/onboarding`), and the app deploys its one model there. A new Cargo workspace answers queries about a minute after it is created, once its system of record is set up: the app waits for that, for up to 150 seconds, before it deploys the model or writes a read's rows, since rows written before then are lost.

For development, `LURKA_LOCAL_SIGN_IN=true` signs in as the workspace of `CARGO_API_TOKEN` instead, since Cargo cannot fetch metadata from localhost. It is ignored in production builds and on any host but this machine.

## The landing and the leaderboard

Both show real public checks, never samples. A finished check's post goes to the front of `public-index` (newest first, the latest 400). The landing features the check with the most people who could buy among the latest seven and shows this week's totals under the paste box. The leaderboard ranks this week's checks (since Monday 00:00 UTC) by people who could buy, then by their share. Neither ever shows anyone who engaged.
