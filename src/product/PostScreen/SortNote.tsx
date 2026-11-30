import { formatCount } from '@/lib/format';
import { peopleConfig } from '@/lib/lurkaConfig';
import { describeSellsTo } from '@/lib/summary';
import { SortedByJev } from '@/product/Brand';
import type { PostSummary } from '@/types';

/** Under the number in the app: who they were sorted for, by whom, and how much of the post. */
export const SortNote = ({ summary }: { summary: PostSummary }) => {
  const { counts } = summary;
  return (
    <div className="flex max-w-md flex-col gap-1.5 text-sm text-muted-foreground">
      <p>
        Buyers for <b className="font-medium text-foreground">{describeSellsTo(summary.sellsTo)}</b>
      </p>
      <SortedByJev />
      {counts.engaged > counts.people ? (
        <p>
          The {formatCount(counts.people)} most engaged of {formatCount(counts.engaged)}. Read again
          sorts up to {formatCount(peopleConfig.workspaceSortCap)}, about{' '}
          {formatCount(
            Math.ceil(
              Math.min(counts.engaged, peopleConfig.workspaceSortCap) *
                peopleConfig.creditsPerSortedPerson
            )
          )}{' '}
          credits.
        </p>
      ) : null}
    </div>
  );
};
