import { describe, expect, it } from 'vitest';
import { pickCrmSlug } from '../infra/crmSources';

describe('picking the CRM', () => {
  it('uses the connected CRM when the variable is not set', () => {
    expect(pickCrmSlug(undefined, ['slack', 'hubspot'])).toBe('hubspot');
    expect(pickCrmSlug('', ['salesforce'])).toBe('salesforce');
  });

  it('lets the variable win', () => {
    expect(pickCrmSlug('salesforce', ['hubspot'])).toBe('salesforce');
  });

  it('asks to choose when both are connected', () => {
    expect(() => pickCrmSlug(undefined, ['hubspot', 'salesforce'])).toThrow('TILTLY_CRM');
  });

  it('defines no CRM sync when none is connected or the workspace is unknown', () => {
    expect(pickCrmSlug(undefined, ['slack'])).toBeNull();
    expect(pickCrmSlug(undefined, null)).toBeNull();
  });
});
