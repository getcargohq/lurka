# Autopost

Once a day the bot account reads a few launches posted on X a day or two earlier, and replies under the ones with buyers: "This launch drew 1,240 people. 37 could buy. https://lurka.ai/p/<id>". An optional daily digest on its own timeline lists the previous day's reads and tags the company behind each launch. It runs inside the reply bot's minute cron (`/api/bot/tick`), with the same X settings, and is off unless `LURKA_AUTOPOST_ENABLED=true`.

Posts and replies go through Cargo's X integration (`x.replyToPost` and `x.createPost` on the hosted workspace, 0.1 credit each), which acts in the bot account's browser session synced with Cargo's Chrome extension. X takes them as the account's own, so a reply may go under a launch that never mentioned the bot, which X's API refuses. Search still goes through X's API.

## What it does

1. **Search**, from `LURKA_AUTOPOST_DISCOVER_HOUR` (14 UTC), until a search starts a read. A search that finds no launch worth reading, or that X refuses, is tried again the next hour, four times a day at most; each empty try logs how many posts each rule dropped. X API v2 recent search (`GET /2/tweets/search/recent`, five pages of 100 at most) looks for launch phrases ("launching today", "launched today", "we just launched", "just launched", "we launched", "is now live", "live on Product Hunt", "launched on Product Hunt", "excited to launch", "proud to launch", "shipping today", and the way companies announce: "introducing", "now available", "today we're releasing", "now in beta", "rolling out", "available today", "now live", "we're launching", "just shipped", "officially launched") in English, never a repost or a reply, posted between 72 and 12 hours ago.
2. **Rank and filter.** Each post scores replies x2, reposts x1 and quotes x3, and needs a score of 15 and 2 replies. Skipped: the bot's own posts, authors younger than 90 days, handles or bios that say bot, giveaway wording, crypto wording or any cashtag, and more than 4 hashtags or mentions. Each author appears once, with their best post. Posts already read, or waiting for their read, are dropped here, before the check, so they never take the place of new launches.
3. **Check.** The 20 best ranked posts not read before go to a language model in one call (`gpt-5-mini` through Cargo's managed OpenAI, on the hosted workspace), each with its author's handle and bio and the handles it mentions: is this the author announcing a software or B2B product they built, available now? News about someone else's product, crypto, tokens and trading, consumer hardware, cars, food, events and media, posts asking others to share their launches, and giveaways are dropped. A post the answer leaves out counts as dropped. For each launch it also names the company's X handle: the author's own when the author is the company's account, else one the post mentions, else none. A handle that is neither the author's nor in the post's mentions is thrown away, never tagged. Each verdict is logged, in a dry run too. If the call fails, nothing is read until the next hour's try succeeds. It is one short call a day, a small fraction of a credit.
4. **Read** every launch the check keeps, up to `LURKA_AUTOPOST_DAILY_READS` (20) a day, through the public read pipeline, the same one the board and the reply bot use. A read costs about 11 to 25 hosted credits, so the default ceiling is about 500 credits a day. The cap is counted on its own (`claims:autopost:reads:<day>`), never against the visitor cap; the reads still join the public line and count against `PUBLIC_DAILY_READ_BUDGET`. Each post is read once (`claims:autopost:read:<postID>`). The company found for it is kept at `autopost:company:<postID>`.
5. **Reply**, from `LURKA_AUTOPOST_POST_HOUR` (16 UTC): each tick polls the picked reads, and replies under at most one launch with its finished read, at most one per UTC hour and `LURKA_AUTOPOST_DAILY_POSTS` (3) per day. A read with no buyers or fewer than 5 people who engaged, a failed read, or one still waiting after 30 hours is dropped. A reply the launch's reply settings refuse is logged and dropped.
6. **Digest**, optional (`LURKA_AUTOPOST_DIGEST=true`): one post a day at `LURKA_AUTOPOST_DIGEST_HOUR` (15 UTC) on the bot's timeline, listing the previous day's reads with at least one buyer, most buyers first, three at most, whatever their size, each as `@company: 12 of 400 could buy: <link>`. It tags the company the check found, or the launch's author when it found none. One read is enough: a digest of one launch takes a header that speaks of one ("One launch from yesterday, read:"), so it never reads as a list cut short. A launch already replied to may be listed too: the reply sits under the launch, the digest on our timeline. Lines drop from the bottom until it fits in one post. When it posts nothing, it logs why once that day: no launches read the day before, or none with buyers and fitting in one post.

## What it says on X

- A reply never @mentions anyone: one containing `@` is refused before it is sent. It sits under the launch, so it needs no tag.
- **The digest tags one account per launch it lists**, the company or else the author, never anyone else, at most three a day.
- Text is templated from the read's numbers and the handle only. No language model writes it; one only checks which posts are launches and which company each is for.
- Four wordings rotate so two replies in a row never read the same, and each day starts on a different one.
- It replies under three launches a day at most, one an hour.

X's automation rules still apply to the account, whatever posts for it: unsolicited automated replies and mentions can get it restricted, and the reply bot goes down with it. Keep the caps low, and turn autopost off (`LURKA_AUTOPOST_ENABLED` unset) or the digest off (`LURKA_AUTOPOST_DIGEST` unset) at the first warning.

## Safety

- **Dry run is the default.** With `LURKA_AUTOPOST_ENABLED=true` alone it searches once a day and logs which launches it would read, what it would reply and what the digest would say. It starts no read, spends no credit and posts nothing. `LURKA_AUTOPOST_DRY_RUN=false` makes it live.
- **Idempotent.** Each tick claims its minute; the day's search claims its day; a reply claims the hour's slot, the day's cap and its own `autopost:posted:live:<postID>` marker before it is sent, so a retry or an overlapping tick never replies to a launch twice. A post or reply that hangs is never sent again: the first try may have gone through.
- **A refused search** (an X plan without recent search answers 403, a rate limit answers 429) is logged and tried again the next hour, never every minute, and four times a day at most (`claims:autopost:discover-tries:<mode>:<day>`).

## Variables

| Variable | What it is | Default |
| --- | --- | --- |
| `LURKA_AUTOPOST_ENABLED` | `true` turns autopost on. | off |
| `LURKA_AUTOPOST_DRY_RUN` | `false` lets it read, reply and post; anything else logs only. | dry |
| `LURKA_AUTOPOST_DAILY_READS` | Launches read per UTC day. | 20 |
| `LURKA_AUTOPOST_DAILY_POSTS` | Replies under launches per UTC day. | 3 |
| `LURKA_AUTOPOST_DISCOVER_HOUR` | UTC hour from which the day's search runs. | 14 |
| `LURKA_AUTOPOST_POST_HOUR` | UTC hour from which replies go out. | 16 |
| `LURKA_AUTOPOST_DIGEST` | `true` adds the daily digest. | off |
| `LURKA_AUTOPOST_DIGEST_HOUR` | UTC hour of the digest. | 15 |

It also needs `CRON_SECRET`, `CARGO_API_TOKEN`, every `X_BOT_` variable from [reply-bot.md](reply-bot.md), and the bot account's session synced to the hosted workspace, which it finds by `X_BOT_HANDLE`. The X API plan must allow recent search. The other thresholds live in `AUTOPOST_CONFIG` (`src/lib/lurkaConfig.ts`).

## Keys

`autopost:pending` (picked launches waiting for their reads), `autopost:day:<day>` (the launches read that day, for the digest), `autopost:company:<postID>` (the company found for a launch), and `claims:autopost:*` buckets for the caps and the once-per-reply markers. See [storage.md](storage.md).
