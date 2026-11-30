# Storage

Results, the public line, the caps and the counters live behind one interface, `ResultStore` (`src/server/store`), with three implementations. `getResultStore()` picks Cargo meta when `LURKA_STORE=cargo`, Redis when a URL and token pair is set, and files otherwise.

- **Development** keeps each key as a JSON file under `.cache/` (or `LURKA_CACHE_DIR`), with a copy in memory.
- **Production** needs Redis over the Upstash REST API. A production server without it fails every store call with an error naming the variables to set, rather than falling back to files: Vercel's filesystem is read-only and each instance has its own, so results would vanish and caps would count per instance. The end-to-end suite is the one exception: its production build runs on files with `LURKA_TEST_FIXTURES=true`.

- **Cargo meta** (`LURKA_STORE=cargo`) keeps every key in the hosted workspace's own meta (`/v1/workspaceManagement/meta`), on `CARGO_API_TOKEN`. It replaces Redis, so Lurka needs no store of its own. See [Cargo meta](#cargo-meta) below.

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

## Cargo meta

With `LURKA_STORE=cargo`, each store key is one meta key in the hosted workspace, its colons written as dots (`public:123` is `public.123`). Meta has no scripts, so each update Redis runs as a script is a loop here: read the key with its version, compute the change, and write it only over that version. When another instance wrote first, it reads again, up to 8 times, then throws.

- **Claims** are kept as the count and when the bucket goes, and the key expires then, so a later claim never extends a bucket.
- **Values over 60 KB**, such as `public-people` for a big post, are kept in parts of 45 KB each, named after the write. The key points at its parts only once they are all written, and the old parts go after, so a reader sees one whole value or the other.
- **Starting a read** writes three keys in an order that never starts a post twice and never keeps a slot: the running map first (winning that write is the start), then the day's budget (when it filled meanwhile, the post leaves the map again), then the line. An instance that dies between them leaves its post running until the stale line frees the slot.

`npm run store:migrate` copies every Redis key into Cargo meta once, claims with the time they have left. It only reads and counts unless given `--apply`, prints counts and never a value, and can run again safely.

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
