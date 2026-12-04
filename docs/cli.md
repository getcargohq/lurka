# The `lurka` command

`lurka check <post>` sees who could buy among the people who engaged with a post on X or
LinkedIn, from a terminal or a coding agent. It runs the same pipeline as the app (`src/server/pipeline`, with
the same thresholds from `src/lib/lurkaConfig.ts`), in the user's own Cargo workspace and on
its credits.

## How an agent uses it

The user pastes one line into Claude Code, Cursor or Codex:

> Follow lurka.ai/skill.md to see who could buy from my last post on X.

The agent reads [`public/skill.md`](../public/skill.md) (served at `lurka.ai/skill.md`, and kept
identical in `skill/SKILL.md`), then:

1. runs `npx -y lurka check <post>` and shows the user the cost line;
2. after the user's yes, runs it again with `--yes`, allowing up to 10 minutes for a big post;
3. shows the table, and offers the three "Next, try" prompts.

## Account

The command finds the Cargo account the way `cargo-ai` does, through `resolveAuth` and
`loadCredentials` from `@cargo-ai/cdk/cli`:

1. `CARGO_API_TOKEN` from the environment or the nearest project `.env`, with
   `CARGO_WORKSPACE_UUID` when the token reaches more than one workspace and `CARGO_BASE_URL`
   for another API.
2. Otherwise the session `cargo-ai login` saved in `~/.config/cargo-ai/credentials.json` (or
   `CARGO_CONFIG_DIR`), renewed before it expires.

Without either, it says how to sign in and exits 1. The workspace needs an X connector, as the
app's does.

## What it prints

Without `--yes`, the post and one line, and nothing is spent on sorting:

```
Post by @launcher: We shipped the thing.
74 people engaged. Sorting them costs about 1.6 to 3.7 credits. Run with --yes to go on.
```

Reading who engaged costs next to nothing (0.02 credits per 100 people). The estimate is
`PEOPLE_CONFIG.creditsPerSortedPerson` times the people it would sort, at most
`PEOPLE_CONFIG.workspaceSortCap` (2,000), people who wrote something first.

With `--yes`, progress on stderr and the answer on stdout as markdown: the counts, a table of
buyers warmest first (who, role, company, what they said or how they engaged, warmth), the rest
of the crowd by group, notes about saving and the public link, then three "Next, try" prompts.
When there are more buyers than `--top` (20), every buyer is written to `lurka-<post id>.csv`
in the current folder, in the same columns as the app's CSV download.

`--json` prints the counts and every buyer as JSON; `--csv` prints the CSV on stdout instead.

Exit codes: 0 done, 1 failed (no account, a post X will not return, a Cargo error), 2 bad
arguments.

## Options

| Option | What it does |
| --- | --- |
| `--yes`, `-y` | Sorts everyone and prints the answer. Without it, only the cost line. |
| `--sells-to "<text>"` | Who the user sells to. Otherwise inferred from the author's profile, as the app does. |
| `--no-save` | Does not write the people to the workspace. Saving is on by default. |
| `--emails[=<n>]` | Looks up work emails for the n warmest buyers (5 by default) with `email_waterfall`, about 1 to 4 credits each. |
| `--no-promoter-check` | Skips the paid promoter check on likely buyers. |
| `--top <n>` | Buyers in the table. |
| `--max-people <n>` | Sorts at most n people, up to 2,000. |
| `--time-limit <minutes>` | Stops starting new people after this long. By default there is none: the app's 8-minute budget exists because of Vercel's request limit, which a terminal does not have. |
| `--fresh` | Reads the post again instead of reusing the answer kept today. |
| `--json`, `--csv` | Other output formats. |

## Saving

`--save` (the default) appends the read's people to the workspace's `lurka_engagers` model with
the app's own `writeEngagers`, so they are in the workspace's data as soon as the command ends.
Every row also carries the post (text, author, counts), the read's "sells to" and engaged count,
and `source = cli`. The app lists the posts it finds in the model beside its own, so a saved
post shows in the app's Posts list, usually within a minute (Cargo reads lag writes), and opens
on its post page as a finished read, without reading or spending again.

What it cannot do: the app's own list of posts and its "what you sell" setting live in the meta
of Lurka's OAuth app, and Cargo only lets that app read or write it. A `cargo-ai login` session
or an API token is refused ("Only an OAuth app keeps meta"), checked on 2026-11-28. So the
command does not read the saved "what you sell", and it cannot deploy the model either, since a
deploy records its state in that same meta. When the model is missing, it saves nothing and asks
the user to sign in at lurka.ai/app once, which deploys it. A workspace whose model predates the
post columns gets them the next time someone opens the app, which updates the model in the
background; posts saved before that are not listed.

## Emails without sorting twice

Every `--yes` run keeps its answer on this machine (`$TMPDIR/lurka`, or `LURKA_KEPT_FOLDER`) for
a day. `--emails` reuses it when it was sorted for the same buyers, so "find work emails for the
5 warmest" after a check costs only the lookups. `--fresh` reads the post again.

## The public link

When lurka.ai already answered the post in public, the answer ends with its link
(`https://lurka.ai/p/<id>`). The command asks `GET /p/<id>/answer.json`, a small route that reads
the public answer without starting a read or moving the line, and prints the link only on a
clear `{"isAnswered": true}`; no route, no network or a slow answer (4 seconds) prints nothing.
`LURKA_URL` points it at another deployment.

## Packaging

`npm run cli:build` bundles `src/cli/main.ts` with esbuild into one file,
`packages/cli/dist/lurka.js`, for Node 20 or later: the pipeline, `@cargo-ai/api` and the account
lookup are inside, so the package has no dependencies. `server-only` is replaced with its empty
module, the one Next.js uses on the server.

| Package | Folder | What it is |
| --- | --- | --- |
| `@cargo-ai/lurka` | `packages/cli` | The command, `bin: lurka` |
| `lurka-ai` | `packages/lurka` | The short name: depends on `@cargo-ai/lurka` at the same version and runs it, as `cargo-ai` does for `@cargo-ai/cli` |

The version lives in `packages/cli/package.json`, `packages/lurka/package.json` (its own and its
dependency) and `src/cli/version.ts`; the build refuses to run when the first and last differ.

To publish, from a clean checkout of `main`:

```bash
npm ci
npm run cli:build
npm publish ./packages/cli --access public
npm publish ./packages/lurka
```

## Tests

`src/cli/*.test.ts` cover the arguments, the cost line, the markdown and JSON answers, the share
link check, the save, and the whole command over the test fixtures (the posts in
`src/server/data/fixtures`) with no network. Run the built bundle the same way:

```bash
LURKA_TEST_FIXTURES=true node packages/cli/dist/lurka.js check 2123850834622742627 --yes
```
