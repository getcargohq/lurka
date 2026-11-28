import type { LeadScoreSettings, OrganizationScoreSettings, ScoreSettings } from '../types';
import { defaultScoreRanges } from './scoreBands';
import { leadScoreSettings, organizationScoreSettings } from './scoreValidators';

export const defaultOrganizationScoreSettings: OrganizationScoreSettings = {
  behaviorWeightPercent: 70,
  windowDays: 90,
  momentPoints: {
    'raised-money': 10,
    'fan-changed-jobs': 10,
    hiring: 8,
    'started-using-tool': 8,
    'posted-about-problem': 6
  },
  newContactPoints: 3,
  contactGrowth: { thresholdPercent: 20, points: 6 },
  notUseful: { days: 30, points: -10 },
  fitRules: [{ ruleID: 'in-crm', field: 'isInCRM', points: 5 }],
  ranges: defaultScoreRanges
};

export const defaultLeadScoreSettings: LeadScoreSettings = {
  windowDays: 90,
  momentPoints: {
    'fan-changed-jobs': 10,
    'posted-about-problem': 8,
    'started-using-tool': 8,
    'raised-money': 2,
    hiring: 2
  },
  newToCompanyPoints: 6,
  organizationPoints: 10,
  titleRules: [],
  ranges: defaultScoreRanges
};

export function readOrganizationScoreSettings(
  stored: Record<string, unknown>
): OrganizationScoreSettings {
  const parsed = organizationScoreSettings.safeParse({
    ...defaultOrganizationScoreSettings,
    ...stored
  });
  return parsed.success === true ? parsed.data : defaultOrganizationScoreSettings;
}

export function readLeadScoreSettings(stored: Record<string, unknown>): LeadScoreSettings {
  const parsed = leadScoreSettings.safeParse({ ...defaultLeadScoreSettings, ...stored });
  return parsed.success === true ? parsed.data : defaultLeadScoreSettings;
}

export const defaultScoreSettings: ScoreSettings = {
  organization: defaultOrganizationScoreSettings,
  lead: defaultLeadScoreSettings
};
