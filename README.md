# Tiltly

[![CI](https://github.com/getcargohq/tiltly/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/getcargohq/tiltly/actions/workflows/ci.yml)
[![cargo-ai cli](https://img.shields.io/npm/v/@cargo-ai/cli?label=cargo-ai%20cli&color=black)](https://www.npmjs.com/package/@cargo-ai/cli)
[![License: MIT](https://img.shields.io/badge/license-MIT-black)](LICENSE)

Know which companies to call today, and why. First version, running on demo data.

## Run the demo

```bash
npm install
npm run demo
```

Open http://localhost:3000. The demo opens on onboarding's signals step, then shows Today. Demo changes live in a browser cookie, so nothing is sent anywhere.

## Run with your Cargo workspace

`/` is the landing page; its sign-in button goes through Sign in with Cargo to the product at `/app`. Onboarding (`/app/onboarding`) picks the workspace (one workspace skips the step), sets it up, then picks the first signals. A workspace admin must allow the app in Cargo (Settings, Apps) before it is listed. Every call to Cargo then acts as that person, with their own token, so the app sees and changes only what Cargo lets them. There is no shared workspace token and no admin or rep role inside the app.

Sign in with Cargo needs no OAuth client and no secret from Cargo. The app serves its own client metadata document at `<your app URL>/auth/client.json`, and Cargo fetches it to know who is asking, so the app URL must be public HTTPS. Locally, run a tunnel (for example `cloudflared tunnel --url http://localhost:3000`) and use its URL. Put the settings in `.env.local` (Next.js loads it on `npm run dev` and `npm start`); `.env.example` lists every variable:

```bash
TILTLY_DEMO=false
APP_BASE_URL=https://your-tunnel.trycloudflare.com
AUTH_SESSION_SECRET=$(openssl rand -hex 32)
```

`CARGO_AUTH_ISSUER` and `CARGO_API_URL` are optional and default to `https://api.getcargo.io`. Without `TILTLY_DEMO=false` the app runs on demo data and nobody signs in.

```bash
npm run dev                  # development server on http://localhost:3000
npm run build && npm start   # production build, served on http://localhost:3000
```

Sessions are stateless: an encrypted cookie, no database. Signing out also forgets the picked workspace.

### Agents

Agents work with the same data through Cargo itself, with a Cargo API token or Cargo's MCP server at `https://mcp.getcargo.io/mcp`. Both are scoped to the person who created them and can be revoked one by one in Cargo.

## Deploy

The app is a standard Next.js app. On Vercel, set the framework preset to Next.js and add these environment variables to the Production environment:

| Variable | Value |
| --- | --- |
| `TILTLY_DEMO` | `false` |
| `APP_BASE_URL` | the public URL, for example `https://tiltly.ai`, with no trailing slash |
| `AUTH_SESSION_SECRET` | `openssl rand -hex 32`; changing it signs everyone out |

Leave them out of Preview: a preview then runs on demo data, since Cargo knows the app by its production URL only. Leave `EXPOSE_TESTING_API` unset: it is only for the navigation tests. Cargo fetches `<APP_BASE_URL>/auth/client.json`, so keep Vercel's deployment protection off the production domain.

The deploy into a workspace runs inside a request and can take a few minutes: the onboarding page and `/api/state/update` ask for 300 seconds, which Vercel allows with Fluid compute (on by default).

Cargo knows the app by its URL. Serving it from a new URL makes it a new app to Cargo: an admin allows it again in Settings, Apps, and the settings kept in Cargo for the old URL (what you sell, scoring, alerts) start empty. The workspace's models and tools are kept, because the first deploy adopts the existing Tiltly project. Each person saves their daily list again so Cargo calls the new URL.

## What is here

The layout follows Cargo's Olna app; [CONTRIBUTING.md](CONTRIBUTING.md#what-lives-where) has the full map.

- `src/app` routes only: `/` the landing page, `/app` the product, `/app/onboarding`
- `src/product` screens and shared components, one directory per component
- `src/client` hooks, contexts, the store and the calls into server actions
- `src/server` Cargo sign-in, server actions, page reads and the data layer (live Cargo, demo data, recent writes)
- `src/lib` pure helpers shared by both sides; `src/types` shared types

## Cargo project

`cargo/` declares the Cargo models, plays and tools the app needs in a workspace. The app deploys it itself. A workspace that never had Tiltly goes through onboarding, whose Set up step deploys it. A workspace on an older version is updated in the background while the product stays open; only when the older version lacks a model the pages read does the person wait on "Updating your workspace" (`/app/updating`).

- The deploy runs as the signed-in person, so they need the rights to create models and tools in the workspace.
- The project state (which resources this app owns in the workspace) lives in Cargo. Its uuid and the version last deployed are kept in the app meta under `project`. A workspace already deployed with the CLI keeps its state: the app finds it and deploys into it.
- The version is a hash of `cargo/`, the app files it imports, the settings below and the connectors picked in Settings. A release that changes none of them deploys nothing.
- Each deploy runs `cargo/deploy/deployFromApp.ts` in a child process from a copy of the project in the temp folder, and does what `cargo-ai project deploy --prune` does: resources the code no longer declares are removed, and pending run-once executions (`cargo/outputs/`) start.

You can still deploy from the CLI, for example to review a plan first:

```bash
cd cargo
npx @cargo-ai/cli project state bind <uuid>   # the stateUuid in the app meta, or `project state create`
npx @cargo-ai/cli project plan
npx @cargo-ai/cli project deploy --yes
```

The deploy syncs whichever CRM (HubSpot or Salesforce) is connected in your workspace. If both are, set `TILTLY_CRM=hubspot` or `salesforce` in the app's environment (or yours, for the CLI). Target accounts sync daily with customers left out; contacts sync only when their company is a synced account.

Add to CRM creates the company in the connected CRM, owned by the CRM user whose email matches the signed-in Cargo user (no owner when none matches). A company the CRM already has, matched by domain, is linked as it is: its owner and fields are left unchanged.

### Signals

Signals are not part of the deploy. Each one is a Cargo Signals model (slug `tiltly_signal_…`) that people add, edit and remove in Settings → Signals, or pick during onboarding. The workspace needs the Cargo Signals connector, and every signal runs as the person who saved it.

| Signal | Where | Credits per lead |
|---|---|---|
| Funding | Market-wide or your companies | 2 |
| Job posts | Market-wide or your companies | 2 |
| Job changes | Market-wide (2) or your contacts (1) | 1 to 2 |
| Posts | Market-wide | 1 |
| New tools | Market-wide | 12 |

Each signal has a daily lead cap, so its cost has a ceiling, shown before saving. Cargo unifies what the signals find into account events. The deploy adds the query models that turn those events into Today, Companies and Contacts (`tiltly_feed_events`, `tiltly_feed_companies`, `tiltly_feed_people`).

### Where settings live

The app keeps a workspace's settings (setup, what the team sells, score rules, the team's Slack list and alerts) in its Cargo app meta, a small store Cargo keeps for each app and workspace, shared by everyone in it. No model holds them. The moments a workspace follows come from its signals. Each person's daily email is theirs alone: a Cargo notification subscription.

### Each person's daily list

Settings, You, turns on a daily list for the signed-in person, as Olna's morning email works. It goes by email or to a Slack channel or person, at the hour they pick in their time zone. It is a Cargo notification subscription for that person and the workspace's Tiltly project, with Cargo's `http` template pointed at `/api/notification/daily-list`. When it is due, Cargo calls that route, signed with its public keys and carrying a five-minute token for the person. The app checks the signature, builds their Today as them and answers with the list, or with nothing on a quiet day. Cargo sends it, so there is no mailbox to set up. Signing in asks for `notification:write` for this.

### Alerts in Slack

Settings, Project, Alerts, posts a company that needs a call today in one Slack channel or to one person, for the whole team. Turning them on gives the Cargo tool `Tiltly: instant alerts` a trigger every 15 minutes, carrying the channel. The workflows can't read the app meta, so each save writes the choice into the tool's trigger, and a later deploy keeps the triggers as they are. Each run reads the events from the last three hours (Cargo takes up to about two to unify a new company's event) and posts one message per company an event makes call-today, at most once per company per day. The tool is deployed only when the workspace has a Slack connection. Each company links to its page in the app, at `APP_BASE_URL` (or `TILTLY_APP_URL` when set).

Each send is recorded in the `tiltly_deliveries` model, so a retried run never sends the same alert twice.

## Checks

```bash
npm run ci   # lint, type-check, tests (vitest), build, navigation tests
```

The navigation tests (`npm run test:e2e`, in `e2e/`) build the app in demo mode with `EXPOSE_TESTING_API=1`, start it on port 3100 and check that each main page shows its frame and loading placeholders the moment it is opened or clicked, before any data arrives. They need Chromium once per machine: `npx playwright install chromium`.
