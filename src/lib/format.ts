const COUNT_FORMAT = new Intl.NumberFormat('en-US');

export function formatCount(count: number): string {
  return COUNT_FORMAT.format(Math.round(count));
}

/** `276.6K`, `1.2M`: views as X shows them. */
export function formatCompact(count: number): string {
  if (count >= 1_000_000) return `${trimDecimal(count / 1_000_000)}M`;
  if (count >= 1_000) return `${trimDecimal(count / 1_000)}K`;
  return formatCount(count);
}

/** `Nov 20`, or `Nov 20, 2025` outside the current year. */
export function formatShortDate(date: string, now: number): string {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime()) === true) return '';
  const isThisYear = parsed.getUTCFullYear() === new Date(now).getUTCFullYear();
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: isThisYear === true ? undefined : 'numeric',
    timeZone: 'UTC'
  });
}

/** "Nov 29": a day soon enough that the year goes without saying, as a refill date. */
export function formatDay(date: string): string {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime()) === true) return '';
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

/** `Nov 20, 2026`. */
export function formatLongDate(date: string): string {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime()) === true) return '';
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC'
  });
}

export function formatPercent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

/** `1st`, `2nd`, `3rd`, `4th`, `11th`, `22nd`: a place in line. */
export function formatOrdinal(place: number): string {
  const lastTwo = place % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${formatCount(place)}th`;
  const suffixes: Record<number, string> = { 1: 'st', 2: 'nd', 3: 'rd' };
  const suffix = suffixes[place % 10];
  return `${formatCount(place)}${suffix !== undefined ? suffix : 'th'}`;
}

export function pluralize(count: number, singular: string, plural: string): string {
  return `${formatCount(count)} ${count === 1 ? singular : plural}`;
}

export function formatCredits(count: number): string {
  return Math.floor(count).toLocaleString('en-US');
}

/** Two initials from a display name, skipping emoji and symbols: "sofia ✦ building" is `SB`. */
export function getInitials(name: string): string {
  const words = name.match(/[\p{L}\p{N}]+/gu);
  if (words === null) return '';
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "now", "5m", "16h", "3d", then the date: how long ago. */
function formatAge(date: string, now: number): string {
  const time = new Date(date).getTime();
  if (Number.isNaN(time) === true) return '';
  const elapsed = Math.max(0, now - time);
  if (elapsed < MINUTE) return 'now';
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)}m`;
  if (elapsed < DAY) return `${Math.floor(elapsed / HOUR)}h`;
  if (elapsed < 30 * DAY) return `${Math.floor(elapsed / DAY)}d`;
  return formatShortDate(date, now);
}

/** "Just now", "3d ago", or the date past a month: "Oct 2", never "Oct 2 ago". */
export function describeAge(date: string, now: number): string {
  const age = formatAge(date, now);
  if (age === 'now') return 'Just now';
  return /^\d+[mhd]$/.test(age) === true ? `${age} ago` : age;
}

/** "Checked just now", "Checked 5 min ago", "Checked 2 h ago", "Checked 3 days ago", then the date. */
export function describeCheckedAge(judgedAt: string, now: number): string {
  const time = new Date(judgedAt).getTime();
  if (Number.isNaN(time) === true) return '';
  const elapsed = Math.max(0, now - time);
  if (elapsed < MINUTE) return 'Checked just now';
  if (elapsed < HOUR) return `Checked ${Math.floor(elapsed / MINUTE)} min ago`;
  if (elapsed < DAY) return `Checked ${Math.floor(elapsed / HOUR)} h ago`;
  if (elapsed < 30 * DAY) {
    const days = Math.floor(elapsed / DAY);
    return `Checked ${days} ${days === 1 ? 'day' : 'days'} ago`;
  }
  return `Checked ${formatShortDate(judgedAt, now)}`;
}

/** The first line of a post, short enough for a list row. */
export function summarizePostText(text: string, limit = 90): string {
  const oneLine = text.replace(/\s+/g, ' ').trim();
  return oneLine.length > limit ? `${oneLine.slice(0, limit - 1)}…` : oneLine;
}

/** A stable index into a palette for a name, so someone keeps their color everywhere. */
export function getToneIndex(seed: string, toneCount: number): number {
  const sum = [...seed].reduce((total, character) => total + character.charCodeAt(0), 0);
  return sum % toneCount;
}

function trimDecimal(value: number): string {
  return String(Math.round(value * 10) / 10);
}
