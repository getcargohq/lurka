# Seed reads

Seed reads fill Lurka with answer pages for well-known accounts before anyone asks: once a day the app reads the launch post of a few accounts you list and keeps the public answer, so `/p/<id>` exists, sits in the sitemap and can rank for the account's name. It runs inside the bot's minute cron (`/api/bot/tick`), is off unless `LURKA_SEED_ENABLED=true`, and **never posts anything on X**.

## What it does

1. **Handles.** `LURKA_SEED_HANDLES` lists X handles, separated by commas or whitespace, with or without the `@`. The list lives only in the environment, never in the repository.
2. **Once a day**, from `LURKA_SEED_HOUR` (2 UTC), it works through the handles not seeded yet, in order, five per minute.
3. **Timeline.** For each handle, one `x.getUserPosts` read (100 posts), the same X action the pipeline uses. It keeps the account's own original posts: no reposts, no replies (a post opening with `@`), posted between 12 hours and 180 days ago.
4. **Check.** The 20 most engaged of them go to the launch check autopost uses (one small `openAi.instruct` call), and the most engaged post it keeps is picked. Engagement weighs replies, reposts and quotes as autopost ranks launches, likes breaking a tie.
5. **Read.** The picked post starts a public read through the same path autopost uses: it joins the public line and counts against `PUBLIC_DAILY_READ_BUDGET`. Once it finishes, it is an answered public post like any other, so it shows in the sitemap and on the leaderboard. An answer nobody engaged with stays out of the sitemap and carries `noindex`, like every public answer.

Each handle gets one log line: `Seed reads picked <postID> for @handle (engagement 93, 2 days old)`, or `Seed reads skipped @handle: <reason> (<detail>)`.

## Limits and markers

- **Daily cap.** At most `LURKA_SEED_DAILY_READS` (20) reads start per UTC day (`claims:seed:reads:<day>`). The day ends at the cap, or once every handle was tried.
- **Public budget.** No seed read starts while the public line has nothing left of today's budget after the posts already waiting, so visitors' posts are never pushed into the next day. Seeding carries on the next minute the budget allows.
- **Once per handle.** A handle that was read, or skipped for good, gets `seed:handle:<handle>` and is never seeded again. This is a value, not a claim, so it does not expire.
- **Once per post.** A post read before, by autopost (`claims:autopost:read:<postID>`), by a seed read, or by anyone on its public page, is never read again.

| Skip | Final | Meaning |
| --- | --- | --- |
| no launch | yes | No own original post of the right age, or the launch check kept none. |
| account not found | yes | X returned no posts for the handle, or said it has no such account. |
| already read | yes | The most engaged launch was read before. |
| X refused | no | X refused the timeline read (a rate limit). Tried again the next day. |
| launch check failed | no | The launch check gave no usable answer. Tried again the next day. |
| read refused | no | The public read could not start. Tried again the next day. |

## Cost

Each read is about 11 to 25 hosted credits, so the default cap spends at most about 500 a day. Each handle also costs one X timeline read and one small launch-check call, whether it is read or not.

## Variables

| Variable | What it is | Default |
| --- | --- | --- |
| `LURKA_SEED_ENABLED` | `true` turns seed reads on. | off |
| `LURKA_SEED_HANDLES` | The X handles to seed, comma or whitespace separated. Required when on. | |
| `LURKA_SEED_DAILY_READS` | Seed reads started per UTC day. | 20 |
| `LURKA_SEED_HOUR` | UTC hour from which the day's seeding runs. | 2 |

It also needs `CRON_SECRET` for the cron and `CARGO_API_TOKEN` for the hosted workspace. The other thresholds live in `SEED_CONFIG` (`src/lib/lurkaConfig.ts`).
