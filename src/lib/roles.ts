import type { Role } from '../types';

type RoleDefinition = {
  role: Role;
  /** The option Jev picks, exactly as asked. */
  option: string;
  description: string;
  /** How the breakdown names the group. */
  groupLabel: string;
};

/** In the order the breakdown lists them when counts tie. */
export const roleDefinitions: RoleDefinition[] = [
  {
    role: 'creator',
    option: 'Creator',
    description:
      'Content creator, influencer, ghostwriter, newsletter or growth persona posting for reach.',
    groupLabel: 'Creators'
  },
  {
    role: 'founder',
    option: 'B2B founder or exec',
    description: 'Founder, CEO or exec of a software or B2B company.',
    groupLabel: 'B2B founders'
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
    description: 'Automated, spammy, empty or engagement-farming.',
    groupLabel: 'Bots'
  },
  {
    role: 'agency',
    option: 'Agency or consultant',
    description: 'Runs or works at a GTM, lead-gen or marketing agency.',
    groupLabel: 'Agencies'
  },
  {
    role: 'unrelated',
    option: 'Crypto or unrelated',
    description: 'Crypto, web3, trading or unrelated.',
    groupLabel: 'Other'
  }
];

export function findRoleByOption(option: string): Role | null {
  const found = roleDefinitions.find(
    (definition) => definition.option.toLowerCase() === option.trim().toLowerCase()
  );
  return found !== undefined ? found.role : null;
}

export function readRoleOption(role: Role): string {
  const found = roleDefinitions.find((definition) => definition.role === role);
  return found !== undefined ? found.option : role;
}

export function readRoleGroupLabel(role: Role): string {
  const found = roleDefinitions.find((definition) => definition.role === role);
  return found !== undefined ? found.groupLabel : role;
}
