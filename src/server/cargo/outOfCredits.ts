import 'server-only';
import { determineIfIsFetcherError } from '@cargo-ai/api';

const OUT_OF_CREDITS_REASONS = ['notEnoughCredits', 'userCreditsLimitReached'];

/** Whether Cargo refused a run because the workspace, or the user's cap, has no credits left. */
export function checkIsOutOfCredits(error: unknown): boolean {
  return (
    determineIfIsFetcherError(error) === true &&
    error.type !== 'NetworkError' &&
    error.reason !== undefined &&
    OUT_OF_CREDITS_REASONS.includes(error.reason)
  );
}
