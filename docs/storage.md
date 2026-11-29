# Storage

Results, the public line, the caps and the counters live behind one interface, `ResultStore` (`src/server/store`), with two implementations. `getResultStore()` picks Redis when a URL and token pair is set, and files otherwise.

- **Development** keeps each key as a JSON file under `.cache/` (or `LURKA_CACHE_DIR`), with a copy in memory.
- **Production** needs Redis over the Upstash REST API. A production server without it fails every store call with an error naming the variables to set, rather than falling back to files: Vercel's filesystem is read-only and each instance has its own, so results would vanish and caps would count per instance. The end-to-end suite is the one exception: its production build runs on files with `LURKA_TEST_FIXTURES=true`.

## Keys

| Key | What it holds | Size | Expires |
| --- | --- | --- | --- |
| `public:<postID>` | A public check: waiting in line, running with its progress, failed, or the finished counts and paraphrases (never a name). | About 1 KB | Never |
| `public-people:<postID>` | The sorted people behind a public answer, so signing in unlocks them without reading again. Server only. | About 0.75 KB a person, up to about 400 KB | Never |
| `workspace:<workspaceUuid>:<postID>` | A signed-in read while it runs: its post and progress, or why it failed. Once its rows are in the workspace model, a marker naming the read (its `judgedAt`) and whether work emails are still being looked up. Never a person, email or phone. The marker goes on the first page view after the read settles; deleting the post removes it. | Under 2 KB | Never; a failure is shown for 10 minutes, a marker counts for 2 |
| `public-index` | Finished public checks, newest first, the latest 400. | Under 10 KB | Never |
| `public-queue` | Posts waiting for a slot, in order. | Small | Never |
| `public-running` | Posts being read, with when each started, so a dead one frees its slot. | Small | Never |
| `claims:public:<YYYY-MM-DD>` | Public checks started that UTC day, for the budget and the weekly count. | A number | 8 days |
| `claims:visitor:<hash>` | New posts one visitor started that day. The hash changes daily and names nobody. | A number | 8 days |
| `claims:public-retry:<postID>` | The one restart a dead check gets. | A number | 8 days |
| `claims:loop:<event>:<YYYY-MM-DD>` | Share-loop counts for `/stats`: checks, share clicks, unlock clicks, workspaces picked, unlocks. | A number | 8 days |
| `bot:*`, `claims:bot:*` | The reply bot's state and caps: see [reply-bot.md](reply-bot.md). | Small | Varies |
| `autopost:*`, `claims:autopost:*` | Autopost's picked launches, the day's reads for the digest, its caps and its once-per-post markers: see [autopost.md](autopost.md). | Small | Claims 8 days; lists never |

## Signed-in data

A signed-in read lives in the user's own workspace, as rows of the `lurka_engagers` model plus its entry in the app's posts list. Pages build every finished read, the post page and the People board alike, from those rows: the board asks for the latest read of every post in one query. The result store holds only what is described above.

Cargo's reads lag its writes by 20 to 60 seconds, so `src/server/data/recentWrites` bridges the gap:

- The instance that saves a read, or finds an email, keeps the rows and values in memory for two minutes and overlays them on what a query returns.
- A contact the user looks up also rides in a signed, two-minute cookie in their own browser, so the refresh that follows shows it on any instance.
- Another instance that sees the store's marker but no rows yet shows the read at its last step, and keeps polling, instead of offering to read it again.
- Email lookups in the background wait until a query returns the read's rows before updating them, since an update finds its rows by query.

Values an older version kept in `workspace:*` (a whole analysis) are ignored, and removed when the read is next opened from its rows.

## Guarantees

`claim`, `prepend`, `enqueue`, `startNext` and `release` run as Lua scripts (`EVAL`), which Redis runs one at a time: two requests on different instances never both take the last slot of a cap or start the same post twice. Reading the landing's answers is one `MGET` per 50 keys, cached per instance until the index changes.

A Redis call that fails or takes more than 4 seconds throws and is logged, rather than answering as if the key were empty: a page shows an error instead of a wrong answer, and an unreachable store never passes for a post nobody read.

All of it was checked against a real Upstash database on 2026-11-28. Check the plan's request size limit against the largest signed-in read, and its command quota against traffic: each running check polls a few keys every 1.5 seconds while someone watches it.
