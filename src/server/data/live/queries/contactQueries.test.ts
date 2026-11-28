import { describe, expect, it } from 'vitest';
import { defaultLeadScoreSettings, defaultOrganizationScoreSettings } from '../../../../lib/scores';
import type { ContactListQuery, ScoreInputs } from '../../../../types';
import { everyMomentFollowed } from '../settings/settings.fixtures';
import { buildContactListQuery } from './contactQueries';

const now = new Date('2026-11-19T12:00:00.000Z');

const scoreInputs: ScoreInputs = {
  scoreSettings: defaultOrganizationScoreSettings,
  leadScoreSettings: defaultLeadScoreSettings,
  moments: everyMomentFollowed
};

function buildQuery(view: ContactListQuery['view']): string {
  return buildContactListQuery(
    { view, search: '', limit: 20, offset: 0, pageNumber: 1 } as ContactListQuery,
    scoreInputs,
    now
  );
}

describe('contact activity', () => {
  it('reads last active from the latest signal about each contact', () => {
    expect(buildQuery('all')).toContain('MAX(occurred_at) AS last_activity_at');
  });

  it('filters the active and inactive tabs on that latest signal', () => {
    expect(buildQuery('new-and-active')).toContain(
      "activity.last_activity_at >= TIMESTAMP('2026-11-05"
    );
    expect(buildQuery('recently-inactive')).toContain(
      "activity.last_activity_at < TIMESTAMP('2026-10-05"
    );
  });
});
