const countFormat = new Intl.NumberFormat('en-US');

export function formatCount(count: number): string {
  return countFormat.format(Math.round(count));
}

/** `2026-11-20`, the date as written everywhere in the app. */
export function formatDate(date: string): string {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime()) === true) return '';
  return parsed.toISOString().slice(0, 10);
}

export function formatPercent(probability: number): string {
  return `${Math.round(probability * 100)}`;
}

/** Buyers per 10,000 views, to one decimal. */
export function computeBuyersPerTenThousandViews(buyers: number, views: number): number {
  if (views <= 0) return 0;
  return Math.round((buyers / views) * 100_000) / 10;
}

export function pluralize(count: number, singular: string, plural: string): string {
  return `${formatCount(count)} ${count === 1 ? singular : plural}`;
}

export function formatCredits(count: number): string {
  return Math.floor(count).toLocaleString('en-US');
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}

const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;

/** "now", "5m", "16h", "3d", then the date: how long ago, as Olna's lists say it. */
export function formatAge(date: string, now: number): string {
  const time = new Date(date).getTime();
  if (Number.isNaN(time) === true) return '';
  const elapsed = Math.max(0, now - time);
  if (elapsed < minute) return 'now';
  if (elapsed < hour) return `${Math.floor(elapsed / minute)}m`;
  if (elapsed < day) return `${Math.floor(elapsed / hour)}h`;
  if (elapsed < 30 * day) return `${Math.floor(elapsed / day)}d`;
  return formatDate(date);
}

/** "Good morning" by the browser's own hour. */
export function getGreeting(hourOfDay: number): string {
  if (hourOfDay < 5) return 'Good evening';
  if (hourOfDay < 12) return 'Good morning';
  if (hourOfDay < 18) return 'Good afternoon';
  return 'Good evening';
}

/** The first line of a post, short enough for a list row. */
export function summarizePostText(text: string, limit = 90): string {
  const oneLine = text.replace(/\s+/g, ' ').trim();
  return oneLine.length > limit ? `${oneLine.slice(0, limit - 3)}...` : oneLine;
}
