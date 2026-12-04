---
name: lurka
description: "See who could buy among the people who engaged with a post on X (reposts, replies, quotes) or LinkedIn (reactions, comments), warmest first, with one command: npx lurka-ai check <post>. Sets aside creators, bots and paid promoters. Triggers: \"who could buy from my last post\", \"find the buyers in this X post\", \"who could buy from this LinkedIn post\", \"who engaged with our launch\", \"was this launch worth it\", \"check a competitor's launch\". Runs on the user's own Cargo account and credits, and asks before spending."
---

# Lurka: who could buy from a post on X or LinkedIn

Lurka reads everyone who reposted, replied to or quoted a post on X, or reacted to or commented
on a post on LinkedIn, judges each person for what the user sells, sets aside creators, bots and
accounts paid to promote launches, and lists who could buy, warmest first. Likes are private on
X, so they are not counted.

Use it when the user asks who could buy from, or who engaged with, a post on X or LinkedIn: theirs, a
teammate's or a competitor's launch.

## 1. Find the post

You need a link like `https://x.com/<handle>/status/<id>` or
`https://www.linkedin.com/feed/update/urn:li:activity:<id>`, or the post id. If the user says "my
last post" and you cannot see it, ask them to paste the link. Do not guess.

## 2. Show the cost and wait for a yes

```bash
npx -y lurka check <post link>
```

This reads the post and who engaged (it costs next to nothing) and prints a line like:

```
74 people engaged. Sorting them costs about 1.6 to 3.7 credits. Run with --yes to go on.
```

Show that line to the user and **wait for their yes**. Never add `--yes` on your own.

If it says no Cargo account was found, tell the user to run `npx cargo-ai login` (or set
`CARGO_API_TOKEN`), then try again. If it says the workspace has no X connector, tell them to
connect X in Cargo.

## 3. Sort, once they say yes

```bash
npx -y lurka check <post link> --yes
```

A big post takes a while: allow up to 10 minutes, and do not stop it early. Progress goes to
stderr; the answer goes to stdout as markdown.

Useful options:

- `--sells-to "<who the user sells to>"` when they told you, or when the guess from their
  profile was wrong. Otherwise leave it out.
- `--json` when you will work with the data yourself.
- `--no-save` when the user does not want the people written to their workspace. By default
  they are, so they show up in Lurka at lurka.ai/app.

## 4. Present the answer

- Show the counts line and the table as printed. Keep the order: warmest first.
- When the table says the rest are in `lurka-<id>.csv`, say where the file is.
- If it printed a public answer link, offer it: it is safe to share, it names nobody.
- End with the three "Next, try" prompts it printed, so the user can pick one.

## 5. Next steps it suggests

- **Draft replies in the user's voice.** Write them in the chat for the user to read and send
  themselves.
- **Work emails for the warmest.** `npx -y lurka check <post link> --emails` prints the cost
  (about 1 to 4 credits each); after the user's yes, run it again with `--yes`. It reuses the
  answer sorted today, so nobody is sorted twice.
- **A competitor's launch.** The same two steps with their post's link.

## Rules

- Never send a message, reply, DM or email for the user. Lurka never does, and neither do you:
  draft, and let the user send.
- Never spend credits without the user's yes on the cost line.
- Do not paste people's contact details anywhere but the chat with the user.

`npx lurka-ai check --help` lists every option.
