import type { MomentSlug } from './common';

type FitTextField = 'industry' | 'location';

export type FitTextRule = {
  ruleID: string;
  field: FitTextField;
  values: string[];
  points: number;
};

export type FitEmployeeCountRule = {
  ruleID: string;
  field: 'employeeCount';
  minimum: number | null;
  maximum: number | null;
  points: number;
};

export type FitCRMRule = {
  ruleID: string;
  field: 'isInCRM';
  points: number;
};

export type FitRule = FitTextRule | FitEmployeeCountRule | FitCRMRule;

export type ScoreRanges = {
  excellent: number;
  good: number;
  fair: number;
};

export type OrganizationScoreSettings = {
  behaviorWeightPercent: number;
  windowDays: number;
  momentPoints: Record<MomentSlug, number>;
  newContactPoints: number;
  contactGrowth: { thresholdPercent: number; points: number };
  notUseful: { days: number; points: number };
  fitRules: FitRule[];
  ranges: ScoreRanges;
};

export type TitleRule = {
  ruleID: string;
  keywords: string[];
  points: number;
};

export type LeadScoreSettings = {
  windowDays: number;
  momentPoints: Record<MomentSlug, number>;
  newToCompanyPoints: number;
  organizationPoints: number;
  titleRules: TitleRule[];
  ranges: ScoreRanges;
};

export type ScoreInputs = {
  scoreSettings: OrganizationScoreSettings;
  leadScoreSettings: LeadScoreSettings;
  moments: Record<MomentSlug, boolean>;
};

export type RankNames = {
  factorsTable: string;
  totalsTable: string;
  scoresTable: string;
  idColumn: string;
  pointsColumn: string;
  rankedColumn: string;
  factorSlugsColumn: string;
};

export type ScoreFactor = {
  slug: string;
  pointsSQL: string;
};
