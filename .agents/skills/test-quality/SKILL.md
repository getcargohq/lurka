---
name: test-quality
description: Design and review meaningful tests for Realreach bug fixes, behavior changes, and pull requests that add, change, or remove tests. Use to choose test boundaries, prove regressions, and assess mocks and assertions. Editorial-only changes (copy, styling, docs) do not require new tests.
---

# Realreach test quality

Keep tests that protect supported Realreach behavior. A test earns its place by catching a realistic regression in something a salesperson or a deploy depends on, not by raising a coverage number.

Follow the repo's code style (the code-hygiene rules: full names, named exports, types in `types.ts`, no comments). This skill adds criteria for deciding what a test should prove.

## Where behavior lives

- **Pure logic** in `src/`: Cargo row → app type mappers, query and paging builders (`_start`, `_end`, `pageNumber`), score bands, Today list ordering, settings merges. Test with `npm test` (vitest).
- **The `CargoClient` interface** (`src/cargo/client.types.ts`): the contract every page reads through. Test the live client against it.
- **The demo client** (`demo/`): sample data for trying the UI. It is not tested.
- **API routes** (`src/app/api/**`): validation and the `{ data, message }` envelope.
- **Cargo infra** (`cargo/infra`): the resource graph. `npm run cargo:check` validates it offline; it is the infra gate, not `npm test`.
- **UI**: reviewed by clicking through, not by unit tests. Playwright walkthroughs stay as scripts run by hand.

Every PR that changes behavior ships with tests that protect it. Run `npm run ci` locally before every push; it runs the same steps as CI (lint, type-check, `npm test`, `cargo:check`, build). CI (`.github/workflows/ci.yml`) runs them again on every PR, so nothing reaches main unchecked; a PR is not ready for review until it is green.

## Choose the behavior and boundary

Identify the supported behavior and a realistic regression the test should catch. Read the owning implementation and nearby tests before adding coverage. Extend an existing case when it already exercises the behavior; add a case when the failure mode or boundary differs.

Use the smallest existing interface that exercises the mechanism: a pure mapper or query builder, a `CargoClient` method and its returned data, an API route's response. A module export is enough for a focused test; do not add public exports, test-only methods, or a new abstraction solely to reach private state.

## Mocks and the Cargo boundary

- Mock at the Cargo API boundary (`@cargo-ai/api` calls), never inside Realreach' own logic. A test that mocks the function it is testing proves nothing.
- Build fixtures from real Cargo row shapes (for example a `cargo_signals` row with `contact`, `company` and `data` objects, or an `object.tiltly_organizations` row), not invented shapes that happen to make the mapper pass.
- Tests never call a live Cargo workspace, deploy, or spend credits. Anything that would needs explicit approval first.

## Prove the regression and fix

Work through one behavior at a time. For a bug, run the focused test against the unfixed code and confirm the assertion fails for the reported reason. A missing import, broken fixture, or unrelated timeout is not regression evidence. Apply the smallest fix, then rerun the test and the relevant checks (`npm test`, `npm run type-check`, `npm run lint`, and `npm run cargo:check` when `cargo/` changed). If the fix already exists, verify against the base branch or an isolated copy with the fix removed, preserving unrelated work.

Keep lasting coverage next to the code it protects, as `*.test.ts` beside the module; fold useful temporary reproductions into it.

## Review before the PR

Assess added, changed, and removed tests against the production diff:

- Which supported behavior does each case protect, and would reverting the fix or removing the guard make it fail?
- Does the assertion observe the real mechanism with an independently specified expectation, not a value copied from the implementation's output?
- Would an internal refactor that keeps the contract require rewriting the assertion?
- Do changed expectations or deletions remove protection for behavior that is still supported?

Preserve deliberate contracts: the `CargoClient` method shapes, the `{ data, message }` envelope, paging math, SQL table names (`object.<model>`, `cargo_signals.<model>`), and anything that controls credit spend (daily lead caps, dedupe). Flag concrete missing coverage or weak assertions within the change; do not turn a focused PR into a cleanup of the whole suite.

In the PR body, name the protected behavior, the exact checks you ran and their results (CI plus anything run only locally), and the failing-before / passing-after evidence for a bug. Report any verification limit (for example "not run against a live workspace") instead of implying a passing suite proves an untested path.

Draws on [Matt Pocock's TDD skill](https://github.com/mattpocock/skills/blob/main/skills/engineering/tdd/SKILL.md).
