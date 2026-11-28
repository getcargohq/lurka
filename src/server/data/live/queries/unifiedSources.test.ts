import { describe, expect, it } from 'vitest';
import { withUnifiedSources } from './unifiedSources';

describe('withUnifiedSources', () => {
  it('leaves a query that does not read companies as it is', () => {
    const query = 'SELECT * FROM object.tiltly_feed_events';
    expect(withUnifiedSources(query)).toBe(query);
  });

  it('adds the companies source, joined to what the team did with each company', () => {
    const query = withUnifiedSources('SELECT COUNT(*) AS total_count FROM signal_companies');
    expect(query).toMatch(/^WITH signal_companies AS \(SELECT feed\.\*, /);
    expect(query).toContain('FROM object.tiltly_feed_companies AS feed');
    expect(query).toContain('LEFT JOIN object.tiltly_company_state AS state');
    expect(query).toContain('COALESCE(state.is_saved, FALSE) AS is_saved');
  });

  it('joins a query that already has its own CTEs', () => {
    const query = withUnifiedSources('WITH stats AS (SELECT 1) SELECT * FROM signal_companies');
    expect(query).toMatch(/^WITH signal_companies AS \(.+\),\nstats AS \(SELECT 1\)/s);
  });

  it('costs little of the 10,000 characters Cargo accepts per query', () => {
    const added = withUnifiedSources('SELECT 1 FROM signal_companies').length;
    expect(added).toBeLessThan(700);
  });
});
