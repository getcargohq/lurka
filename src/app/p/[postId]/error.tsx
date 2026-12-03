'use client';

import type { ErrorInfo } from 'next/error';
import { RetryingError } from '@/product/RetryingError';

/** A public answer that failed to load mid-read, trying again by itself. */
export default function PublicAnswerError({ retry }: ErrorInfo) {
  return <RetryingError retry={retry} />;
}
