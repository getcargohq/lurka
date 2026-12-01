import type { Role, RoleDefinition } from '../types';

/** In the order the breakdown lists them when counts tie. */
export const ROLE_DEFINITIONS: RoleDefinition[] = [
  {
    role: 'creator',
    option: 'Creator',
    description:
      'Content creator, influencer, ghostwriter, newsletter or growth persona posting for reach.',
    groupLabel: 'Creators'
  },
  {
    role: 'executive',
    option: 'B2B owner or exec',
    description: 'Started, owns or leads a software or B2B company: CEO, owner or exec.',
    groupLabel: 'B2B execs'
  },
  {
    role: 'gtm',
    option: 'GTM or RevOps',
    description: 'Works in sales, revops, growth, marketing or GTM engineering.',
    groupLabel: 'GTM and RevOps'
  },
  {
    role: 'engineer',
    option: 'Engineer',
    description: 'Software engineer not in GTM.',
    groupLabel: 'Engineers'
  },
  {
    role: 'bot',
    option: 'Bot or spam',
    description: 'Automated, spammy or engagement-farming account.',
    groupLabel: 'Bots'
  },
  {
    role: 'agency',
    option: 'Agency or consultant',
    description: 'Runs or works at a GTM, lead-gen or marketing agency.',
    groupLabel: 'Agencies'
  },
  {
    role: 'personal',
    option: 'Personal or empty profile',
    description:
      'A real person whose profile says nothing about work: empty, personal or a fan account.',
    groupLabel: 'Personal profiles'
  },
  {
    role: 'company',
    option: 'Company or brand account',
    description: 'Posts as a company, product or brand, not as one person.',
    groupLabel: 'Company accounts'
  },
  {
    role: 'unrelated',
    option: 'Crypto or unrelated',
    description: 'Crypto, web3, trading or unrelated.',
    groupLabel: 'Other'
  }
];

export function findRoleByOption(option: string): Role | null {
  const found = ROLE_DEFINITIONS.find(
    (definition) => definition.option.toLowerCase() === option.trim().toLowerCase()
  );
  return found !== undefined ? found.role : null;
}

export function getRoleOption(role: Role): string {
  const found = ROLE_DEFINITIONS.find((definition) => definition.role === role);
  return found !== undefined ? found.option : role;
}

export function getRoleGroupLabel(role: Role): string {
  const found = ROLE_DEFINITIONS.find((definition) => definition.role === role);
  return found !== undefined ? found.groupLabel : role;
}

/** Job words: a title made of them names a job, never a company. */
export const ROLE_WORDS = [
  'account',
  'advisor',
  'angel',
  'b2b',
  'bdr',
  'ceo',
  'cfo',
  'chief',
  'co',
  'coo',
  'cro',
  'cto',
  'demand',
  'designer',
  'developer',
  'director',
  'engineer',
  'engineering',
  'executive',
  'gen',
  'gtm',
  'growth',
  'head',
  'lead',
  'leader',
  'manager',
  'marketer',
  'marketing',
  'ops',
  'operations',
  'owner',
  'partner',
  'partnerships',
  'president',
  'product',
  'revenue',
  'revops',
  'sales',
  'sdr',
  'senior',
  'svp',
  'vp',
  'yc'
];

/** Words that join job words in a title: "Head of Growth", "Sales and Marketing". */
export const ROLE_JOIN_WORDS = ['of', 'and'];
