import type { ScoreBand, ScoreRanges } from '../types';
import { scoreFactorLabels, scoreFactorPrefixLabels } from './scoreLabels';

export const defaultScoreRanges: ScoreRanges = { excellent: 90, good: 70, fair: 40 };

export function chooseScoreBand(
  score: number,
  ranges: ScoreRanges = defaultScoreRanges
): ScoreBand {
  if (score >= ranges.excellent) return 'Excellent';
  if (score >= ranges.good) return 'Good';
  if (score >= ranges.fair) return 'Fair';
  return 'Not a fit';
}

export function describeScoreFactor(slug: string): string {
  const label = scoreFactorLabels[slug];
  if (label !== undefined) return label;
  const prefix = slug.split(':')[0];
  const prefixLabel = scoreFactorPrefixLabels[prefix !== undefined ? prefix : ''];
  return prefixLabel !== undefined ? prefixLabel : slug;
}
