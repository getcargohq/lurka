import type { Guide } from '../../types';

/** For "who engaged with my launch post" and "turn launch engagement into customers". */
export const LAUNCH_BUYERS_GUIDE: Guide = {
  slug: 'find-buyers-who-engaged-with-your-launch-post',
  title: 'Find the buyers who engaged with your launch post',
  description:
    'A launch post on X draws friends, peers, boosters and bots, and a handful of buyers. How to tell them apart before the moment passes.',
  heading: 'How to find the buyers among the people who engaged with your launch post',
  lede: 'A launch post gets more engagement than anything else you post, and most of it does not come from buyers. Here is how to separate the two before the moment passes.',
  sections: [
    {
      heading: 'Who engages with a launch',
      paragraphs: [
        'Launch day pulls in a familiar crowd: friends and teammates, other founders returning the favour, creators, accounts that repost every launch they see, bots, and somewhere in there a handful of people who could buy.',
        'The counts look great either way. What you need to know is how many of those people are the last kind, and who they are.'
      ],
      steps: []
    },
    {
      heading: 'Sorting a launch crowd by hand',
      paragraphs: [],
      steps: [
        'Give the engagement a day to settle, then open the reposts, the quotes and the replies. Likes on X are private, and they tell you the least anyway.',
        'Strike your own team, your company’s account and any account your bio links to.',
        'Strike the launch boosters: open the profiles that reposted you and look at their last week. Someone who reposted five other launches this week is not evaluating yours.',
        'For everyone left, read the bio and website and ask whether they run or work at a company that could buy what you just launched.',
        'Put the people who asked a question or described a use case at the top. They are telling you they want it.'
      ]
    },
    {
      heading: 'Why launch day makes it harder',
      paragraphs: [
        'Launch day is when you have the least time and the most people to read. The boosters are the hardest part to spot: their bios often read like founders or operators, and only their recent posts give them away. Checking that for every reposter means opening hundreds of timelines.'
      ],
      steps: []
    },
    {
      heading: 'How Lurka reads a launch',
      paragraphs: [
        'Paste the link to your launch post. Lurka collects everyone who replied, reposted or quoted it, and leaves out your own account and the accounts your bio names. Who you sell to is guessed from your profile and the post, so each person is judged against your launch, not a generic idea of a customer.',
        'Each person is judged on their profile and what they wrote. The ones who look like buyers then have their recent posts read: an account that reposted or quoted launches by several other companies within a week of yours is set aside as a launch promoter, however good its bio looks.',
        'You get the answer in about a minute, free and with no sign-up: how many engaged and how many could buy. A post with buyers goes on the week’s leaderboard, ranked by people who could buy, never by views. Sign in to see the buyers themselves.'
      ],
      steps: []
    }
  ],
  proofHeading: 'Launches already read on Lurka',
  proofText:
    'Real public answers, ranked by the people who could buy. Each shows the counts and the breakdown, never anyone who engaged.',
  linkLabel: 'Find the buyers in a launch'
};
