import { describe, expect, it } from 'vitest';
import { defaultLeadScoreSettings, defaultOrganizationScoreSettings } from '../../../../lib/scores';
import type { MomentSlug, OrganizationScoreSettings } from '../../../../types';
import { buildScoredOrganizations } from '../scores/scoredOrganizations';

const now = new Date('2026-11-20T00:00:00.000Z');

const allMoments: Record<MomentSlug, boolean> = {
  'fan-changed-jobs': true,
  'raised-money': true,
  hiring: true,
  'posted-about-problem': false,
  'started-using-tool': false
};

function buildQuery(changes: Partial<OrganizationScoreSettings> = {}): string {
  return buildScoredOrganizations(
    {
      scoreSettings: { ...defaultOrganizationScoreSettings, ...changes },
      leadScoreSettings: defaultLeadScoreSettings,
      moments: allMoments
    },
    now
  );
}

describe('buildScoredOrganizations', () => {
  it('counts only the moments that are switched on and worth points', () => {
    const query = buildQuery({
      momentPoints: { ...defaultOrganizationScoreSettings.momentPoints, hiring: 0 }
    });

    expect(query).toContain("COUNTIF(moment_slug = 'raised-money') AS raised_money_count");
    expect(query).toContain("COUNTIF(moment_slug = 'fan-changed-jobs') AS fan_changed_jobs_count");
    expect(query).not.toContain("'hiring'");
    expect(query).not.toContain("'posted-about-problem'");
  });

  it('counts events from the scoring window only', () => {
    expect(buildQuery({ windowDays: 30 })).toContain(
      "WHERE occurred_at >= TIMESTAMP('2026-10-21T00:00:00.000Z')"
    );
  });

  it('splits points between behavior and fit by the weight setting', () => {
    const query = buildQuery({ behaviorWeightPercent: 60 });

    expect(query).toContain('10 * 60 / 100 * COALESCE(event_counts.raised_money_count, 0)');
    expect(query).toContain('3 * 60 / 100 * organizations.new_contact_count');
    expect(query).toContain('IF(organizations.contact_growth_percent >= 20, 6 * 60 / 100, 0)');
    expect(query).toContain('IF(organizations.is_in_crm = TRUE, 5 * 40 / 100, 0)');
  });

  it('matches fit values without case and keeps quotes inside the literal', () => {
    const query = buildQuery({
      fitRules: [
        { ruleID: 'industry', field: 'industry', values: [" O'Reilly Media ", 'SaaS'], points: 7 }
      ]
    });

    expect(query).toContain(
      "IF(LOWER(COALESCE(organizations.industry, '')) IN ('o\\'reilly media', 'saas'), 7 * 30 / 100, 0)"
    );
    expect(query).toContain("STRUCT('fit:industry' AS slug");
  });

  it('turns employee count limits into an inclusive range', () => {
    const query = buildQuery({
      fitRules: [
        { ruleID: 'size', field: 'employeeCount', minimum: 50, maximum: 500, points: 4 },
        { ruleID: 'big', field: 'employeeCount', minimum: 1000, maximum: null, points: 2 }
      ]
    });

    expect(query).toContain(
      'IF(organizations.number_of_employees >= 50 AND organizations.number_of_employees <= 500, 4 * 30 / 100, 0)'
    );
    expect(query).toContain('IF(organizations.number_of_employees >= 1000, 2 * 30 / 100, 0)');
  });

  it('writes the factor list as a plain array, since Cargo cannot parse a typed one next to a table', () => {
    expect(buildQuery()).not.toContain('ARRAY<STRUCT');
  });

  it('reads new contacts from a column the stats table selects', () => {
    expect(buildQuery()).toContain(
      'COALESCE(contact_stats.new_contact_count, 0) AS new_contact_count'
    );
  });

  it('keeps an imported score until the organization has an event or feedback after the import', () => {
    const query = buildQuery();

    expect(query).toContain('NULLIF(organizations.organization_score, 0) AS imported_score');
    expect(query).toContain(
      [
        'NULLIF(organizations.organization_score, 0) IS NOT NULL',
        'organizations.organization_score_imported_at IS NOT NULL',
        'COALESCE(latest_events.latest_event_added_at < organizations.organization_score_imported_at, TRUE)',
        'COALESCE(feedback.answered_at < organizations.organization_score_imported_at, TRUE) AS holds_imported_score'
      ].join('\n      AND ')
    );
    expect(query).toContain('MAX(_emitted_at) AS latest_event_added_at');
    expect(query).toContain(
      'LEFT JOIN score_latest_events AS latest_events\n    ON latest_events.organization_id = organizations.id'
    );
    expect(query).toContain(
      'organizations.organization_score_imported_at IS NULL AS is_import_time_missing'
    );
    expect(query).toMatch(
      /IF\(holds_imported_score, CAST\(ROUND\(imported_score\) AS INT64\), IF\(score_points > 0, CAST\(ROUND\(100 \* .+\) AS INT64\), IF\(is_import_time_missing, CAST\(ROUND\(imported_score\) AS INT64\), NULL\)\)\) AS ranked_score/
    );
  });

  it('never falls back to an imported score once its hold has ended, even with no points', () => {
    const query = buildQuery();
    const rankedScore = query.slice(0, query.indexOf(' AS ranked_score'));

    expect(rankedScore).toMatch(
      /IF\(is_import_time_missing, CAST\(ROUND\(imported_score\) AS INT64\), NULL\)\)\)\s*$/
    );
    expect(rankedScore).not.toMatch(/AS INT64\), CAST\(ROUND\(imported_score\) AS INT64\)\)\)\s*$/);
  });

  it('waits for an event added after the import, even one that happened before it', () => {
    const query = buildQuery();

    expect(query).toContain('MAX(_emitted_at) AS latest_event_added_at');
    expect(query).not.toContain('MAX(occurred_at)');
  });

  it('reads the latest event of every organization, not only the ones inside the window', () => {
    const query = buildQuery();
    const latestEvents = query.slice(query.indexOf('score_latest_events AS ('));

    expect(latestEvents.slice(0, latestEvents.indexOf('\n)'))).not.toContain('WHERE');
  });

  it('gives tied organizations the middle of their shared rank instead of the top', () => {
    const query = buildQuery();

    expect(query).toContain(
      'RANK() OVER (PARTITION BY score_points > 0 ORDER BY score_points) - 1'
    );
    expect(query).toContain(
      'CUME_DIST() OVER (PARTITION BY score_points > 0 ORDER BY score_points) * COUNT(*) OVER (PARTITION BY score_points > 0)'
    );
    expect(query).toContain('+ 1) / (2 * COUNT(*) OVER (PARTITION BY score_points > 0))');
  });

  it('keeps the three factors worth the most points', () => {
    const query = buildQuery();

    expect(query).toContain('WHERE factor.points > 0');
    expect(query).toContain('ORDER BY factor.points DESC, factor.slug');
    expect(query).toContain('LIMIT 3');
  });

  it('takes points off a company a rep recently marked not useful, without weighting', () => {
    const query = buildQuery({ notUseful: { days: 30, points: -10 } });

    expect(query).toContain(
      "is_useful = FALSE AND answered_at >= TIMESTAMP('2026-10-21T00:00:00.000Z') AS is_recently_not_useful"
    );
    expect(query).not.toContain('LOGICAL_OR');
    expect(query).toContain(
      "STRUCT('not-useful' AS slug, CAST(IF(COALESCE(feedback.is_recently_not_useful, FALSE), -10, 0) AS FLOAT64) AS points)"
    );
  });

  it('lifts the penalty once the latest answer is useful, even after an earlier not useful', () => {
    const query = buildQuery();

    expect(query).toContain(
      'ROW_NUMBER() OVER (PARTITION BY organization_id ORDER BY answered_at DESC) AS answer_rank'
    );
    expect(query).toContain('WHERE answer_rank = 1');
  });

  it('reads feedback in its own step, because Cargo rejects a nested select that names a table', () => {
    const query = buildQuery();

    expect(query).toContain('ranked_feedback AS (');
    expect(query).toContain('FROM ranked_feedback');
    expect(query).not.toMatch(/FROM \(\s*SELECT/);
  });

  it('joins scores back onto every company so the list can filter and sort on them', () => {
    const query = buildQuery();

    expect(query).toContain('scored_organizations AS (');
    expect(query).toContain('organization_scores.ranked_score');
    expect(query).toContain('LEFT JOIN organization_scores');
  });
});
