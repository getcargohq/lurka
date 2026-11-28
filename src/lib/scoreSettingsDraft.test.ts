import { describe, expect, it } from 'vitest';
import { findScoreSettingsProblem, haveScoreSettingsChanged } from './scoreSettingsDraft';
import { defaultScoreSettings } from './scores';

const organization = defaultScoreSettings.organization;
const lead = defaultScoreSettings.lead;

describe('findScoreSettingsProblem', () => {
  it('accepts the default settings', () => {
    expect(findScoreSettingsProblem(defaultScoreSettings)).toBeNull();
  });

  it('explains each mistake a person can make in the form', () => {
    const withOrganization = (changes: Partial<typeof organization>) =>
      findScoreSettingsProblem({ lead, organization: { ...organization, ...changes } });

    expect(withOrganization({ newContactPoints: Number.NaN })).toBe('Points go from -10 to 10.');
    expect(withOrganization({ newContactPoints: 12 })).toBe('Points go from -10 to 10.');
    expect(withOrganization({ ranges: { excellent: 60, good: 70, fair: 40 } })).toBe(
      'Excellent must start above Good, and Good above Fair.'
    );
    expect(withOrganization({ ranges: { excellent: 120, good: 70, fair: 40 } })).toBe(
      'Use a whole number from 0 to 100.'
    );
    expect(withOrganization({ notUseful: { days: 30, points: 4 } })).toBe(
      'Marked not useful can only take points off.'
    );
    expect(
      withOrganization({
        fitRules: [{ ruleID: 'industry-1', field: 'industry', values: [], points: 5 }]
      })
    ).toBe('Add at least one value to each fit rule.');
    expect(
      findScoreSettingsProblem({
        organization,
        lead: { ...lead, titleRules: [{ ruleID: 'title-1', keywords: [], points: 5 }] }
      })
    ).toBe('Add at least one word to each title rule.');
  });
});

describe('haveScoreSettingsChanged', () => {
  it('treats settings saved back in another key order or with trimmed words as unchanged', () => {
    const draft = {
      organization: {
        ...organization,
        momentPoints: {
          'fan-changed-jobs': 10,
          'raised-money': 10,
          hiring: 8,
          'posted-about-problem': 6,
          'started-using-tool': 8
        }
      },
      lead: { ...lead, titleRules: [{ ruleID: 'vp', keywords: [' vp '], points: 4 }] }
    };
    const saved = {
      lead: { ...lead, titleRules: [{ points: 4, keywords: ['vp'], ruleID: 'vp' }] },
      organization
    };

    expect(haveScoreSettingsChanged(saved, draft)).toBe(false);
  });

  it('notices a change and ignores an untouched copy', () => {
    expect(
      haveScoreSettingsChanged(defaultScoreSettings, structuredClone(defaultScoreSettings))
    ).toBe(false);
    expect(
      haveScoreSettingsChanged(defaultScoreSettings, {
        lead,
        organization: { ...organization, behaviorWeightPercent: 50 }
      })
    ).toBe(true);
  });
});
