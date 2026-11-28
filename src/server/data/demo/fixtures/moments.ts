import type { MomentSlug } from '../../../../types';

export const eventSummaries: Record<MomentSlug, string[]> = {
  'fan-changed-jobs': ['A past customer of yours joined the team'],
  'raised-money': ['Raised a new funding round', 'Announced fresh funding to grow sales'],
  hiring: ['Opened a role for a Sales Operations Manager', 'Is hiring two growth roles'],
  'posted-about-problem': [
    'Their VP Sales posted about keeping customer data clean',
    'Their CEO posted that they are doubling the sales team'
  ],
  'started-using-tool': ['Started using a data warehouse', 'Started using a new CRM']
};

export const sourceLabels: Record<MomentSlug, string> = {
  'fan-changed-jobs': 'See the announcement on LinkedIn',
  'raised-money': 'Read the funding announcement',
  hiring: 'See the job post',
  'posted-about-problem': 'See the post on LinkedIn',
  'started-using-tool': 'See where this came from'
};
