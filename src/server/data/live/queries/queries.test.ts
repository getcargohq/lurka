import { describe, expect, it } from 'vitest';
import { defaultLeadScoreSettings, defaultOrganizationScoreSettings } from '../../../../lib/scores';
import type { OrganizationListQuery, ScoreInputs } from '../../../../types';
import { buildContactListQuery } from './contactQueries';
import { buildOrganizationListQuery, noRecentSaves } from './organizationQueries';
import { buildPaging, quoteText } from './sql';

const now = new Date('2026-11-18T00:00:00.000Z');

const scoreInputs: ScoreInputs = {
  scoreSettings: {
    ...defaultOrganizationScoreSettings,
    ranges: { excellent: 85, good: 65, fair: 35 }
  },
  leadScoreSettings: defaultLeadScoreSettings,
  moments: {
    'fan-changed-jobs': true,
    'raised-money': true,
    hiring: true,
    'posted-about-problem': false,
    'started-using-tool': false
  }
};

const baseQuery: OrganizationListQuery = {
  view: 'all',
  search: '',
  scoreBand: 'any',
  industry: '',
  sortBy: 'organizationScore',
  sortDirection: 'descending',
  limit: 20,
  offset: 0,
  pageNumber: 1
};

describe('quoteText', () => {
  it('escapes quotes and backslashes so search text cannot end the literal', () => {
    expect(quoteText("o'neil")).toBe("'o\\'neil'");
    expect(quoteText('back\\slash')).toBe("'back\\\\slash'");
    expect(quoteText("x\\' OR 1=1 --")).toBe("'x\\\\\\' OR 1=1 --'");
  });
});

describe('buildPaging', () => {
  it('passes limit and offset through', () => {
    expect(buildPaging(20, 40)).toBe('LIMIT 20 OFFSET 40');
  });

  it('caps the page size and never goes negative', () => {
    expect(buildPaging(5000, 0)).toBe('LIMIT 100 OFFSET 0');
    expect(buildPaging(-5, 40)).toBe('LIMIT 0 OFFSET 40');
    expect(buildPaging(10, -5)).toBe('LIMIT 10 OFFSET 0');
  });
});

describe('buildOrganizationListQuery', () => {
  it('searches with a quoted literal and no LIKE wildcards', () => {
    const query = buildOrganizationListQuery(
      { ...baseQuery, search: "  O'Neil%  " },
      noRecentSaves,
      scoreInputs,
      now
    );

    expect(query).toContain("STRPOS(LOWER(COALESCE(name, '')), 'o\\'neil%') > 0");
    expect(query).not.toContain('LIKE');
  });

  it('sorts through the column map and keeps empty values last', () => {
    const query = buildOrganizationListQuery(
      { ...baseQuery, sortBy: 'name', sortDirection: 'ascending' },
      noRecentSaves,
      scoreInputs,
      now
    );

    expect(query).toContain('ORDER BY LOWER(name) IS NULL, LOWER(name) ASC, id');
    expect(query).not.toContain('NULLS LAST');
  });

  it('maps each score band to the ranked score range stored in the score settings', () => {
    const buildBandQuery = (scoreBand: OrganizationListQuery['scoreBand']) =>
      buildOrganizationListQuery({ ...baseQuery, scoreBand }, noRecentSaves, scoreInputs, now);

    expect(buildBandQuery('Excellent')).toContain('(COALESCE(ranked_score, 0) >= 85)');
    expect(buildBandQuery('Good')).toContain(
      '(COALESCE(ranked_score, 0) >= 65 AND COALESCE(ranked_score, 0) < 85)'
    );
    expect(buildBandQuery('Fair')).toContain(
      '(COALESCE(ranked_score, 0) >= 35 AND COALESCE(ranked_score, 0) < 65)'
    );
    expect(buildBandQuery('Not a fit')).toContain('(COALESCE(ranked_score, 0) < 35)');
  });

  it('sorts by the ranked score with unscored companies last', () => {
    expect(buildOrganizationListQuery(baseQuery, noRecentSaves, scoreInputs, now)).toContain(
      'ORDER BY ranked_score IS NULL, ranked_score DESC, id'
    );
  });

  it('reads every company from the scored table', () => {
    const query = buildOrganizationListQuery(baseQuery, noRecentSaves, scoreInputs, now);

    expect(query).toContain('FROM scored_organizations');
    expect(query).not.toContain('COALESCE(organization_score');
    expect(query).not.toContain('ORDER BY organization_score');
  });

  it('filters the saved and new views', () => {
    expect(
      buildOrganizationListQuery({ ...baseQuery, view: 'saved' }, noRecentSaves, scoreInputs, now)
    ).toContain('is_saved = TRUE');
    expect(
      buildOrganizationListQuery({ ...baseQuery, view: 'new' }, noRecentSaves, scoreInputs, now)
    ).toContain("first_seen_at >= TIMESTAMP('2026-10-19T00:00:00.000Z')");
  });

  it('adds companies saved in the last minute to the Saved view and drops ones just unsaved', () => {
    const query = buildOrganizationListQuery(
      { ...baseQuery, view: 'saved' },
      { savedOrganizationIDs: ['41592649210'], unsavedOrganizationIDs: ['41592650001'] },
      scoreInputs,
      now
    );

    expect(query).toContain(
      "WHERE (is_saved = TRUE OR id IN ('41592649210')) AND id NOT IN ('41592650001')"
    );
  });

  it('leaves other views alone when companies were just saved', () => {
    const query = buildOrganizationListQuery(
      baseQuery,
      { savedOrganizationIDs: ['41592649210'], unsavedOrganizationIDs: [] },
      scoreInputs,
      now
    );

    expect(query).not.toContain("'41592649210'");
  });

  it('returns the total match count with each page', () => {
    expect(buildOrganizationListQuery(baseQuery, noRecentSaves, scoreInputs, now)).toContain(
      'COUNT(*) OVER () AS total_count'
    );
  });
});

describe('buildContactListQuery', () => {
  it('sorts most-active contacts by activity count', () => {
    const query = buildContactListQuery(
      { view: 'most-active', search: '', limit: 20, offset: 0, pageNumber: 1 },
      scoreInputs,
      now
    );

    expect(query).toContain('ORDER BY activity_count IS NULL, activity_count DESC');
    expect(query).toContain('COUNT(*) OVER () AS total_count');
  });

  it('sorts other contact lists by the computed lead score with unscored contacts last', () => {
    const query = buildContactListQuery(
      { view: 'all', search: '', limit: 20, offset: 0, pageNumber: 1 },
      scoreInputs,
      now
    );

    expect(query).toContain(
      'ORDER BY lead_scores.lead_ranked_score IS NULL, lead_scores.lead_ranked_score DESC'
    );
    expect(query).toContain('LEFT JOIN lead_scores ON lead_scores.contact_id = contacts.id');
  });
});
