import type { Guide } from '../../types';

/** For "who liked, replied to or reposted my post on X" and "which of them matter". */
export const SEE_WHO_ENGAGED_GUIDE: Guide = {
  slug: 'see-who-engaged-with-a-post-on-x',
  title: 'See who engaged with a post on X, and who matters',
  description:
    'How to see who replied to, reposted or quoted a post on X, why likes are hidden, and how to tell which of those people could become customers.',
  heading: 'How to see who engaged with a post on X, and which of them matter',
  lede: 'X shows you counts and lists of names. It does not tell you which of those people could become a customer. Here is how to work through them by hand, and how Lurka does it from a link in about a minute.',
  sections: [
    {
      heading: 'What X shows you',
      paragraphs: [
        'Every post carries four numbers: replies, reposts, quotes and likes. Three of them open a list of people. Replies sit under the post. Reposts and quotes open from the post’s own page, where X lists the accounts that reposted it and the posts that quoted it.',
        'Likes are different. X made likes private in 2024: only the author of a post can open the list of who liked it. Likes also carry the least intent, because a like costs one tap. A reply or a quote means someone took the time to write, and a repost means they put your post in front of their own followers.'
      ],
      steps: []
    },
    {
      heading: 'Working out who matters, by hand',
      paragraphs: [
        'A count of engagement says nothing about sales. To get from names to customers:'
      ],
      steps: [
        'Collect everyone from the three public lists: replies, reposts and quotes. Note who did more than one.',
        'Remove your own accounts, your teammates and your company’s account. They engaged, but they are your side of the post.',
        'Open each profile. Read the bio, the website and what they wrote, and decide what they do: founder, sales or marketing, engineer, creator, agency, bot.',
        'Ask the one question that matters for a sale: could this person buy what you sell, or push their company to buy it?',
        'Look closer at the likely ones. Some accounts repost every launch they see, for pay or out of habit, and their recent posts give it away.',
        'Keep whoever is left, and start with the people who wrote something specific: a question, a use case, a real opinion.'
      ]
    },
    {
      heading: 'Why it takes so long',
      paragraphs: [
        'Judging one profile properly takes a minute or two. A post with 150 people on it is three or four hours of reading, and for most of them the honest answer is no: creators, bots, other founders cheering you on.',
        'So most people read the first ten replies and stop. That is how the buyer who reposted without a word gets missed.'
      ],
      steps: []
    },
    {
      heading: 'How Lurka does it',
      paragraphs: [
        'Paste the link to the post. Lurka reads the post and its three public lists: everyone who replied, reposted or quoted it. Replies from before the post and quotes of other posts are dropped, and so are your own account and the accounts your bio names.',
        'Then Jev, from TypeSafe, reads each person the way you would: their bio, name, location, website, follower counts, account age, how they engaged and what they wrote. It answers three questions about each one: what kind of account it is, whether they could plausibly buy what you sell, and whether what they wrote shows real interest in the product.',
        'What you sell is guessed from your own profile and the post, so you do not have to describe it first, and you can change it. The answer is how many people engaged and how many could buy. It is free and public, with no sign-up. Sign in to see who the people are.'
      ],
      steps: []
    }
  ],
  proofHeading: 'Posts already read on Lurka',
  proofText:
    'Each row opens a real public answer: how many people engaged and how many could buy. Nobody who engaged is named.',
  linkLabel: 'See who engaged with a post'
};
