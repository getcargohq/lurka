import 'server-only';

const maximumPageSize = 100;
const millisecondsPerDay = 86_400_000;

export function quoteText(text: string): string {
  return `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

export function quoteList(texts: string[]): string {
  return texts.length === 0 ? "''" : texts.map(quoteText).join(', ');
}

export function quoteTimestamp(date: Date): string {
  return `TIMESTAMP(${quoteText(date.toISOString())})`;
}

export function subtractDays(now: Date, dayCount: number): Date {
  return new Date(now.getTime() - dayCount * millisecondsPerDay);
}

export function buildPaging(limit: number, offset: number): string {
  const pageSize = Math.min(maximumPageSize, Math.max(0, Math.floor(limit)));
  return `LIMIT ${pageSize} OFFSET ${Math.max(0, Math.floor(offset))}`;
}

export function buildSearchCondition(search: string, columns: string[]): string | null {
  const loweredSearch = search.trim().toLowerCase();
  if (loweredSearch === '') return null;
  const matches = columns.map(
    (column) => `STRPOS(LOWER(COALESCE(${column}, '')), ${quoteText(loweredSearch)}) > 0`
  );
  return `(${matches.join(' OR ')})`;
}

export function joinConditions(conditions: (string | null)[]): string {
  const present = conditions.filter((condition): condition is string => condition !== null);
  return present.length === 0 ? '' : `WHERE ${present.join(' AND ')}`;
}
