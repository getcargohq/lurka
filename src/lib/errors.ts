const connectionErrorMessage = 'We could not reach the app. Check your connection and try again.';

const fetchFailureMessages = [
  'Failed to fetch',
  'NetworkError when attempting to fetch resource.',
  'Load failed'
];

export function normalizeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function describeRequestError(error: unknown, isOnline: boolean): string {
  const isFetchFailure = error instanceof TypeError && fetchFailureMessages.includes(error.message);
  return isOnline === false || isFetchFailure === true
    ? connectionErrorMessage
    : normalizeError(error);
}
