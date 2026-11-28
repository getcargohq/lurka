import Link from 'next/link';
import { buildResultPath } from '@/lib/routes';
import { ResultNumbers } from '@/product/ResultNumbers';
import { examplePostID } from '@/lib/example';

/** A real result under the composer, so the first visit shows what comes back. */
export const ExampleStrip = () => (
  <Link href={buildResultPath(examplePostID)} className="flex w-full max-w-2xl flex-col gap-2">
    <ResultNumbers views={276_632} engaged={121} couldBuy={20} className="hover:shadow-sm" />
    <span className="text-xs text-muted-foreground">
      Example: Cargo’s own launch post, 2026-11-20
    </span>
  </Link>
);
