/** One environment variable, trimmed; empty when it is not set. */
export function getSetting(environment: Record<string, string | undefined>, name: string): string {
  const value = environment[name];
  return value !== undefined ? value.trim() : '';
}

/** A whole number from the environment, or `fallback` when it is not set or not a number. */
export function getCount(
  environment: Record<string, string | undefined>,
  name: string,
  fallback: number
): number {
  const value = getSetting(environment, name);
  return /^\d+$/.test(value) === true ? Number(value) : fallback;
}
