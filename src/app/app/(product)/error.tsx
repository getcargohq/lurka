'use client';

import type { ErrorInfo } from 'next/error';
import { RetryingError } from '@/product/RetryingError';

/** An app page that failed to load, inside the app's frame, trying again by itself. */
export default function ProductError({ retry }: ErrorInfo) {
  return <RetryingError retry={retry} />;
}
