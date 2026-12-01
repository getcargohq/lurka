import { extractCompany, getTitle } from '../../../lib/company';
import type {
  BuyerPreview,
  EmailStatus,
  EngagementKind,
  JudgedPerson,
  PostAnalysis
} from '../../../types';
import type { FixturePost, SamplePerson, SampleProfile } from './fixtures.types';
import { FIXTURE_NOW, FIXTURE_POSTS, LAUNCH_POST } from './posts';

/**
 * Sample people for the test fixtures, as in the mockups: every name, handle, bio and email is made up.
 * Only the launch post's counts are real.
 */

const nov26 = getFixturePostID(0);
const nov24 = getFixturePostID(1);
const launch = getFixturePostID(2);
const nov18 = getFixturePostID(3);
const nov14 = getFixturePostID(4);
const nov11 = getFixturePostID(5);

const NAMED: SamplePerson[] = [
  {
    name: 'Maya L.',
    handle: 'mayaops',
    bio: 'RevOps lead @northfold. Spreadsheets, plays and too much coffee.',
    website: '',
    role: 'gtm',
    followersCount: 4_100,
    email: 'maya@northfold.io',
    emailStatus: 'found',
    engagements: [
      {
        postID: launch,
        kind: 'reply',
        text: 'How do you version the plays? We break ours every quarter.',
        daysAgo: 1
      },
      { postID: nov24, kind: 'repost', text: '', daysAgo: 3 },
      { postID: nov18, kind: 'quote', text: 'Saving this for our Q1 planning.', daysAgo: 9 }
    ]
  },
  {
    name: 'Daniel Okafor',
    handle: 'dokafor',
    bio: 'GTM engineer. Building the outbound machine at Ledgerline.',
    website: 'https://ledgerline.com',
    role: 'gtm',
    followersCount: 2_300,
    email: 'daniel@ledgerline.com',
    emailStatus: 'found',
    engagements: [
      {
        postID: launch,
        kind: 'quote',
        text: 'We spend a day a week fixing outbound by hand. Trying this.',
        daysAgo: 2
      },
      { postID: nov26, kind: 'repost', text: '', daysAgo: 1 }
    ]
  },
  {
    name: 'sofia ✦ building',
    handle: 'sofiab',
    bio: 'CEO @patchworkai (YC). Support agents for small teams.',
    website: 'https://patchwork.ai',
    role: 'executive',
    followersCount: 8_900,
    email: '',
    emailStatus: 'notEligible',
    engagements: [
      {
        postID: launch,
        kind: 'reply',
        text: 'Hiring our first SDR next month, would love this before.',
        daysAgo: 2
      }
    ]
  },
  {
    name: 'Ravi | Sales',
    handle: 'ravimenon',
    bio: 'VP Sales. Quayside for RevOps teams.',
    website: 'https://quayside.co',
    role: 'gtm',
    followersCount: 1_700,
    email: 'ravi@quayside.co',
    emailStatus: 'found',
    engagements: [
      {
        postID: launch,
        kind: 'reply',
        text: 'Does this pick up quotes too or only replies?',
        daysAgo: 3
      },
      { postID: nov14, kind: 'repost', text: '', daysAgo: 12 }
    ]
  },
  {
    name: 'Lena Fischer',
    handle: 'lenagrowth',
    bio: 'Growth, B2B angel. Writing about pipeline.',
    website: '',
    role: 'executive',
    followersCount: 12_400,
    email: '',
    emailStatus: 'notFound',
    engagements: [
      {
        postID: launch,
        kind: 'quote',
        text: 'Comparing this with our enrichment stack.',
        daysAgo: 4
      }
    ]
  },
  {
    name: 'tomas',
    handle: 'talder',
    bio: 'Sales @northfold',
    website: '',
    role: 'gtm',
    followersCount: 640,
    email: '',
    emailStatus: 'notEligible',
    engagements: [{ postID: launch, kind: 'repost', text: '', daysAgo: 5 }]
  },
  {
    name: 'Priya Nair',
    handle: 'priyabuilds',
    bio: 'CEO @stackmint. Shipping in public.',
    website: 'https://stackmint.dev',
    role: 'executive',
    followersCount: 5_200,
    email: 'priya@stackmint.dev',
    emailStatus: 'found',
    engagements: [
      {
        postID: launch,
        kind: 'reply',
        text: 'This is exactly the number I wanted after our launch.',
        daysAgo: 6
      },
      {
        postID: nov11,
        kind: 'reply',
        text: 'Pricing came up in all three of ours too.',
        daysAgo: 15
      }
    ]
  },
  {
    name: 'jk ⚡',
    handle: 'jkerr',
    bio: 'Revenue systems. Opinions on CRMs.',
    website: '',
    role: 'gtm',
    followersCount: 980,
    email: '',
    emailStatus: 'notEligible',
    engagements: [{ postID: launch, kind: 'repost', text: '', daysAgo: 6 }]
  }
];

/** More sample people, to fill each post to its number of buyers. */
const PROFILES: SampleProfile[] = [
  ['Ines V.', 'inesv', 'RevOps analyst @northfold', '', 'gtm'],
  ['Jonas Prell', 'jprell', 'Head of Sales @northfold', '', 'gtm'],
  ['Kai W.', 'kaiwrites', 'Growth @northfold. Ex-agency.', '', 'gtm'],
  [
    'Hana Sato',
    'hanasato',
    'SDR lead. Outbound that reads like a person wrote it.',
    'https://ledgerline.com',
    'gtm'
  ],
  ['Marco Ruiz', 'marcoruiz', 'CEO @brightloop', '', 'executive'],
  ['Elif Aydin', 'elifa', 'Demand gen @northfold', '', 'gtm'],
  ['Owen Hart', 'owenhart', 'CEO at Gunwale Forms', 'https://gunwale.io', 'executive'],
  ['Nadia K.', 'nadiak', 'Marketing ops @harborline', '', 'gtm'],
  ['Theo Brandt', 'theob', 'Sales engineer @northfold', '', 'gtm'],
  ['Amara Diallo', 'amarad', 'VP Growth. Tidewell.', 'https://tidewell.app', 'gtm'],
  ['Felix Moreau', 'fmoreau', 'RevOps @northfold', '', 'gtm'],
  ['Grace Liu', 'graceliu', 'CEO, building for sales teams', '', 'executive'],
  ['Sam Okoro', 'samokoro', 'AE @harborline', '', 'gtm'],
  ['Clara Jensen', 'clarajensen', 'GTM engineer @northfold', '', 'gtm'],
  ['Rafael Costa', 'rafacosta', 'CEO. B2B data.', '', 'executive'],
  ['Mila Novak', 'milanovak', 'Head of RevOps', '', 'gtm'],
  ['Arjun Rao', 'arjunrao', 'Sales lead @brightloop', '', 'gtm'],
  ['Zoe Park', 'zoepark', 'Lifecycle and outbound', '', 'gtm'],
  ['Luca Bianchi', 'lucab', 'CTO @gunwaleforms', 'https://gunwale.io', 'executive'],
  ['Yara Haddad', 'yarah', 'GTM at a seed-stage startup', '', 'gtm'],
  ['Ben Adler', 'benadler', 'Revenue operations', '', 'gtm'],
  ['Iris Walsh', 'iriswalsh', 'CRO. Scaling sales teams.', '', 'executive'],
  ['Tariq S.', 'tariqs', 'Outbound @northfold', '', 'gtm'],
  ['Noor Ali', 'noorali', 'Partnerships and sales', '', 'gtm'],
  ['Emil Lund', 'emillund', 'Sales ops. Tidewell.', 'https://tidewell.app', 'gtm'],
  ['Hugo Petit', 'hugopetit', 'Owner, agency tools', '', 'executive'],
  ['Maren Holt', 'marenholt', 'Growth lead', '', 'gtm'],
  ['Diego Ramos', 'diegoramos', 'Head of Growth @harborline', '', 'gtm'],
  ['Freya Moss', 'freyamoss', 'BDR manager', '', 'gtm'],
  ['Ivan Petrov', 'ivanp', 'CEO. Sales analytics.', '', 'executive'],
  ['Lior Ben', 'liorben', 'GTM systems', '', 'gtm'],
  ['Ana Silva', 'anasilva', 'RevOps consultant to B2B teams', '', 'gtm'],
  ['Pavel N.', 'paveln', 'CEO, outbound infra', '', 'executive'],
  ['Rosa Vidal', 'rosavidal', 'Marketing @brightloop', '', 'gtm'],
  ['Kofi Mensah', 'kofim', 'Sales director', '', 'gtm'],
  ['Selin Oz', 'selinoz', 'Growth engineer', '', 'gtm'],
  ['Jae Kim', 'jaekim', 'CEO. Pipeline tools.', '', 'executive'],
  ['Ola Berg', 'olaberg', 'Head of Sales', '', 'gtm'],
  ['Nico Ferri', 'nicoferri', 'RevOps', '', 'gtm'],
  ['Leah Stone', 'leahstone', 'Demand gen lead', '', 'gtm'],
  ['Omar Farouk', 'omarf', 'COO @harborline', '', 'executive'],
  ['Cleo Martin', 'cleomartin', 'Sales enablement', '', 'gtm'],
  ['Vik Shah', 'vikshah', 'GTM engineer', '', 'gtm'],
  ['Hale Demir', 'haled', 'Head of Ops', '', 'gtm'],
  ['Rene Vogel', 'renevogel', 'CEO, B2B SaaS', '', 'executive'],
  ['Tess Moran', 'tessmoran', 'Account executive', '', 'gtm'],
  ['Abe Cohen', 'abecohen', 'Revenue lead', '', 'gtm'],
  ['June Ito', 'juneito', 'Sales and partnerships', '', 'gtm'],
  ['Pia Lang', 'pialang', 'Growth', '', 'gtm'],
  ['Max Hall', 'maxhall', 'Owner, data tools', '', 'executive'],
  ['Eva Ros', 'evaros', 'Outbound lead', '', 'gtm'],
  ['Dan Weiss', 'danweiss', 'CEO. Sales software.', '', 'executive']
];

const SAMPLE_TEXTS = [
  'Does it work with a team of three, or is it built for bigger teams?',
  'We do this by hand every Monday. Would love to stop.',
  'How does it handle replies that come in after the run?',
  'Sending this to our RevOps lead.',
  'What does it cost for a small team?',
  'This is the part of outbound nobody budgets for.',
  'Can it read quotes as well as replies?',
  'We tried building this in-house last year and gave up.'
];

/** Each sample address, for the few sample people with an email. */
const SAMPLE_EMAILS: Record<string, string> = {
  hanasato: 'hana@ledgerline.com',
  owenhart: 'owen@gunwale.io',
  amarad: 'amara@tidewell.app'
};

/** Fills every post to its number of buyers with sample people, some on more than one post. */
function fillPosts(): SamplePerson[] {
  const generated: SamplePerson[] = PROFILES.map(([name, handle, bio, website, role], index) => {
    const email = SAMPLE_EMAILS[handle];
    return {
      name,
      handle,
      bio,
      website,
      role,
      followersCount: 300 + ((index * 733) % 9_000),
      email: email !== undefined ? email : '',
      emailStatus: getSampleEmailStatus(email !== undefined, index),
      engagements: []
    };
  });
  const order: FixturePost[] = [
    LAUNCH_POST,
    ...FIXTURE_POSTS.filter((post) => post !== LAUNCH_POST)
  ];
  const cursor = { next: 0, text: 0 };
  for (const post of order) {
    const postID = post.card.postID;
    const namedCount = NAMED.filter((person) =>
      person.engagements.some((engagement) => engagement.postID === postID)
    ).length;
    const daysSincePost = Math.floor((FIXTURE_NOW - Date.parse(post.card.createdAt)) / 86_400_000);
    const slots = Array.from({ length: post.breakdown.couldBuy - namedCount }, (_, slot) => slot);
    for (const slot of slots) {
      const person = generated[cursor.next % generated.length];
      cursor.next += 1;
      if (person === undefined) continue;
      const isRepost = slot % 3 === 2;
      const sampleText = SAMPLE_TEXTS[cursor.text % SAMPLE_TEXTS.length];
      const text = isRepost === true || sampleText === undefined ? '' : sampleText;
      if (isRepost === false) cursor.text += 1;
      person.engagements.push({
        postID,
        kind: getSampleKind(slot),
        text,
        daysAgo: Math.max(0, daysSincePost - (slot % 3))
      });
    }
  }
  return generated.filter((person) => person.engagements.length > 0);
}

const SAMPLE_PEOPLE = [...NAMED, ...fillPosts()];

function getSampleEmailStatus(hasEmail: boolean, index: number): EmailStatus {
  if (hasEmail === true) return 'found';
  return index % 4 === 0 ? 'notFound' : 'notEligible';
}

/** Every third sample engagement is a repost, and a few of the rest are quotes. */
function getSampleKind(slot: number): EngagementKind {
  if (slot % 3 === 2) return 'repost';
  return slot % 4 === 1 ? 'quote' : 'reply';
}

function toJudgedPerson(person: SamplePerson, postID: string, index: number): JudgedPerson {
  const engagements = person.engagements
    .filter((engagement) => engagement.postID === postID)
    .map((engagement) => ({
      kind: engagement.kind,
      postID: '',
      text: engagement.text,
      at: new Date(FIXTURE_NOW - engagement.daysAgo * 86_400_000).toISOString()
    }));
  const hasText = engagements.some((engagement) => engagement.text !== '');
  return {
    handle: person.handle,
    name: person.name,
    bio: person.bio,
    title: getTitle(person.bio),
    company: extractCompany(person.bio, person.website),
    website: person.website,
    profileImageURL: '',
    followersCount: person.followersCount,
    engagements,
    judgement: {
      role: person.role,
      roleConfidence: 0.8,
      buyerScore: 0.95 - (index % 6) * 0.04,
      genuineInterest: hasText === true ? 0.8 : 0.2
    },
    promoter: {
      wasChecked: true,
      isSetAside: false,
      reason: '',
      originalPostCount: 14,
      repostCount: 6,
      launchesBoostedThisWeek: 0
    },
    isBuyer: true,
    email: person.email,
    emailStatus: person.emailStatus,
    phone: '',
    phoneStatus: 'notLooked'
  };
}

/** The blurred rows of the launch answer, word for word from the mockup. */
const LAUNCH_PREVIEWS: BuyerPreview[] = [
  { role: 'RevOps lead', kind: 'reply', said: 'Asked how to version plays without breaking them' },
  { role: 'GTM engineer', kind: 'quote', said: 'Says the team loses a day a week fixing outbound' },
  { role: 'CEO, YC', kind: 'reply', said: 'Hiring a first SDR next month' },
  { role: 'VP Sales', kind: 'reply', said: 'Asked whether quotes are counted too' },
  { role: 'Growth, B2B angel', kind: 'quote', said: 'Comparing it with their enrichment stack' },
  { role: 'CEO', kind: 'reply', said: 'Wanted this number after their own launch' }
];

/** One fixture post read in full: its counts, and the sample buyers who engaged with it. */
export function buildFixtureAnalysis(post: FixturePost): PostAnalysis {
  const postID = post.card.postID;
  const people = SAMPLE_PEOPLE.filter((person) =>
    person.engagements.some((engagement) => engagement.postID === postID)
  ).map((person, index) => toJudgedPerson(person, postID, index));
  return {
    post: post.card,
    counts: {
      reposts: post.card.repostCount,
      replies: post.card.replyCount,
      quotes: post.card.quoteCount,
      engaged:
        post.breakdown.couldBuy +
        post.breakdown.creators +
        post.breakdown.engineers +
        post.breakdown.botsAndPromoters +
        post.breakdown.others,
      people:
        post.breakdown.couldBuy +
        post.breakdown.creators +
        post.breakdown.engineers +
        post.breakdown.botsAndPromoters +
        post.breakdown.others
    },
    breakdown: post.breakdown,
    previews: postID === LAUNCH_POST.card.postID ? LAUNCH_PREVIEWS : [],
    sellsTo: post.sellsTo,
    judgedAt: new Date(Date.parse(post.card.createdAt) + 3_600_000).toISOString(),
    people,
    creditsUsed: 0
  };
}

/** The id of a fixture post, newest first: the people below engage with these six. */
function getFixturePostID(index: number): string {
  const post = FIXTURE_POSTS[index];
  if (post === undefined) throw new RangeError(`There is no fixture post ${index}.`);
  return post.card.postID;
}
