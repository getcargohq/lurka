import type { Api } from '@cargo-ai/api';
import { describe, expect, it } from 'vitest';
import { countFoundCompanies } from './foundCompanies';

const api = {
  storage: {
    model: {
      all: async () => ({
        models: [
          { slug: 'tiltly_signal_fundraising_a1b2c3', datasetUuid: 'signals' },
          { slug: 'tiltly_signal_job_offers_d4e5f6', datasetUuid: 'signals' },
          { slug: 'tiltly_organizations', datasetUuid: 'native' }
        ]
      })
    },
    dataset: {
      all: async () => ({
        datasets: [
          { uuid: 'signals', slug: 'cargo_signals' },
          { uuid: 'native', slug: 'object' }
        ]
      })
    }
  }
} as unknown as Api;

describe('the companies signals found', () => {
  it('counts each company once across the signal models, leaving out the placeholder row', async () => {
    const queries: string[] = [];
    const count = await countFoundCompanies(api, async (query) => {
      queries.push(query);
      return [{ company_count: 4 }];
    });

    expect(count).toBe(4);
    expect(queries).toHaveLength(1);
    expect(queries[0]).toContain('COUNT(DISTINCT company_domain)');
    expect(queries[0]).toContain('FROM cargo_signals.tiltly_signal_fundraising_a1b2c3');
    expect(queries[0]).toContain('UNION ALL');
    expect(queries[0]).toContain("id != 'sample-lead-id'");
  });

  it('runs no query when the workspace has no signal', async () => {
    const queries: string[] = [];
    const emptyApi = {
      storage: {
        model: { all: async () => ({ models: [] }) },
        dataset: { all: async () => ({ datasets: [] }) }
      }
    } as unknown as Api;

    expect(
      await countFoundCompanies(emptyApi, async (query) => {
        queries.push(query);
        return [];
      })
    ).toBe(0);
    expect(queries).toHaveLength(0);
  });
});
