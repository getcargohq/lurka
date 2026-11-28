import { examplePostID } from '../../../lib/example';
import type {
  EngagementKind,
  JudgedPerson,
  PostAnalysis,
  PostSummary,
  ReadPost,
  Role
} from '../../../types';

export { examplePostID };

/**
 * Cargo's own launch post of 2026-11-20. The counts are the real ones read on 2026-11-27;
 * the text is a stand-in, and every person below is fictional.
 */
export const exampleSummary: PostSummary = {
  post: {
    postID: examplePostID,
    text: 'Example text for the demo. The counts below are the real ones from Cargo’s launch post; open it on X to read the post itself.',
    createdAt: '2026-11-20T16:00:00.000Z',
    viewCount: 276_632,
    likeCount: 0,
    authorHandle: 'getcargohq',
    authorName: 'Cargo'
  },
  counts: { reposts: 26, replies: 109, quotes: 61, people: 121 },
  roles: [
    { role: 'creator', count: 43 },
    { role: 'founder', count: 25 },
    { role: 'gtm', count: 20 },
    { role: 'engineer', count: 19 },
    { role: 'bot', count: 6 },
    { role: 'agency', count: 5 },
    { role: 'unrelated', count: 3 }
  ],
  buyerCount: 20,
  setAsideCount: 4,
  sellsTo: 'a platform for GTM teams to build and run their go-to-market on agents',
  judgedAt: '2026-11-27T10:00:00.000Z'
};

type FixturePerson = [
  name: string,
  handle: string,
  title: string,
  company: string,
  role: Role,
  score: number,
  engagements: EngagementKind[],
  text: string
];

const buyers: FixturePerson[] = [
  [
    'Ada Lindqvist',
    'ada_runs_revops_ex',
    'Head of RevOps',
    'Northwind',
    'gtm',
    0.96,
    ['reply'],
    'Does this sync back to HubSpot or only read from it?'
  ],
  [
    'Tomas Okafor',
    'tomas_okafor_ex',
    'Founder',
    'Brightline',
    'founder',
    0.95,
    ['quote'],
    'We spend two days a week on list building. Trying this on Monday.'
  ],
  [
    'Priya Raman',
    'priya_gtm_ex',
    'GTM Engineer',
    'Lumen Data',
    'gtm',
    0.94,
    ['repost', 'reply'],
    'How does it handle enrichment waterfalls?'
  ],
  [
    'Jonas Weber',
    'jonasw_ex',
    'VP Sales',
    'Fernhill',
    'gtm',
    0.93,
    ['reply'],
    'Can a rep use this without a RevOps person?'
  ],
  [
    'Lea Moreau',
    'lea_builds_ex',
    'CEO',
    'Atelier Cloud',
    'founder',
    0.92,
    ['quote'],
    'Exactly the problem we have with our outbound stack.'
  ],
  [
    'Sam Whitaker',
    'samw_growth_ex',
    'Head of Growth',
    'Quillstack',
    'gtm',
    0.91,
    ['reply'],
    'What does pricing look like for a team of five?'
  ],
  ['Nadia Haddad', 'nadia_ops_ex', 'Sales Ops Lead', 'Ridgeway', 'gtm', 0.9, ['repost'], ''],
  [
    'Ken Ishida',
    'kenishida_ex',
    'Co-founder',
    'Tidewater AI',
    'founder',
    0.9,
    ['reply'],
    'Is there an API? We would run it from our own agent.'
  ],
  [
    'Maya Brennan',
    'mayab_ex',
    'Director of Marketing',
    'Copperleaf',
    'gtm',
    0.88,
    ['quote'],
    'Our launch posts get views and no pipeline. This is the gap.'
  ],
  [
    'Luis Ortega',
    'luis_ortega_ex',
    'Founder',
    'Ortega Partners',
    'agency',
    0.87,
    ['reply'],
    'Would love to run this for our clients.'
  ],
  [
    'Hanna Kowalski',
    'hanna_k_ex',
    'CRO',
    'Meridian Labs',
    'founder',
    0.86,
    ['repost', 'quote'],
    'Sharing with the team.'
  ],
  [
    'Omar Siddiqui',
    'omar_revops_ex',
    'RevOps Manager',
    'Pinecrest',
    'gtm',
    0.85,
    ['reply'],
    'Does it dedupe against what is already in the CRM?'
  ],
  [
    'Elena Petrova',
    'elena_p_ex',
    'Head of Demand Gen',
    'Starling',
    'gtm',
    0.84,
    ['reply'],
    'Curious how you score fit.'
  ],
  [
    'Felix Andersen',
    'felix_and_ex',
    'CEO',
    'Harbor Metrics',
    'founder',
    0.83,
    ['quote'],
    'Running this on our own launch next week.'
  ],
  [
    'Grace Mensah',
    'grace_m_ex',
    'Account Executive',
    'Bluefield',
    'gtm',
    0.82,
    ['reply'],
    'Does it work for LinkedIn posts too?'
  ],
  ['Ravi Nair', 'ravi_nair_ex', 'Founder', 'Kestrel Ops', 'founder', 0.8, ['repost'], ''],
  [
    'Chloe Martin',
    'chloe_m_ex',
    'Growth Lead',
    'Juniper HQ',
    'gtm',
    0.78,
    ['reply'],
    'How fresh is the data?'
  ],
  [
    'Daniel Cho',
    'dan_cho_ex',
    'Managing Partner',
    'Cho Growth',
    'agency',
    0.76,
    ['quote'],
    'Clients ask us this exact question after every launch.'
  ],
  [
    'Ines Duarte',
    'ines_d_ex',
    'COO',
    'Saltmarsh',
    'founder',
    0.73,
    ['reply'],
    'What happens to people who only liked it?'
  ],
  ['Pavel Novak', 'pavel_n_ex', 'BDR Manager', 'Granite Works', 'gtm', 0.71, ['repost'], '']
];

const setAside: FixturePerson[] = [
  [
    'Rex Calloway',
    'rex_launches_ex',
    'Founder',
    'Launch Daily',
    'founder',
    0.82,
    ['quote'],
    'Huge launch! Go check it out 🚀'
  ],
  [
    'Bea Fontaine',
    'bea_hypes_ex',
    'Growth advisor',
    'Fontaine Media',
    'agency',
    0.79,
    ['reply'],
    'Congrats team, another banger.'
  ],
  [
    'Milo Grant',
    'milo_ships_ex',
    'Founder',
    'Shiplist',
    'founder',
    0.76,
    ['quote'],
    'Top 5 launches this week, this one is #1.'
  ],
  ['Zoe Albright', 'zoe_boosts_ex', 'CMO', 'Boostly', 'gtm', 0.72, ['repost'], '']
];

function toPerson(
  [name, handle, title, company, role, score, engagements, text]: FixturePerson,
  isSetAside: boolean
): JudgedPerson {
  const domain = `${company.toLowerCase().replace(/[^a-z]/g, '')}.example`;
  const [first] = name.toLowerCase().split(' ');
  return {
    handle,
    name,
    bio: `${title} @${company}`,
    title,
    company,
    website: `https://${domain}`,
    profileImageURL: '',
    followersCount: 1200,
    engagements,
    texts: text !== '' ? [text] : [],
    judgement: {
      role,
      roleConfidence: 0.9,
      buyerScore: score,
      genuineInterest: text.includes('?') === true ? 0.8 : 0.3
    },
    promoter:
      isSetAside === true
        ? {
            isSetAside: true,
            reason: 'Promotes other companies’ launches, 5-9 of their last 20 posts'
          }
        : { isSetAside: false, reason: '' },
    isBuyer: isSetAside === false,
    email: isSetAside === false && score > 0.75 ? `${first}@${domain}` : null
  };
}

const firstNames = [
  'Alex',
  'Bo',
  'Cass',
  'Dev',
  'Eli',
  'Fern',
  'Gus',
  'Ivy',
  'Jo',
  'Kai',
  'Lux',
  'Moe'
];
const lastNames = ['Ash', 'Birch', 'Cove', 'Dale', 'Elm', 'Ford', 'Glen', 'Hale', 'Isle'];
const fillerTitles: Record<Role, string> = {
  creator: 'Writes about growth',
  founder: 'Founder',
  gtm: 'Marketing',
  engineer: 'Software engineer',
  bot: '',
  agency: 'Consultant',
  unrelated: 'Trader'
};

/** Everyone else who engaged, fictional, so the example's 121 people add up by role. */
function buildFiller(): JudgedPerson[] {
  const named = [...buyers, ...setAside];
  const filler: JudgedPerson[] = [];
  for (const { role, count } of exampleSummary.roles) {
    const missing = count - named.filter((person) => person[4] === role).length;
    for (let index = 0; index < missing; index += 1) {
      const number = filler.length;
      const name = `${firstNames[number % firstNames.length]} ${lastNames[number % lastNames.length]}`;
      const person = toPerson(
        [
          name,
          `fan_${role}_${number}_ex`,
          fillerTitles[role],
          '',
          role,
          0.05 + (number % 5) / 10,
          ['repost'],
          ''
        ],
        false
      );
      filler.push({ ...person, website: '', isBuyer: false, email: null, bio: fillerTitles[role] });
    }
  }
  return filler;
}

/** The example as a signed-in person sees it: all 121, fictional, buyers and set aside named. */
export function buildExampleAnalysis(): PostAnalysis {
  return {
    ...exampleSummary,
    people: [
      ...buyers.map((person) => toPerson(person, false)),
      ...setAside.map((person) => toPerson(person, true)),
      ...buildFiller()
    ]
  };
}

export const exampleReadPost: ReadPost = {
  post: exampleSummary.post,
  buyerCount: exampleSummary.buyerCount,
  peopleCount: exampleSummary.counts.people,
  sellsTo: exampleSummary.sellsTo,
  judgedAt: exampleSummary.judgedAt
};
