# @cargo-ai/lurka

See who could buy among the people who engaged with a post on X, warmest first.

```bash
npx lurka-ai check https://x.com/name/status/123          # prints what sorting costs, spends nothing on it
npx lurka-ai check https://x.com/name/status/123 --yes    # sorts everyone and prints who could buy
```

It runs on your own Cargo account and credits: sign in once with `npx cargo-ai login`, or set
`CARGO_API_TOKEN`. Lurka never posts or messages anyone.

From a coding agent, paste: "Follow lurka.ai/skill.md to see who could buy from my last post on X."

`npx lurka-ai check --help` lists every option. More: https://lurka.ai and
https://github.com/getcargohq/lurka/blob/main/docs/cli.md
