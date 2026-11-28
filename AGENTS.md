<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Tiltly: agent guide

Tiltly is a Next.js app that shows sales reps which companies to contact today and why. Cargo does the data work underneath: CRM sync, signal feeds, scoring inputs and delivery. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) before you change anything. It holds the repository map, the code style, the UI rules, the testing rules and the public text rules, and all of them apply to you. This file adds what an agent needs on top.

## Before you write code

1. Read the files you are about to change and their neighbours. Match the patterns already there instead of adding a competing one.
2. Search for logic like the one you need (`src/lib`, `src/cargo/live`, `src/actions`). Reuse or extend it.
3. Decide where each new piece belongs: logic in the action or module, types in `src/types.ts` or a `*.types.ts` file, schemas in `src/lib/validators.ts`, shared code in `src/lib/common.ts`.
4. For Next.js APIs, read the guide in `node_modules/next/dist/docs/` first. This Next.js version differs from what you were trained on (see the block at the top of this file).

## Commands

```bash
npm install          # once
npm run demo         # the app on sample data, http://localhost:3000
npm run ci           # everything CI runs; must pass before every push
npm test -- <path>   # one test file while you iterate
npm run format       # apply Biome fixes
```

Use npm. When a check fails, re-run only that check while you fix it, then run `npm run ci` once before you push.

## Rules that are easy to break

- **Cargo's TypeScript style.** No `?.`, no `??`, no `!` negation, explicit comparisons everywhere (`=== true`, `!== undefined`, `.length > 0`), `type` over `interface`. `npm run lint:style` and Biome fail on them. Comment why, never what; most code needs none.
- **Names are spelled out.** `index`, `error`, `event`, `response`, never `i`, `err`, `e`, `res`, including in callbacks and tests.
- **No types next to logic.** A file that takes an action does not declare a type, enum or schema: types go in `src/types` or a `*.types.ts` file, schemas in `src/lib/validators.ts`.
- **One subject per module, one component per directory.** Import another component through its directory's `index.ts`. Server and lib code imports relatively (the Cargo project bundles some of it); app, product and client code uses `@/`.
- **Tests use `it`, not `test`.**
- **UI comes from `@cargo-ai/ui` only.** No raw colors, arbitrary Tailwind values, inline styles or hand-built controls. `npm run lint:ui` fails on them.
- **Copy never names Cargo as the engine.** Sign-in on Cargo's login page is the one place people meet Cargo.
- **One kind of user.** Everyone signed in can do everything; Cargo's own permissions are the only limit. Do not add roles or app-made tokens.
- **Public text.** No people's names, no real emails or company domains, no workspace or connector IDs, no attribution lines, in files, commits or pull requests. Use `.example` data.
- **Do not hand-edit the Next.js block** at the top of this file. `next dev` writes it.

## Cargo safety

- Never run `cargo-ai project deploy`, `destroy`, or anything that writes to a workspace or spends credits unless the person you work for asked for that exact action.
- Tests and CI never call a live workspace. Fake Cargo at the `@cargo-ai/api` boundary, with fixtures shaped like real responses. Do not invent response shapes: if you have not observed a shape, say so instead of guessing.
- Cargo reads lag writes, usually by 20 to 30 seconds and sometimes up to a minute. A new write the UI shows right away goes through the recent-writes overlay in `src/server/data/recentWrites`.
- `npm run cargo:check` validates `cargo/infra` offline. Run it for any change there, and list in the pull request what a deploy would add, change or remove.

## Pull requests

- Branch from `main` and open a draft pull request. `main` only changes through pull requests.
- One logical change per pull request, with tests for any behavior change.
- Title: a plain sentence about the outcome. Description: what changes for the user, how the code does it, how it was tested. No setup steps, to-do lists or notes about people.
- Mark it ready only when `npm run ci` passed locally and CI is green.

## Where things are

- Sign-in: `src/proxy.ts` mounts Sign in with Cargo from `@cargo-ai/auth` (`/auth/client.json`, `/auth/login`, `/auth/callback`, `/auth/logout`), refreshes the session cookie and sends signed-out visitors to `/sign-in`. `src/server/cargo` reads the person's Cargo token, the picked workspace (`/workspace`) and builds Cargo clients with them.
- Server actions: `src/server/actions`, one file per feature. Each validates with `parseActionInput` and talks to Cargo through `runCargoAction`. There is no JSON API.
- Data access: `src/server/data/session.ts` opens the live session (`TILTLY_DEMO=false`, signed in) or the demo session. Live queries, mappers and writes are in `src/server/data/live/`, grouped by subject.
- Screens: `src/product`, one directory per component; routes in `src/app` only render them.
- Cargo resources: `cargo/infra`, tested in `cargo/tests`.
- Skills: `.claude/skills/test-quality` for designing and reviewing tests.
