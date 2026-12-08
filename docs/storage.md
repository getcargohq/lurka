# Storage

Results, the public line, the caps and the counters live behind one interface, `ResultStore` (`src/server/store`), kept in the hosted workspace's Cargo meta (`/v1/workspaceManagement/meta`) on `CARGO_API_TOKEN`. Lurka needs no database of its own, in production or locally.

- **Without `CARGO_API_TOKEN`**, every store call fails with an error saying so, rather than falling back to files: Vercel's filesystem is read-only and each instance has its own, so results would vanish and caps would count per instance.
- **The tests** keep each key as a JSON file under `.cache/` (or `LURKA_CACHE_DIR`): the unit tests, and the end-to-end suite with `LURKA_TEST_FIXTURES=true`, which never calls Cargo. See [Cargo meta](#cargo-meta) for how keys are kept.

## Keys

| Key | What it holds | Size | Expires |
| --- | --- | --- | --- |
| `public:<postID>` | A public check: waiting in line, running with its progress, failed, or the finished counts and paraphrases (never a name). | About 1 KB | Never |
| `public-people:<postID>` | The sorted people behind a public answer, so signing in unlocks them without reading again. Server only. | About 0.75 KB a person, up to about 400 KB | Never |
| `workspace:<workspaceUuid>:<postID>` | A signed-in read while it runs: its post and progress, or why it failed. Once its rows are in the workspace model, a marker naming the read (its `judgedAt`) and whether work emails are still being looked up. Never a person, email or phone. The marker goes on the first page view after the read settles; deleting the post removes it. | Under 2 KB | Never; a failure is shown for 10 minutes, a marker counts for 2 |
| `public-previous:<postID>` | While a day-old answer is read again (the Refresh link on its page), the answer it replaces. The leaderboard keeps showing it, and a failed refresh puts it back. | About 1 KB | Removed when the refresh ends |
| `public-index` | Finished public checks, newest first, the latest 400. | Under 10 KB | Never |
| `public-queue` | Posts waiting for a slot, in order. | Small | Never |
| `public-running` | Posts being read, with when each started, so a dead one frees its slot. | Small | Never |
| `claims:public:<YYYY-MM-DD>` | Public checks started that UTC day, for the budget and the weekly count. | A number | 8 days |
| `claims:visitor:<hash>` | New posts one visitor started that day. The hash changes daily and names nobody. | A number | 8 days |
| `claims:public-retry:<postID>` | The one restart a dead check gets. | A number | 8 days |
| `claims:loop:<event>:<YYYY-MM-DD>` | Share-loop counts for `/stats`: checks, share clicks, unlock clicks, workspaces picked, unlocks. | A number | 8 days |
| `bot:*`, `claims:bot:*` | The reply bot's state and caps: see [reply-bot.md](reply-bot.md). | Small | Varies |
| `autopost:*`, `claims:autopost:*` | Autopost's picked launches, the day's reads and each launch's company for the digest, its caps and its once-per-reply markers: see [autopost.md](autopost.md). | Small | Claims 8 days; lists and companies never |
| `seed:handle:<handle>`, `claims:seed:*` | Seed reads: the once-per-handle marker with what was done, and the day's caps and tries: see [seed-reads.md](seed-reads.md). | Small | Claims 8 days; markers never |

## Cargo meta

Each store key is one meta key in the hosted workspace, its colons written as dots (`public:123` is `public.123`). A key with a dot or another character meta refuses, or longer than 128 characters, is refused rather than merged with another.

- **Claims** are kept as the count and when the bucket goes, and the key expires then, so a later claim never extends a bucket.
- **Values** are kept whole, up to 1 MB of JSON. A bigger one is refused with an error naming its size; `public-people` for 500 people is about 400 KB.
- **Starting a read** writes three keys in an order that never starts a post twice and never keeps a slot: the running map first (winning that write is the start), then the day's budget (when it filled meanwhile, the post leaves the map again), then the line. An instance that dies between them leaves its post running until the stale line frees the slot.

`npm run store:migrate` copies every key of the Upstash Redis Lurka used before into Cargo meta once, claims with the time they have left. It reads Upstash over its REST API with `KV_REST_API_URL` and `KV_REST_API_TOKEN`, only reads and counts unless given `--apply`, prints counts and never a value, and can run again safely.

## Signed-in data

A signed-in read lives in the user's own workspace, as rows of the `lurka_engagers` model plus its entry in the app's posts list. Pages build every finished read, the post page and the People board alike, from those rows: the board asks for the latest read of every post in one query. The result store holds only what is described above.

Cargo's reads lag its writes by 20 to 60 seconds, so `src/server/data/recentWrites` bridges the gap:

- The instance that saves a read, or finds an email, keeps the rows and values in memory for two minutes and overlays them on what a query returns.
- A contact the user looks up also rides in a signed, two-minute cookie in their own browser, so the refresh that follows shows it on any instance.
- Another instance that sees the store's marker but no rows yet shows the read at its last step, and keeps polling, instead of offering to read it again.
- Email lookups in the background wait until a query returns the read's rows before updating them, since an update finds its rows by query.

Values an older version kept in `workspace:*` (a whole analysis) are ignored, and removed when the read is next opened from its rows.

## Guarantees

Meta has no scripts, so `claim`, `prepend`, `enqueue`, `startNext` and `release` are loops: read the key with its version, compute the change, and write it only over that version. When another instance wrote first, it waits a random time that doubles on each try (up to 2 seconds) and reads again, up to 25 times, then throws. A burst on one key slows down instead of failing. Two requests on different instances never both take the last slot of a cap or start the same post twice. Reading the landing's answers is one bulk read per 100 keys, cached per instance until the index changes.

A meta call that fails, or gets no answer within 8 seconds, throws and is logged, rather than answering as if the key were empty: a page shows an error instead of a wrong answer, and an unreachable store never passes for a post nobody read. The one exception is the landing, which shows its example post and an empty board when the index cannot be read, so a slow Cargo never takes the home page down. The limit exists because the API client itself waits six minutes, longer than Vercel lets a page run.
