export type Row = Record<string, unknown>;

function parseJSON(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function readText(row: Row, column: string): string {
  const value = row[column];
  if (typeof value === 'string') return value;
  if (value === null || value === undefined) return '';
  return String(value);
}

export function readOptionalText(row: Row, column: string): string | null {
  const text = readText(row, column);
  return text === '' ? null : text;
}

export function readNumber(row: Row, column: string): number {
  const value = row[column];
  const number =
    typeof value === 'number'
      ? value
      : Number(value !== undefined && value !== null ? value : Number.NaN);
  return Number.isFinite(number) === true ? number : 0;
}

export function readBoolean(row: Row, column: string): boolean {
  const value = row[column];
  return value === true || value === 'true';
}

export function readDate(row: Row, column: string): string | null {
  const value = row[column];
  const text =
    typeof value === 'object' && value !== null && 'value' in value
      ? String((value as { value: unknown }).value)
      : typeof value === 'string'
        ? value
        : null;
  if (text === null || text === '') return null;
  const date = new Date(text);
  return Number.isNaN(date.getTime()) === true ? null : date.toISOString();
}

export function readTextList(row: Row, column: string): string[] {
  const value = row[column];
  const list = typeof value === 'string' ? parseJSON(value) : value;
  if (Array.isArray(list) === false) return [];
  return list.filter((item): item is string => typeof item === 'string');
}
