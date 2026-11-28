const millisecondsPerDay = 86_400_000;

export function countDaysSince(isoDate: string): number {
  return Math.floor((Date.now() - new Date(isoDate).getTime()) / millisecondsPerDay);
}

export const unknownValue = '—';

/** "871,886": whole credits, as Cargo's billing shows them. */
export function formatCredits(count: number): string {
  return Math.floor(count).toLocaleString('en-US');
}

export function formatRelativeDay(isoDate: string): string {
  const time = new Date(isoDate).getTime();
  if (Number.isNaN(time) === true || time <= 0) return unknownValue;
  const dayCount = countDaysSince(isoDate);
  if (dayCount <= 0) return 'Today';
  if (dayCount === 1) return 'Yesterday';
  if (dayCount < 7) return `${dayCount} days ago`;
  if (dayCount < 14) return 'Last week';
  if (dayCount < 31) return `${Math.floor(dayCount / 7)} weeks ago`;
  if (dayCount < 61) return 'Last month';
  if (dayCount < 365) return `${Math.floor(dayCount / 30)} months ago`;
  return 'Over a year ago';
}

export function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function countPages(totalCount: number, pageSize: number): number {
  return Math.max(1, Math.ceil(totalCount / pageSize));
}

export function greetByHour(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function describeQuietOrganizations(shownCount: number, quietCount: number): string {
  if (shownCount === 0) {
    return quietCount === 1
      ? 'Your one company was quiet'
      : `All ${countLabel(quietCount, 'company was', 'companies were')} quiet`;
  }
  return `${countLabel(quietCount, 'other company was', 'other companies were')} quiet`;
}

export function describeOrganizationFacts(organization: {
  industry: string;
  employeeCount: number;
  location: string;
  domain: string;
}): string {
  const size =
    organization.employeeCount !== 0
      ? countLabel(organization.employeeCount, 'person', 'people')
      : '';
  return [organization.industry, size, organization.location, organization.domain]
    .filter(Boolean)
    .join(' · ');
}

export function formatDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
}

/** "Nov 29": a day of the year, as Olna shows it. */
export function formatDay(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat('en', { notation: 'compact' }).format(value);
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}

export function readFirstName(name: string): string {
  const firstName = name.split(' ')[0];
  return firstName !== undefined ? firstName : name;
}

export function countCharactersLeft(text: string, limit: number): number {
  return limit - text.trim().length;
}

export function describeCharactersLeft(charactersLeft: number): string {
  if (charactersLeft < 0) {
    return `${countLabel(-charactersLeft, 'character', 'characters')} over the limit`;
  }
  return `${countLabel(charactersLeft, 'character', 'characters')} left`;
}
