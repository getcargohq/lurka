/** A store call that failed: thrown, and logged where it happens, never read as an empty key. */
export class ResultStoreError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ResultStoreError';
  }
}

/**
 * Claim buckets are per UTC day, and the landing counts the last seven days of them, so a
 * bucket lives eight days from its first claim and then goes.
 */
export const CLAIM_LIFETIME_SECONDS = 8 * 24 * 60 * 60;
