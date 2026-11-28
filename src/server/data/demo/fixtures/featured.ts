import type { MomentSlug, Priority } from '../../../../types';

export type FeaturedSeed = {
  name: string;
  domain: string;
  industry: string;
  location: string;
  employeeCount: number;
  priority: Priority;
  momentSlug: MomentSlug;
  daysAgo: number;
  reason: string;
  whyNow: string;
  contactName: string;
  contactTitle: string;
  relationshipNote: string | null;
  messages: string[];
  otherEvents: Array<{ momentSlug: MomentSlug; summary: string; daysAgo: number }>;
};

export const featuredSeeds: FeaturedSeed[] = [
  {
    name: 'Northwind Analytics',
    domain: 'northwind.io',
    industry: 'Data analytics',
    location: 'Paris',
    employeeCount: 120,
    priority: 'call-today',
    momentSlug: 'fan-changed-jobs',
    daysAgo: 4,
    reason: 'Dana Ruiz, one of your biggest fans at Fabrikam, just joined as Head of RevOps.',
    whyNow:
      'Dana Ruiz used your product every day at Fabrikam for two years. Four days ago she started at Northwind as Head of RevOps. People who already like you are the easiest yes.',
    contactName: 'Dana Ruiz',
    contactTitle: 'Head of RevOps',
    relationshipNote: 'Was a customer of yours at Fabrikam',
    messages: [
      'Hi Dana, congrats on the new role at Northwind! You got a lot out of us at Fabrikam, so I wanted to say hello early. Happy to set things up the way you had them, if that would help your first months.',
      'Dana, great to see you land at Northwind. If it would help to have the same setup you relied on at Fabrikam, I can get it ready this week. No rush, just say the word.',
      'Congrats on Head of RevOps, Dana! When you have settled in, I would love to hear what you are planning at Northwind and whether we can save you some time again.'
    ],
    otherEvents: [
      { momentSlug: 'hiring', summary: 'Opened a role for a Sales Operations Manager', daysAgo: 6 },
      {
        momentSlug: 'posted-about-problem',
        summary: 'Their CEO posted that they are doubling the sales team in 2027',
        daysAgo: 14
      },
      { momentSlug: 'started-using-tool', summary: 'Started using a data warehouse', daysAgo: 32 }
    ]
  },
  {
    name: 'Tailspin Data',
    domain: 'tailspindata.com',
    industry: 'Developer tools',
    location: 'London',
    employeeCount: 310,
    priority: 'call-today',
    momentSlug: 'hiring',
    daysAgo: 2,
    reason: 'They are hiring two people for exactly the job you help with.',
    whyNow:
      'Tailspin opened two sales operations roles this week. Teams hire for this job right before they change how they work, which is the best time to talk.',
    contactName: 'Priya Shah',
    contactTitle: 'VP Revenue',
    relationshipNote: null,
    messages: [
      'Hi Priya, I saw Tailspin is hiring two sales operations people. Teams often rethink their tools at that point, so I wanted to share how others set up before the new hires start. Worth a quick chat?',
      'Priya, congrats on growing the team. If it helps, I can show you what two new sales ops hires can skip doing by hand from day one.'
    ],
    otherEvents: [
      { momentSlug: 'started-using-tool', summary: 'Started using a new CRM', daysAgo: 20 }
    ]
  },
  {
    name: 'Contoso Cloud',
    domain: 'contosocloud.com',
    industry: 'Cloud infrastructure',
    location: 'Berlin',
    employeeCount: 540,
    priority: 'worth-a-look',
    momentSlug: 'raised-money',
    daysAgo: 6,
    reason: 'Raised $24M. Their announcement says growing sales is the priority next year.',
    whyNow:
      'Contoso Cloud raised $24M last week and said growing the sales team is the plan for next year. New budget and a clear goal make this a good moment.',
    contactName: 'Marc Lee',
    contactTitle: 'CEO',
    relationshipNote: null,
    messages: [
      'Hi Marc, congratulations on the raise. You mentioned growing sales is the priority for next year, so I thought it was a good time to say hello and share how similar teams got there faster.',
      'Marc, congrats on the $24M. If growing sales is the plan, I have a couple of ideas that take ten minutes to walk through.'
    ],
    otherEvents: [{ momentSlug: 'hiring', summary: 'Is hiring two growth roles', daysAgo: 9 }]
  },
  {
    name: 'Litware',
    domain: 'litware.com',
    industry: 'HR software',
    location: 'Amsterdam',
    employeeCount: 85,
    priority: 'worth-a-look',
    momentSlug: 'posted-about-problem',
    daysAgo: 1,
    reason: 'Their VP Sales asked on LinkedIn how others keep their customer data clean.',
    whyNow:
      'Sam Okafor, VP Sales at Litware, asked on LinkedIn yesterday how other teams keep their customer data clean. That is the problem you solve.',
    contactName: 'Sam Okafor',
    contactTitle: 'VP Sales',
    relationshipNote: null,
    messages: [
      'Hi Sam, I saw your question about keeping customer data clean. It is what we help with every day, so I am happy to share what works for teams your size, no pitch.',
      'Sam, your post about messy customer data hit home. Here is the short version of what we see working. Want the longer one?'
    ],
    otherEvents: []
  }
];
