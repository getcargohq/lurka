'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { Empty, EmptyContent, EmptyDescription } from '@cargo-ai/ui/primitives/empty';
import type { ErrorInfo } from 'next/error';
import { catchError } from 'next/error';

const TodayErrorMessage = (_props: object, { retry }: ErrorInfo) => (
  <Empty className="border">
    <EmptyDescription>We could not load your list for today.</EmptyDescription>
    <EmptyContent>
      <Button variant="outline" size="sm" onClick={retry}>
        Try again
      </Button>
    </EmptyContent>
  </Empty>
);

export const TodayErrorBoundary = catchError(TodayErrorMessage);
