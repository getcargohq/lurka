import { Button } from '@cargo-ai/ui/primitives/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@cargo-ai/ui/primitives/empty';
import { SearchXIcon } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';

type NotFoundMessageProps = {
  title: string;
  description: string;
  backHref: Route;
  backLabel: string;
};

export const NotFoundMessage = ({
  title,
  description,
  backHref,
  backLabel
}: NotFoundMessageProps) => (
  <Empty className="py-16 md:py-24">
    <EmptyHeader>
      <EmptyMedia className="text-muted-foreground">
        <SearchXIcon className="size-6" />
      </EmptyMedia>
      <EmptyTitle>{title}</EmptyTitle>
      <EmptyDescription>{description}</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button asChild size="sm">
        <Link href={backHref}>{backLabel}</Link>
      </Button>
    </EmptyContent>
  </Empty>
);
