# Autopost

Once a day the bot account reads a few launches posted on X a day or two earlier, and quote posts the ones with buyers on its own timeline: "1,240 people engaged with this launch. 37 could buy. https://lurka.ai/p/<id>". It runs inside the reply bot's minute cron (`/api/bot/tick`), with the same X credentials, and is off unless `LURKA_AUTOPOST_ENABLED=true`.

## What it does

1. **Search**, once per UTC day from `LURKA_AUTOPOST_DISCOVER_HOUR` (14 UTC). X API v2 recent search (`GET /2/tweets/search/recent`, five pages of 100 at most) looks for launch phrases ("launching today", "launched today", "we just launched", "just launched", "we launched", "is now live", "live on Product Hunt", "launched on Product Hunt", "excited to launch", "proud to launch", "shipping today") in English, never a repost or a reply, posted between 72 and 12 hours ago.
2. **Rank and filter.** Each post scores replies x2, reposts x1 and quotes x3, and needs a score of 15 and 2 replies. Skipped: the bot's own posts, authors under 500 followers or younger than 90 days, handles or bios that say bot, giveaway wording, crypto wording or any cashtag, more than 4 hashtags or mentions, and posts already read. Each author appears once, with their best post.
3. **Check.** The 20 best ranked posts go to a language model in one call (`gpt-5-mini` through Cargo's managed OpenAI, on the hosted workspace): is this the author announcing a software or B2B product they built, available now? News about someone else's product, crypto, tokens and trading, consumer hardware, cars, food, events and media, posts asking others to share their launches, and giveaways are dropped. A post the answer leaves out counts as dropped. Each verdict is logged, in a dry run too. If the call fails, nothing is read that day until the next hour's try succeeds. It is one short call a day, a small fraction of a credit.
4. **Read** the top `LURKA_AUTOPOST_DAILY_READS` (5) through the public read pipeline, the same one the board and the reply bot use. A read costs about 11 to 25 hosted credits, so the default ceiling is about 125 credits a day. The cap is counted on its own (`claims:autopost:reads:<day>`), never against the visitor cap; the reads still join the public line and count against `PUBLIC_DAILY_READ_BUDGET`. Each post is read once (`claims:autopost:read:<postID>`).
5. **Post**, from `LURKA_AUTOPOST_POST_HOUR` (16 UTC): each tick polls the picked reads, and quotes at most one finished read, at most one per UTC hour and `LURKA_AUTOPOST_DAILY_POSTS` (3) per day. A read with no buyers or fewer than 20 people who engaged, a failed read, one still waiting after 30 hours, or one the digest already listed is dropped.
6. **Digest**, optional (`LURKA_AUTOPOST_DIGEST=true`): one post a day at `LURKA_AUTOPOST_DIGEST_HOUR` (15 UTC) on the bot's timeline, listing the previous day's reads with buyers among at least 100 people who engaged, most buyers first, three at most, each as `@author: 12 of 400 could buy: <link>`. It quotes nothing and tags the author of each launch it lists. It needs at least two reads to list: one alone would read as a broken list, and is left to the quote posts. It leaves out launches already quoted, and marks the ones it lists (`autopost:posted:live:<postID>`) so they are never quoted after. Lines drop from the bottom until it fits in one post. When it posts nothing, it logs why once that day: no launches read the day before, or fewer than two big enough, not quoted yet, and fitting in one post.

## What it does and does not do on X

X's automation rules allow automated posts on our own timeline and automated quote posts for informational purposes. They forbid automated replies, automated mentions of people who did not ask, and duplicate posts. So:

- It never replies under a launch.
- A quote post never @mentions anyone: one containing `@` is refused before it is sent, and the quoted post shows whose launch it is.
- **The digest tags the authors it lists, by choice.** Each tag is an automated mention of someone who did not ask, which X's rules forbid. It tags only the author of each launch it lists, never anyone else, at most three a day. If X restricts the account, the reply bot goes down with it: turn the digest off (`LURKA_AUTOPOST_DIGEST` unset) at the first warning.
- A launch is listed in the digest or quoted, never both.
- Post text is templated from the read's numbers and the author's handle only. No language model writes it; one only checks which posts are launches.
- Four wordings rotate so two quote posts in a row never read the same, and each day starts on a different one.
- It never posts about trending topics, and quotes three launches a day at most.

## Safety

- **Dry run is the default.** With `LURKA_AUTOPOST_ENABLED=true` alone it searches once a day and logs which launches it would read and what it would post. It starts no read, spends no credit and posts nothing. `LURKA_AUTOPOST_DRY_RUN=false` makes it live.
- **Idempotent.** Each tick claims its minute; the day's search claims its day; a post claims the hour's slot, the day's cap and its own `autopost:posted:live:<postID>` marker before it is sent, so a retry or an overlapping tick never posts a launch twice.
- **A refused search** (an X plan without recent search answers 403, a rate limit answers 429) is logged and tried again the next hour, never every minute.

## Variables

| Variable | What it is | Default |
| --- | --- | --- |
| `LURKA_AUTOPOST_ENABLED` | `true` turns autopost on. | off |
| `LURKA_AUTOPOST_DRY_RUN` | `false` lets it read and post; anything else logs only. | dry |
| `LURKA_AUTOPOST_DAILY_READS` | Launches read per UTC day. | 5 |
| `LURKA_AUTOPOST_DAILY_POSTS` | Quote posts per UTC day. | 3 |
| `LURKA_AUTOPOST_DISCOVER_HOUR` | UTC hour from which the day's search runs. | 14 |
| `LURKA_AUTOPOST_POST_HOUR` | UTC hour from which quote posts go out. | 16 |
| `LURKA_AUTOPOST_DIGEST` | `true` adds the daily digest. | off |
| `LURKA_AUTOPOST_DIGEST_HOUR` | UTC hour of the digest. | 15 |

It also needs `CRON_SECRET` and every `X_BOT_` variable from [reply-bot.md](reply-bot.md). The X plan must allow recent search and posting. The other thresholds live in `AUTOPOST_CONFIG` (`src/lib/lurkaConfig.ts`).

## Keys

`autopost:pending` (picked launches waiting for their reads), `autopost:day:<day>` (the launches read that day, for the digest), and `claims:autopost:*` buckets for the caps and the once-per-post markers. See [storage.md](storage.md).
