# The reply bot

Anyone can reply to a post on X mentioning the bot account ("@lurka_ai who could buy?"), and the bot answers in that thread with the counts and the link: "41 of 2,300 people who engaged could buy. See the breakdown: https://lurka.ai/p/<id>". Replies carry counts only, never a name or a handle.

Vercel cron calls `/api/bot/tick` every minute (`vercel.json`). Each tick reads new mentions with X API v2 (`GET /2/users/:id/mentions`), starts a public read for each one the limits let through, and posts the answer once the read is done. Answers go out through Cargo's X integration (`x.replyToPost` on the hosted workspace, 0.1 credit each), which acts in the bot account's browser session synced with Cargo's Chrome extension, so X takes them as the account's own. The session is found by `X_BOT_HANDLE` in `x.listAccounts` on each tick's first write, so a fresh sync from anyone's browser is picked up with no setting to change; when none is synced, each reply fails with "No synced X session for @handle". A reply that hangs is never sent again: the first try may have gone through. The post asked about is a post link in the mention, else the first post of the thread the mention sits in. A read that fails gets one short reply; a post that cannot be read (private or deleted) gets none; a reply still waiting after 30 minutes is dropped.

The limits live in `BOT_CONFIG` (`src/lib/lurkaConfig.ts`): each mention is weighed once; one author gets three answers per UTC day; a post gets one answer per UTC hour; 150 replies per UTC day in all; mentions older than 30 minutes, the bot's own posts, replies in the bot's threads, accounts younger than 30 days and accounts under 20 followers are ignored. Bot checks go through the same line and count against `PUBLIC_DAILY_READ_BUDGET`, but not against the visitor cap.

Each tick logs one line per mention it weighs: accepted with the post it reads, or skipped with the rule that stopped it (`tooOld`, `authorCap`, `botThread`, …). It also logs each reply it posts or drops. To find out why a mention got no answer, search the logs for its ID.

| Variable | What it is |
| --- | --- |
| `LURKA_BOT_ENABLED` | `true` turns the bot on. Anything else and the tick does nothing. |
| `CRON_SECRET` | Vercel sends it as `Authorization: Bearer …` with each cron call; any other caller is refused. |
| `X_BOT_CONSUMER_KEY`, `X_BOT_CONSUMER_SECRET` | The X app's API key and secret. |
| `X_BOT_ACCESS_TOKEN`, `X_BOT_ACCESS_SECRET` | The bot account's access token and secret (OAuth 1.0a user context), for reads. |
| `X_BOT_USER_ID`, `X_BOT_HANDLE` | The bot account's numeric id and handle. |
| `LURKA_BOT_DAILY_REPLIES` | Optional. Replies per UTC day, default 150. |
| `LURKA_BOT_AUTHOR_DAILY_REPLIES`, `LURKA_BOT_MIN_ACCOUNT_DAYS`, `LURKA_BOT_MIN_FOLLOWERS` | Optional. Default 3, 30 and 20. |

The X API plan must allow reading the mentions timeline, at one call per minute; posting no longer goes through it. To sync the session, open x.com logged in as the bot account with Cargo's Chrome extension, signed in to Cargo with access to the hosted workspace. It must stay logged in: logging the account out of x.com or changing its password ends the session, and replies fail (logged per mention) until it is synced again. Its state lives in the result store (see [storage.md](storage.md)): `bot:since-id` (the newest mention read), `bot:pending` (mentions waiting for their read), and `claims:bot:*` buckets for the caps and for answering each mention once.

The bot account is @lurka_ai. It stays off until `LURKA_BOT_ENABLED=true` and every `X_BOT_` variable is set; a tick that finds one missing logs which.

The account's header image is drawn by `npm run x-banner -- <output.png>` (`src/server/og/xBanner.tsx`), in the share cards' look, and uploaded by hand on X.

The same tick also runs autopost, which posts about a few recent launches a day from the bot account: see [autopost.md](autopost.md). Seed reads run in it too: see [seed-reads.md](seed-reads.md). The tick answers `{ reply, autopost, seed }`, one report for each.
