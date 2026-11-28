# Security policy

## What this repository ships

Realreach is a Next.js app and a Cargo project. Signed in, it reads and writes the person's own Cargo workspace with their token. Public result pages are read in one hosted workspace with a server-side token (`CARGO_API_TOKEN`).

- **In scope:** anything here that lets someone read or change data they should not reach: a bypass of Sign in with Cargo, a public page or response that leaks a judged person's name or email, a leak of `CARGO_API_TOKEN` or the session secret to the browser, a way past the public daily cap, an open redirect through `returnTo`, injection through a pasted link or the exported CSV, and supply-chain weaknesses in the CI workflows.
- **Out of scope:** vulnerabilities in the Cargo platform, its API or CLI, X, or the data providers Cargo calls. Report those to the vendor.

## Reporting a vulnerability

Use GitHub's private vulnerability reporting from the repository's Security tab. Do not open a public issue.

## Supported versions

Only the latest commit on `main`.
