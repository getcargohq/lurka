import { describe, expect, it } from 'vitest';
import { defaultOrganizationScoreSettings, readOrganizationScoreSettings } from './scores';

describe('readOrganizationScoreSettings', () => {
  it('uses the default rules when nothing is stored yet', () => {
    expect(readOrganizationScoreSettings({})).toEqual(defaultOrganizationScoreSettings);
  });

  it('keeps a stored change and fills the rest from the defaults', () => {
    const settings = readOrganizationScoreSettings({ behaviorWeightPercent: 50 });

    expect(settings.behaviorWeightPercent).toBe(50);
    expect(settings.ranges).toEqual({ excellent: 90, good: 70, fair: 40 });
    expect(settings.momentPoints['raised-money']).toBe(10);
  });

  it('falls back to the defaults when stored ranges overlap', () => {
    const settings = readOrganizationScoreSettings({
      ranges: { excellent: 60, good: 70, fair: 40 }
    });

    expect(settings).toEqual(defaultOrganizationScoreSettings);
  });

  it('falls back to the defaults when points leave the -10 to 10 scale', () => {
    const settings = readOrganizationScoreSettings({
      newContactPoints: 25
    });

    expect(settings).toEqual(defaultOrganizationScoreSettings);
  });

  it('falls back to the defaults when two fit rules share an ID', () => {
    const settings = readOrganizationScoreSettings({
      fitRules: [
        { ruleID: 'size', field: 'employeeCount', minimum: 50, maximum: null, points: 4 },
        { ruleID: 'size', field: 'isInCRM', points: 5 }
      ]
    });

    expect(settings).toEqual(defaultOrganizationScoreSettings);
  });
});
