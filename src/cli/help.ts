import { PEOPLE_CONFIG } from '../lib/lurkaConfig';
import { DEFAULT_EMAIL_COUNT, DEFAULT_TOP_COUNT } from './arguments';

export const GENERAL_HELP = `lurka: who could buy among the people who engaged with a post on X.

Usage:
  npx lurka-ai check <post link or id> [options]

Run "npx lurka-ai check --help" for the options. Guide for coding agents: https://lurka.ai/skill.md
`;

export const CHECK_HELP = `npx lurka-ai check <post link or id> [options]

Reads the post and everyone who reposted, replied or quoted it, sorts them for what you sell,
and prints who could buy, warmest first. It runs on your own Cargo account and credits.

Without --yes it only reads who engaged and prints what sorting them costs, then stops.

Options:
  --yes, -y              Sort everyone and print the answer (spends credits).
  --sells-to "<text>"    Who you sell to, in plain words. Default: inferred from your profile.
  --no-save              Do not write the people to your workspace's Lurka people list.
  --emails[=<n>]         Look up work emails for the n warmest buyers (default ${DEFAULT_EMAIL_COUNT}),
                         about 1 to 4 credits each. Reuses the answer of a check made today.
  --no-promoter-check    Skip the check that sets aside accounts paid to promote launches.
  --top <n>              Buyers in the table (default ${DEFAULT_TOP_COUNT}). The rest go to lurka-<post id>.csv.
  --max-people <n>       Sort at most n people, writers first (default and most ${PEOPLE_CONFIG.workspaceSortCap}).
  --time-limit <min>     Stop starting new people after this many minutes. Default: no limit.
  --fresh                Read the post again even when an answer from today was kept.
  --json                 Print the answer as JSON.
  --csv                  Print every buyer as CSV.
  --help, -h             Show this help.
  --version, -v          Show the version.

Account: CARGO_API_TOKEN (and CARGO_WORKSPACE_UUID), else the session of "npx cargo-ai login".
Progress goes to stderr; the answer goes to stdout.
`;
