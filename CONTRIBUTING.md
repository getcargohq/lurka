# Contributing

Thanks for improving Lurka. It is a Next.js app that finds who could buy among the people who engaged with a post on X or LinkedIn, with Cargo doing the data work underneath.

## What lives where

The layout follows Cargo's Olna app.

| Path | What it holds |
| --- | --- |
| `src/app` | Routes and layouts (Next.js App Router). Route files only render a screen from `src/product`. |
| `src/product` | Screens and shared components, one directory per component. Each directory has an `index.ts` that exports what other directories use; import a component through it (`@/product/SectionCard`), never a file inside another component's directory. An index never mixes server-only screens with client components that other client components import. |
| `src/client` | Browser-side code shared by screens: hooks (`hooks/`, one per file), React contexts, the store, and `requests.ts`, which calls server actions and unwraps their result. |
| `src/server` | Server-only code. `cargo/` signs the person in with Cargo and builds Cargo clients. `actions/` holds the server actions. `pipeline/` reads and judges a post through Cargo actions: `fetchEngagement` for X, `fetchLinkedInEngagement` for LinkedIn, both into the same shapes. `data/` is the data layer: public results, the signed-in workspace, demo fixtures. `store/` keeps results between requests. `bot/` is the reply bot and `autopost/` the daily launch posts, each with its own rules and wording; `x/` is the bot account on X that both use. |
| `src/lib` | Pure helpers with no I/O, one subject per file (`engagement.ts`, `jev.ts`, `buyerRule.ts`, …). A feature's own logic lives in its folder under `src/server`, not here. |
| `src/types` | Shared types, one file per subject, re-exported from `src/types/index.ts`. |
| `cargo/` | The Cargo project: the `lurka_engagers` model under `cargo/infra`, tested in `cargo/tests`. |
| `e2e/` | Playwright navigation tests, run against a demo build. |
| `scripts/` | The repo's own checks: `ui-kit`, `public-text` and `code-style`. |

Code under `src/server` and `src/lib` imports with relative paths, because the Cargo project bundles some of it. `src/app`, `src/product` and `src/client` import with `@/`.

## Getting started

You need Node 22 or later and npm.

```bash
git clone https://github.com/getcargohq/lurka
cd lurka
npm install
npm run dev
```

The app runs at http://localhost:3000. With `LURKA_TEST_FIXTURES=true` it plays back sample posts and sends nothing anywhere, which is enough for UI work and most logic changes. To run against a Cargo workspace, see [Run with your Cargo workspace](README.md#run-with-your-cargo-workspace) in the README.

## Making a change

1. Branch from `main`. Never push to `main` directly: every change lands through a pull request.
2. Keep one logical change per pull request. Split backend work into small pull requests that each stand on their own, and avoid stacking one on another where you can.
3. Open the pull request as a draft while you work, and mark it ready once `npm run ci` passes locally and CI is green.
4. Pull requests are squash-merged, so the title becomes the commit on `main`.

### Before you open a pull request

Run everything CI runs:

```bash
npm run ci
```

| Command | What it checks |
| --- | --- |
| `npm run lint` | Biome (format and lint), then `lint:ui`, `lint:style` and `lint:text` |
| `npm run lint:style` | Cargo's TypeScript rules that Biome cannot check |
| `npm run lint:ui` | Every class, color and control comes from the Cargo UI kit |
| `npm run lint:text` | Tracked files carry no attribution lines or personal details |
| `npm run type-check` | Next.js route types, then `tsc --noEmit` |
| `npm test` | Unit and integration tests (vitest) |
| `npm run cargo:check` | The Cargo resource graph, offline, with no workspace access |
| `npm run build` | The production build |
| `npm run test:e2e` | Each main page shows its frame and loading placeholders the moment it opens |

The navigation tests need Chromium once per machine: `npx playwright install chromium`. `npm run format` fixes most Biome findings for you.

When a check fails, fix it and re-run only that check while you work. Run `npm run ci` once more before you push.

## Code style

The rules are Cargo's. Biome enforces formatting (single quotes, semicolons, no trailing commas, two spaces, 100 columns), `type` over `interface`, `import type`, and no non-null assertions. `npm run lint:style` (`scripts/code-style`) enforces the rest of what a linter can see:

- No `?.` and no `??`. Write the check: `organization.city !== undefined ? organization.city : unknownValue`.
- Compare explicitly, never rely on truthiness, booleans included: `value !== undefined`, `value === null`, `isSaved === true`, `items.length > 0`. No `!` negation: `isSaved === false`.
- A ternary picks a value, not a path. When each side calls something different, awaits, or more than two conditions chain, write a small function of `if`s that return early.
- No conditional spreads: write the field with a ternary (`email: email !== undefined ? email.value : person.email`), or push with an `if`.
- Types, interfaces and enums live in `src/types` or a `*.types.ts` file; a component file declares only its `Props`. Zod schemas (`z.object`, `z.union`, `z.enum`, `z.record`) live in `src/lib/validators.ts`, named `zod<Thing>`; test doubles (`fake*.ts`) keep their own.
- A function that returns a value is `getXxx` or `parseXxx`, never `readXxx` or `xxxOf`.
- A module-level constant is `SCREAMING_SNAKE_CASE` (`PAGE_SIZE`, `BOT_CONFIG`), except zod schemas (`zod<Thing>`) and the exports Next.js reads by name (`metadata`, `size`, …).
- A type for what an operation returns is `<Thing>Result` (`DeployResult`, `LaunchSearchResult`), never `<Thing>Outcome`; its `outcome` field says which case it is.
- A function destructures what it uses from `dependencies` (`const { store, now } = dependencies`), never `dependencies.store`.

The rest is on you and on review:

**Naming**

- Spell every name out: `index`, `error`, `event`, `context`, `button`, never `i`, `err`, `evt`, `ctx`, `btn`. Keep an identifier as is only when a library or Cargo already names it.
- A name says exactly what a value holds or what a function does, in plain words: `fetchContact`, `pendingImports`.
- Acronyms keep their case: `contactID`, `apiURL`.
- Booleans start with `is`, `has`, `should` or `can`.
- Factories are `build<Thing>` or `create<Thing>`; expected failures are values with an `outcome` (`{ outcome: 'parsed' }` / `{ outcome: 'notParsed' }`), not exceptions.

**Structure**

- One subject per module. If a file declares something it never uses, or a test reaches past its front door, split it.
- Types sit in `src/types` or a `*.types.ts` file, not beside the logic that uses them.
- Validation schemas go in `src/lib/validators.ts`.
- A module's exported functions come first, its private helpers below them.
- One component per file. Keep files under about 200 lines and functions short, split by responsibility.
- Search before you write; reuse what exists. No one-line helpers that only rephrase a field access.
- Named exports only, except where Next.js requires a default export.
- Comment why, never what. Most code needs no comment.

**Logic**

- Return early. Keep nesting shallow.
- No `any`. Use `unknown` and narrow it.
- Never swallow an error. Normalize it with `normalizeError` from `src/lib/errors.ts`.
- Server actions validate their input with `parseActionInput` and turn errors into a message with `describeActionError`.

## UI

- Use only the Cargo UI kit, `@cargo-ai/ui`. `npm run lint:ui` fails on colors, arbitrary values, raw controls and inline styles the kit does not define.
- Color goes to the single most important thing on a view. Everything else is neutral.
- Loading placeholders take the shape of the content they stand in for. Each main page shows its frame and placeholders before any data arrives, and the navigation tests hold that.
- Motion is subtle and confirms an action. It never decorates.
- Copy never names Cargo as the engine. Sign-in is the one place the person meets Cargo, on its login page.

The design context lives in [`.impeccable.md`](.impeccable.md).

## Tests

Every pull request that changes behavior ships with tests that protect it. Copy, styling and docs changes do not need new tests.

- Put tests beside the code they protect, as `*.test.ts`, using `describe` and `it`.
- Test real behavior through the smallest existing interface: a mapper, a query builder, a `CargoClient` method, a server action's result.
- Mock only at the Cargo API boundary, never inside Lurka' own logic.
- Build fixtures from real Cargo response shapes. Before you write a fake of Cargo's behavior, observe the live behavior it stands in for.
- For a bug, first write a test that fails for the reported reason, then fix it.
- The demo client is sample data and is not tested. UI is checked by clicking through it, plus the navigation tests in `e2e/`.

The full guide is the test-quality skill in [`.claude/skills/test-quality/SKILL.md`](.claude/skills/test-quality/SKILL.md).

## Working with Cargo

- People sign in with Cargo and every signed-in Cargo call acts as them, with their own token, in the workspace they picked. The one shared credential is `CARGO_API_TOKEN`, used only for public result pages.
- `src/server/data` and `src/server/pipeline` are the only code that reads or writes Cargo data.
- `LURKA_DEMO=false` switches to live data, behind sign-in. Anything else runs on demo data with no sign-in.
- A signed-in read lives in the workspace model only; the result store keeps a running read's progress and never a person. Cargo reads lag writes by up to a minute, so what the app just wrote is overlaid from `src/server/data/recentWrites` until queries return it.
- Tests and CI never call a live workspace, deploy or spend credits.
- Never deploy to a workspace that serves real customers. Use a sandbox workspace for development.
- Never commit secrets. Credentials come from environment variables, and `.env.local` is ignored.
- Changes under `cargo/infra` must pass `npm run cargo:check`. Say in the pull request what a deploy would add, change or remove.

## Public text

This repository is public. Everything in it, including commits and pull request text, is written for strangers.

- Never name people, or real customer companies, in code, tests, fixtures, docs, commits or pull requests.
- Use fictional data on the reserved `.example` domain (`acme.example`, `ada@acme.example`). Never use real emails, workspace IDs, connector IDs or tokens.
- A pull request describes what changed and how the code behaves. It holds no setup steps, to-do lists or notes about who will do what.
- `npm run lint:text` checks tracked files, and CI checks pull request titles, descriptions and commit messages too.

## Commits and pull requests

- Write titles as a plain sentence about the outcome: "Keep saved filters when the page reloads", not "fix: filters" or "update OrganizationsPage.tsx".
- In the description, say what changes for the person using the app first, then how the code does it, then how you tested it.
- Add screenshots for visible UI changes.

## Docs

The README covers running, configuring and deploying the app. Update it in the same pull request when a change alters how the app is set up.

## Reporting a problem

Open a GitHub issue with what you did, what you expected and what happened instead. Include the error message verbatim.

For a security problem, do not open a public issue. Report it privately from the repository's Security tab.

## License

By contributing, you agree that your contributions are licensed under the repository's [MIT License](LICENSE).
