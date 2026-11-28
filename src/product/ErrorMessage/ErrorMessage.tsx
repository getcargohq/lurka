import { Button } from '@cargo-ai/ui/primitives/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@cargo-ai/ui/primitives/empty';
import { TriangleAlertIcon } from 'lucide-react';
import Link from 'next/link';

type ErrorMessageProps = {
  onRetry: () => void;
};

export const ErrorMessage = ({ onRetry }: ErrorMessageProps) => (
  <Empty className="py-16 md:py-24">
    <EmptyHeader>
      <EmptyMedia className="text-muted-foreground">
        <TriangleAlertIcon className="size-6" />
      </EmptyMedia>
      <EmptyTitle>Something went wrong.</EmptyTitle>
      <EmptyDescription>We could not load this page. Try again in a moment.</EmptyDescription>
    </EmptyHeader>
    <EmptyContent className="flex-row justify-center">
      <Button size="sm" onClick={onRetry}>
        Try again
      </Button>
      <Button asChild variant="outline" size="sm">
        <Link href="/app">Back to today's list</Link>
      </Button>
    </EmptyContent>
  </Empty>
);
