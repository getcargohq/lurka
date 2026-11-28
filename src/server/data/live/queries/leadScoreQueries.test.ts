import { describe, expect, it } from 'vitest';
import { defaultLeadScoreSettings } from '../../../../lib/scores';
import type { LeadScoreSettings, MomentSlug } from '../../../../types';
import { buildLeadScoreTables } from './leadScoreQueries';

const now = new Date('2026-11-20T00:00:00.000Z');

const moments: Record<MomentSlug, boolean> = {
  'fan-changed-jobs': true,
  'raised-money': true,
  hiring: false,
  'posted-about-problem': true,
  'started-using-tool': false
};

function buildQuery(changes: Partial<LeadScoreSettings> = {}): string {
  return buildLeadScoreTables({ ...defaultLeadScoreSettings, ...changes }, moments, now);
}

describe('buildLeadScoreTables', () => {
  it('counts only switched-on moments tied to a contact, inside the scoring window', () => {
    const query = buildQuery({ windowDays: 30 });

    expect(query).toContain("COUNTIF(moment_slug = 'fan-changed-jobs') AS fan_changed_jobs_count");
    expect(query).toContain(
      "COUNTIF(moment_slug = 'posted-about-problem') AS posted_about_problem_count"
    );
    expect(query).not.toContain("'hiring'");
    expect(query).not.toContain("'started-using-tool'");
    expect(query).toContain(
      "WHERE contact_id IS NOT NULL AND occurred_at >= TIMESTAMP('2026-10-21T00:00:00.000Z')"
    );
  });

  it('drops a moment worth zero points', () => {
    const query = buildQuery({
      momentPoints: { ...defaultLeadScoreSettings.momentPoints, 'raised-money': 0 }
    });

    expect(query).not.toContain("'raised-money'");
  });

  it('multiplies moment points by how often the contact did it', () => {
    expect(buildQuery()).toContain(
      "STRUCT('fan-changed-jobs' AS slug, CAST(10 * COALESCE(event_counts.fan_changed_jobs_count, 0) AS FLOAT64) AS points)"
    );
  });

  it('gives points to contacts who joined their company inside the window', () => {
    expect(buildQuery({ newToCompanyPoints: 6 })).toContain(
      "IF(contacts.joined_organization_at >= TIMESTAMP('2026-08-22T00:00:00.000Z'), 6, 0)"
    );
  });

  it('scales the company score into lead points, with unscored companies worth nothing', () => {
    const query = buildQuery({ organizationPoints: 10 });

    expect(query).toContain('10 * COALESCE(organizations.ranked_score, 0) / 100');
    expect(query).toContain(
      'LEFT JOIN scored_organizations AS organizations\n    ON organizations.id = contacts.account_id'
    );
  });

  it('matches any title keyword without case and keeps quotes inside the literal', () => {
    const query = buildQuery({
      titleRules: [{ ruleID: 'leaders', keywords: [' VP ', "Head of Ops'"], points: 4 }]
    });

    expect(query).toContain(
      "IF((STRPOS(LOWER(COALESCE(contacts.title, '')), 'vp') > 0 OR STRPOS(LOWER(COALESCE(contacts.title, '')), 'head of ops\\'') > 0), 4, 0)"
    );
    expect(query).toContain("STRUCT('title:leaders' AS slug");
  });

  it('keeps an imported lead score until the contact has an event after the import', () => {
    const query = buildQuery();

    expect(query).toContain('NULLIF(contacts.lead_score, 0) AS imported_score');
    expect(query).toContain(
      [
        'NULLIF(contacts.lead_score, 0) IS NOT NULL',
        'contacts.lead_score_imported_at IS NOT NULL',
        'COALESCE(latest_events.latest_event_added_at < contacts.lead_score_imported_at, TRUE) AS holds_imported_score'
      ].join('\n      AND ')
    );
    expect(query).toContain('MAX(_emitted_at) AS latest_event_added_at');
    expect(query).toContain(
      'LEFT JOIN lead_latest_events AS latest_events\n    ON latest_events.contact_id = contacts.id'
    );
    expect(query).toContain('contacts.lead_score_imported_at IS NULL AS is_import_time_missing');
    expect(query).toMatch(
      /IF\(holds_imported_score, CAST\(ROUND\(imported_score\) AS INT64\), IF\(lead_points > 0, CAST\(ROUND\(100 \* .+\) AS INT64\), IF\(is_import_time_missing, CAST\(ROUND\(imported_score\) AS INT64\), NULL\)\)\) AS lead_ranked_score/
    );
  });

  it('ranks contacts in their own tables so they never clash with company scores', () => {
    const query = buildQuery();

    expect(query).toContain('lead_totals AS (');
    expect(query).toContain('lead_scores AS (');
    expect(query).toContain('AS lead_factor_slugs');
    expect(query).not.toContain('organization_scores AS (');
  });
});
