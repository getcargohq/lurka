import type { PersonalDailyList } from '../types';

/** 7 reads "07:00". */
export function formatHour(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

/** When and where the person's own daily list arrives, in one sentence. */
export function describePersonalDailyList(personalDailyList: PersonalDailyList | null): string {
  if (personalDailyList === null) return 'Cargo could not read your daily list just now.';
  if (personalDailyList.isEnabled === false) return 'Off. Turn it on in Settings, under You.';
  const at = `Every day at ${formatHour(personalDailyList.hour)}`;
  const { destination } = personalDailyList;
  if (destination.kind === 'email') return `${at} by email.`;
  return `${at} in Slack, ${destination.channelLabel}.`;
}
