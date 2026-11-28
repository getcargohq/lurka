'use client';

import type { ErrorInfo } from 'next/error';
import { ErrorMessage } from '@/product/ErrorMessage';
import { PageFrame } from '@/product/PageFrame';

export default function ErrorPage({ retry }: ErrorInfo) {
  return (
    <PageFrame section="Error">
      <ErrorMessage onRetry={retry} />
    </PageFrame>
  );
}
