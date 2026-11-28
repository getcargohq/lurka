---
name: realreach
description: "Find who could buy among the people who engaged with a post on X. Reads reposts, replies and quotes with Cargo's X connector, judges each person with Jev (TypeSafe), sets aside creators, bots and launch promoters, and counts the buyers. Triggers: \"who could buy from this post\", \"find the buyers in this X post\", \"who engaged with our launch\", \"was this launch worth it\". Needs the Cargo CLI and an X connector in the workspace."
---

# Realreach: find the buyers in a post on X

The same pipeline the Realreach app runs, with the Cargo CLI. Every call below is a Cargo
connector action, run with `--wait-until-finished`. The result of each call is in the
response's `runContext.action`: an array for the X list actions, an object for Jev.

## Sign in

```bash
npm install -g @cargo-ai/cli
cargo-ai login --email you@company.example     # sends a code
cargo-ai login --email you@company.example --code 123456
cargo-ai whoami
```

The workspace needs an X connector: `cargo-ai connection connector list` must show one with
`integrationSlug: "x"`. Never hardcode its uuid; look it up by integration slug. TypeSafe runs
on Cargo's managed connector.

## 1. Read the post

```bash
cargo-ai orchestration action execute \
  --action '{"kind":"connector","integrationSlug":"x","actionSlug":"getPostDetails"}' \
  --data '{"tweetId":"<post id>"}' --wait-until-finished
```

Returns `tweet_id, text, created_at, like_count, retweet_count, reply_count, quote_count,
view_count, author{handle, name, bio, website, ...}`.

## 2. Read who engaged

Ask for no more than the post's own counts, and at most 500. X rate-limits these at 10 calls
a second.

```bash
cargo-ai orchestration action execute \
  --action '{"kind":"connector","integrationSlug":"x","actionSlug":"getRetweeters"}' \
  --data '{"tweetId":"<post id>","limit":500}' --wait-until-finished
cargo-ai orchestration action execute \
  --action '{"kind":"connector","integrationSlug":"x","actionSlug":"getPostComments"}' \
  --data '{"tweetId":"<post id>","limit":500}' --wait-until-finished
cargo-ai orchestration action execute \
  --action '{"kind":"connector","integrationSlug":"x","actionSlug":"getQuoteTweets"}' \
  --data '{"tweetId":"<post id>","limit":500}' --wait-until-finished
```

Never call `getPostLikers`: likes are private on X and it returns nothing.

Filters, before anyone is judged:

- Replies: keep an item only when `author.handle` is set and `created_at` is at or after the
  post's `created_at`. The endpoint also returns some older, unrelated posts.
- Quotes: keep an item only when `quoted_tweet.tweet_id` equals the post id. About a quarter
  quote something else.
- People: dedupe by lowercased handle (merge how they engaged and up to 3 texts), drop the
  post's author, and stop at 500.

## 3. Who the author sells to

One LLM call on the author's bio, website and the post, asking for one line such as "a sales
engagement tool for B2B outbound teams". Fall back to "a B2B software product". The person can
edit the line; it is what step 4 judges against.

```bash
cargo-ai orchestration action execute \
  --action '{"kind":"connector","integrationSlug":"openAi","actionSlug":"instruct"}' \
  --data '{"model":"gpt-5-mini","prompt":"Account: ...\nBio: ...\nWebsite: ...\nPost: ...","advancedSettings":{"systemPrompt":"Say in one short line who this company sells to. Return JSON with a single \"sellsTo\" field."},"output":{"responseFormat":"json_schema","jsonSchema":{"type":"object","properties":{"sellsTo":{"type":"string"}},"required":["sellsTo"],"additionalProperties":false}}}' \
  --wait-until-finished
```

## 4. Judge each person with Jev

One `typesafe.evaluate` call per person, about 10 at once.

```bash
cargo-ai orchestration action execute \
  --action '{"kind":"connector","integrationSlug":"typesafe","actionSlug":"evaluate"}' \
  --data '{"state":{...},"questions":[...]}' --wait-until-finished
```

`state`: the person's profile fields (handle, name, bio, location, website, followers_count,
following_count, tweet_count, verified), `how_they_engaged` ("reposted, replied"),
`what_they_wrote` (up to 3 texts) and `post` (a one-line description of the post).

`questions`, exactly these three:

```json
[
  {
    "type": "choice",
    "id": "role",
    "instructions": "Which best describes this X account, from its bio, name and what it wrote?",
    "options": [
      { "option": "GTM or RevOps", "description": "Works in sales, revops, growth, marketing or GTM engineering." },
      { "option": "B2B founder or exec", "description": "Founder, CEO or exec of a software or B2B company." },
      { "option": "Engineer", "description": "Software engineer not in GTM." },
      { "option": "Creator", "description": "Content creator, influencer, ghostwriter, newsletter or growth persona posting for reach." },
      { "option": "Agency or consultant", "description": "Runs or works at a GTM, lead-gen or marketing agency." },
      { "option": "Crypto or unrelated", "description": "Crypto, web3, trading or unrelated." },
      { "option": "Bot or spam", "description": "Automated, spammy, empty or engagement-farming." }
    ]
  },
  {
    "type": "noul",
    "id": "potentialBuyer",
    "instructions": "Could this person plausibly buy, or push their company to buy, <who the author sells to>?",
    "trueCriteria": "They work at or run a B2B company or agency matching it.",
    "falseCriteria": "Creator, bot, crypto, student, or no company in sight."
  },
  {
    "type": "noul",
    "id": "genuineInterest",
    "instructions": "Does what they wrote show genuine interest in the product itself, such as a question, a use case or a specific comment?",
    "trueCriteria": "A question, a use case or a specific comment about the product.",
    "falseCriteria": "Generic praise, an emoji, self-promotion, or nothing written."
  }
]
```

Output: `{"answers": {"role": {"choice", "confidence", "probabilities"}, "potentialBuyer":
{"noul": <probability>}, "genuineInterest": {"noul": <probability>}}}`.

## 5. Set aside launch promoters

Only for people with `potentialBuyer >= 0.7`, at most 2 or 3 at once (getUserPosts hits X's
rate limit at about 8 in parallel):

```bash
cargo-ai orchestration action execute \
  --action '{"kind":"connector","integrationSlug":"x","actionSlug":"getUserPosts"}' \
  --data '{"handle":"<handle>","limit":20}' --wait-until-finished
```

If it returns an object with `fallbackErrorMessage` instead of an array, wait and retry
(2 s, 4 s, 8 s). Then `typesafe.evaluate` with state `{handle, bio, followers_count,
recent_posts: [{date, text}]}` and two questions:

- noul `launchPromoter`: "Do several of these recent posts promote or hype product launches of
  different companies that are not the account's own company?" (true: three or more recent
  posts announce, hype or congratulate launches of different third-party products, as a paid or
  habitual launch promoter would; false: posts mostly about their own work, company, opinions or
  life, at most one or two mentions of other launches).
- score `promoCount`: "How many of these recent posts promote a third-party product launch?"
  with levels `0, 1, 2, 3-4, 5-9, 10+`.

Set aside when `launchPromoter >= 0.5`, or `>= 0.4` with 20,000 followers or more.

## 6. The answer

A buyer is someone with `potentialBuyer >= 0.7` who was not set aside. Report views, people who
engaged, the role breakdown, and how many could buy.

## Optional: work emails

On your own credits, for buyers only, with Cargo's preset tool:

```bash
cargo-ai orchestration action execute \
  --action '{"kind":"tool","templateSlug":"email_waterfall"}' \
  --data '{"firstName":"Ada","lastName":"Lindqvist","companyDomain":"northwind.example"}' \
  --wait-until-finished
```

The company domain comes from the profile's website. Skip anyone without one.
