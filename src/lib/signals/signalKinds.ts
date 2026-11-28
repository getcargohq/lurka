import type { CompanySize, FundingStage, SignalKind, SignalKindInfo } from '../../types';

/** The Cargo Signals extractors the app builds on, with their credit prices. */
export const signalKindInfo: Record<SignalKind, SignalKindInfo> = {
  fundraising: {
    kind: 'fundraising',
    extractorSlug: 'listenFundraising',
    moment: 'raised-money',
    title: 'Funding',
    description: 'Companies that just announced a raise.',
    canWatch: true,
    creditsPerLead: { market: 2, watchlist: 2 },
    fields: ['fundingStages', 'companySizes'],
    requiredField: null
  },
  jobOffers: {
    kind: 'jobOffers',
    extractorSlug: 'listenJobOffers',
    moment: 'hiring',
    title: 'Job posts',
    description: 'Companies hiring for the roles you help with.',
    canWatch: true,
    creditsPerLead: { market: 2, watchlist: 2 },
    fields: ['jobTitles', 'companySizes'],
    requiredField: 'jobTitles'
  },
  jobChanges: {
    kind: 'jobChanges',
    extractorSlug: 'listenJobChanges',
    moment: 'fan-changed-jobs',
    title: 'Job changes',
    description: 'People starting a new role, anywhere or among your contacts.',
    canWatch: true,
    creditsPerLead: { market: 2, watchlist: 1 },
    fields: ['jobTitles', 'companySizes'],
    requiredField: null
  },
  socialMentions: {
    kind: 'socialMentions',
    extractorSlug: 'listenSocialMentions',
    moment: 'posted-about-problem',
    title: 'Posts',
    description: 'LinkedIn posts that mention your keywords.',
    canWatch: false,
    creditsPerLead: { market: 1, watchlist: 1 },
    fields: ['keywords', 'companySizes'],
    requiredField: 'keywords'
  },
  techAdoption: {
    kind: 'techAdoption',
    extractorSlug: 'listenTechAdoption',
    moment: 'started-using-tool',
    title: 'New tools',
    description: 'Companies that start using a tool you work with.',
    canWatch: false,
    creditsPerLead: { market: 12, watchlist: 12 },
    fields: ['tool', 'companySizes'],
    requiredField: 'tool'
  }
};

export const signalKindSlugs = [
  'fundraising',
  'jobOffers',
  'jobChanges',
  'socialMentions',
  'techAdoption'
] as const satisfies readonly SignalKind[];

export const signalKinds: SignalKindInfo[] = signalKindSlugs.map((kind) => signalKindInfo[kind]);

export const companySizes = [
  '1-10',
  '11-50',
  '51-200',
  '201-500',
  '501-1000',
  '1001-5000',
  '5001-10000',
  '10001+'
] as const satisfies readonly CompanySize[];

export const fundingStages = [
  'pre_seed',
  'seed',
  'series_a',
  'series_b',
  'series_c'
] as const satisfies readonly FundingStage[];

export const fundingStageLabels: Record<FundingStage, string> = {
  pre_seed: 'Pre-seed',
  seed: 'Seed',
  series_a: 'Series A',
  series_b: 'Series B',
  series_c: 'Series C'
};

export const dailyLeadLimitMax = 200;

export function findSignalKindByExtractor(extractorSlug: string): SignalKindInfo | undefined {
  return signalKinds.find((candidate) => candidate.extractorSlug === extractorSlug);
}
