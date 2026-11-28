# Security policy

## What this repository ships

Tiltly is a Next.js app and a Cargo project. The app reads and writes a Cargo workspace with an access token held on the server, signs reps in with Google, and issues bearer tokens to agents. The Cargo project under `cargo/` declares the models, signals, plays and workflows deployed to that workspace.

- **In scope:** anything in this repository that lets someone read or change data they should not reach. That covers a bypass of sign-in or of the rep and admin access rules in `src/auth`, an agent token that outlives its expiry or grants more than its creator has, an API route or server action that skips its checks, a leak of the Cargo access token or other server secrets to the browser, injection through CSV import or any other input, a workflow under `cargo/infra` that sends data somewhere it was not configured to go, and supply-chain weaknesses in the CI workflows.
- **Out of scope:** vulnerabilities in the Cargo platform, its API or CLI, in Google sign-in itself, or in the data providers Cargo calls. Report those to the vendor directly.

## Reporting a vulnerability

Use GitHub's private vulnerability reporting: open the [Security tab](https://github.com/getcargohq/tiltly/security/advisories/new) of this repository and file a draft advisory. Only the maintainers see it until an advisory is published.

**Do not open a public issue or pull request for a security report.** A public report discloses the problem to every deployment at once.

A useful report includes the affected file or route, the commit you tested, what an attacker can read or change, and the smallest reproduction you have. Use fictional data in it.

## Supported versions

Only the latest commit on `main` is supported. Fixes land on `main`, so updating to it is always the remedy.

## Hardening already in place

- With Google sign-in configured, every page, server action and API route needs a signed-in rep or a valid bearer token, and API calls without one answer `401`.
- Allowed email domains and admin emails are checked at sign-in and on every request, so removing someone takes effect on their next request.
- Agent tokens are signed, expire after 90 days, carry their creator's access and cannot create more tokens.
- Every API route that takes input validates it against a schema before it runs.
- Only server code talks to Cargo. The access token never reaches the browser.
