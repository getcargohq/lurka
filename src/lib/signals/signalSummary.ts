import type { Signal, SignalKind, SignalReach } from '../../types';
import { fundingStageLabels, signalKindInfo } from './signalKinds';

export function describeReach(kind: SignalKind, reach: SignalReach): string {
  if (reach === 'market') return 'Any company';
  return kind === 'jobChanges' ? 'Only your contacts' : 'Only your companies';
}

function joinWithAnd(items: string[]): string {
  const last = items[items.length - 1];
  return items.length > 1 && last !== undefined
    ? `${items.slice(0, -1).join(', ')} and ${last}`
    : items.join('');
}

/** One line on what the signal filters for, or an empty string. */
export function describeFilters(signal: Pick<Signal, 'kind' | 'filters'>): string {
  const { filters } = signal;
  const fields = signalKindInfo[signal.kind].fields;
  const parts = [
    fields.includes('jobTitles') === true && filters.jobTitles.length > 0
      ? joinWithAnd(filters.jobTitles)
      : '',
    fields.includes('keywords') === true && filters.keywords.length > 0
      ? joinWithAnd(filters.keywords.map((keyword) => `“${keyword}”`))
      : '',
    fields.includes('tool') === true ? filters.tool : '',
    fields.includes('fundingStages') === true && filters.fundingStages.length > 0
      ? joinWithAnd(filters.fundingStages.map((stage) => fundingStageLabels[stage]))
      : '',
    fields.includes('companySizes') === true && filters.companySizes.length > 0
      ? `${joinWithAnd(filters.companySizes)} employees`
      : ''
  ];
  return parts.filter((part) => part !== '').join(' · ');
}
