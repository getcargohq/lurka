import type { ScoreBand } from '../types';

export const scoreBands: ScoreBand[] = ['Excellent', 'Good', 'Fair', 'Not a fit'];

export const scoreFactorLabels: Record<string, string> = {
  'fan-changed-jobs': 'Changed jobs',
  'raised-money': 'Company raised money',
  hiring: 'Company is hiring',
  'posted-about-problem': 'Posted about the problem',
  'started-using-tool': 'Started using a tool',
  'new-to-company': 'New to the company',
  'organization-score': 'Strong company score',
  'new-contacts': 'New contacts',
  'contact-growth': 'Contact growth',
  'not-useful': 'Marked not useful',
  'fit:in-crm': 'In your CRM'
};

export const scoreFactorPrefixLabels: Record<string, string> = {
  title: 'Title fits',
  fit: 'Fits your rules'
};
