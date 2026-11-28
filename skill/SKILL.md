---
name: realreach
description: "Find who could buy among the people who engaged with a post on X. Reads reposts, replies and quotes with Cargo's X connector, sorts each person with Jev (TypeSafe), sets aside creators, bots and paid promoters, and counts the buyers. Triggers: \"who could buy from this post\", \"find the buyers in this X post\", \"who engaged with our launch\", \"was this launch worth it\". Needs the Cargo CLI and an X connector in the workspace."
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

`getPostDetails` failed with "No post" on every post on 2026-11-28. When it fails or answers
without the post, read `getPostComments` with `{"tweetId":"<post id>","limit":5}`: the item whose
`tweet_id` equals the post id is the post itself, with the same fields. If neither returns it,
the post cannot be read (deleted, private or protected).

## 2. Read who engaged

Run the three at once. X's counts lag its lists, so ask for the count times 1.3 plus 20, at
most 500. X rate-limits these at 10 calls a second.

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

- Replies: keep an item only when `author.handle` is set, its `tweet_id` is not the post's own,
  and `created_at` is at or after the post's `created_at`. The endpoint returns the post itself
  first, and some older, unrelated posts.
- Quotes: keep an item only when `quoted_tweet.tweet_id` equals the post id. About a quarter
  quote something else.
- People: dedupe by lowercased handle (merge how they engaged and what they wrote, up to 3
  texts go to Jev), drop the post's author, and stop at 500.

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
      { "option": "B2B owner or exec", "description": "Started, owns or leads a software or B2B company: CEO, owner or exec." },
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
    "trueCriteria": "A specific question, use case, or substantive opinion about the product.",
    "falseCriteria": "Generic praise, emoji, hype, self-promotion, or nothing written."
  }
]
```

Output: `{"answers": {"role": {"choice", "confidence", "probabilities"}, "potentialBuyer":
{"noul": <probability>}, "genuineInterest": {"noul": <probability>}}}`.

## 5. Set aside paid promoters

Only for likely buyers (`potentialBuyer >= 0.5`), about 6 at once (getUserPosts hit X's rate
limit at 8 in parallel), alongside step 4 rather than after it:

```bash
cargo-ai orchestration action execute \
  --action '{"kind":"connector","integrationSlug":"x","actionSlug":"getUserPosts"}' \
  --data '{"handle":"<handle>","limit":20}' --wait-until-finished
```

If it returns an object with `fallbackErrorMessage` instead of an array, or the run fails, wait
and retry (1.5 s, 3 s, 6 s, 12 s). Split the posts: `is_retweet: true` items are reposts, whose
original is in `retweeted_tweet{text, author.handle}`; the rest are their own posts.

Count the launches they boosted the week of the post: distinct accounts (not their own) whose
post they reposted or quoted (`quoted_tweet{text, author.handle}`) within seven days of the
post's `created_at`, when that post reads as a launch ("introducing", "launch", "now live", "just
shipped", "Product Hunt", "is live", "out now", "announcing", "beta is open", "waitlist").

Then `typesafe.evaluate` with state `{handle, bio, followers_count, original_posts: [{date,
text}], reposts: [{date, author, text}], repost_share, launches_by_others_boosted_this_week}` and
two questions:

- noul `launchPromoter`: "Do several of these recent posts or reposts promote or hype product
  launches of different companies that are not the account's own company?" (true: three or more
  recent posts or reposts announce, hype or congratulate launches of different third-party
  products, as a paid or habitual launch promoter would; false: posts mostly about their own
  work, company, opinions or life, at most one or two mentions of other launches).
- score `promoCount`: "How many of these recent posts and reposts promote a third-party product
  launch?" with levels `0, 1, 2, 3-4, 5-9, 10+`. The answer is `{score, legend}`: the level is
  `legend[round(score)]`.

Set aside when 3 or more launches were boosted that week, when `launchPromoter >= 0.5`, or when
`launchPromoter >= 0.4` with 20,000 followers or more.

## 6. The answer

A buyer is someone with `potentialBuyer >= 0.7` who was not set aside. Report views, people who
engaged, and the groups: could buy, creators, engineers, bots and paid promoters, others.

A public answer never names anyone. To describe buyers, paraphrase what they wrote in one
`openAi.instruct` call (third person, under 12 words, no names, handles, links or quotation
marks), and drop any paraphrase that repeats four words in a row of the original.

## Optional: work emails

On your own credits, for buyers only, with Cargo's preset tool:

```bash
cargo-ai orchestration action execute \
  --action '{"kind":"tool","templateSlug":"email_waterfall"}' \
  --data '{"firstName":"Ada","lastName":"Lindqvist","companyDomain":"northwind.example"}' \
  --wait-until-finished
```

The company domain comes from the profile's website, skipping social and link-page domains
(linkedin.com, x.com, linktr.ee, github.com, substack.com, ...). Skip anyone without one, or
whose display name is not a plain first and last name. About 9% of buyers get an email, and
each lookup takes about 90 seconds: reach everyone else with a DM on X.
