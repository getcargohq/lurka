import type { Guide } from '../../types';

/** For "find leads on X", "X engagement lead generation" and "potential customers on Twitter". */
export const LEADS_FROM_ENGAGEMENT_GUIDE: Guide = {
  slug: 'find-leads-from-engagement-on-x',
  title: 'Find leads from engagement on X',
  description:
    'The people who reply to, repost and quote your posts on X already know you. How to find the few who could buy, by hand or from a link.',
  heading: 'How to find leads from engagement on X',
  lede: 'The people who reply to, repost or quote your posts already know who you are. A few of them could buy. This is how to find those few, by hand or from a link.',
  sections: [
    {
      heading: 'Why engagement is worth working',
      paragraphs: [
        'A cold list starts from strangers. Engagement starts from people who chose to put their name next to your post. That is a warmer start than any list you can buy, but only for the people who could actually buy.',
        'Most engagement comes from creators, peers, friends and bots. Treating all of it as leads wastes your time and theirs, so the work is in the sorting.'
      ],
      steps: []
    },
    {
      heading: 'Doing it by hand',
      paragraphs: [],
      steps: [
        'Pick a post that got real engagement: a launch, a strong opinion, a customer story.',
        'Go through everyone who replied, reposted or quoted it. Likes are private on X, so these three lists are what you can work from.',
        'For each person, write down their role and company from their bio and website. Skip anyone with no company in sight.',
        'Check the fit: do they work at or run the kind of company you sell to, in a role that buys or pushes for it?',
        'Note what they wrote. A question or a use case is a reason to reach out; an emoji is not.',
        'Find a way to reach them: a reply, a direct message, or a work email when their company is clear.'
      ]
    },
    {
      heading: 'Where it breaks down',
      paragraphs: [
        'Collecting the names is quick. Judging them is the slow part: every profile is a small research task, and on a post with a few hundred people the work outlasts the moment. By the time you reach out, the post is a week old.',
        'It also gets skipped, because the first replies feel like the whole picture. Often the strongest lead reposted without writing anything.'
      ],
      steps: []
    },
    {
      heading: 'How Lurka finds them',
      paragraphs: [
        'Lurka takes a link to any post on X and reads everyone who replied to, reposted or quoted it. Each person is judged against who you sell to: whether they work at or run a business that matches, and whether they could plausibly buy it or push their company to. Company and brand accounts are never counted as buyers.',
        'People who look like buyers get one more check. Lurka reads their recent posts and sets aside accounts that hype launches by several other companies in the same week, because those accounts are promoting for a living, not shopping.',
        'The public answer is the number of people who could buy. Signed in, you see each of them with their role, company and what they wrote, ranked by how warm they are: a reply or a quote counts more than a repost, and interest in the product and fit with what you sell count too. Lurka can look up work emails for buyers whose name and company are clear; the rest you can reach by a direct message on X. Lurka never posts or messages anyone itself.'
      ],
      steps: []
    }
  ],
  proofHeading: 'Leads found on posts like yours',
  proofText:
    'Real public answers from Lurka: how many people engaged with each post and how many could buy. Open one to see how the crowd broke down.',
  linkLabel: 'Find leads from engagement on X'
};
