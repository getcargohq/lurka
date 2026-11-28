import type { Api } from '@cargo-ai/api';
import { describe, expect, it, vi } from 'vitest';
import { loadOwnerNames, parseOwnerNames } from './ownerNames';

describe('parseOwnerNames', () => {
  it('keeps the name and drops the email in brackets', () => {
    const ownerNames = parseOwnerNames([
      { value: '104', label: 'Sam Okafor (sam.okafor@example.com)' },
      { value: '105', label: 'Ana Ruiz' }
    ]);

    expect([...ownerNames]).toEqual([
      ['104', 'Sam Okafor'],
      ['105', 'Ana Ruiz']
    ]);
  });
});

describe('loadOwnerNames', () => {
  it('asks the CRM connector for its users and reuses the answer', async () => {
    const autocomplete = vi.fn(async () => ({
      results: [{ value: '104', label: 'Ana Ruiz (ana@example.com)' }]
    }));
    const api = {
      connection: {
        connector: {
          list: async () => ({
            connectors: [
              { uuid: 'slack-uuid', integrationSlug: 'slack' },
              { uuid: 'crm-uuid', integrationSlug: 'hubspot' }
            ]
          }),
          autocomplete
        }
      }
    } as unknown as Api;

    const first = await loadOwnerNames(api, 1_000_000);
    const second = await loadOwnerNames(api, 1_000_001);

    expect(first.get('104')).toBe('Ana Ruiz');
    expect(second).toBe(first);
    expect(autocomplete).toHaveBeenCalledTimes(1);
    expect(autocomplete).toHaveBeenCalledWith({
      connectorUuid: 'crm-uuid',
      slug: 'listUsers',
      params: {}
    });
  });
});
