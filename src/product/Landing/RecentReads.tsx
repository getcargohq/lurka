import { ArrowRightIcon, HistoryIcon } from 'lucide-react';
import Link from 'next/link';
import { describeReadAge, formatCount } from '@/lib/format';
import { buildResultPath, leaderboardPath } from '@/lib/routes';
import { PersonAvatar } from '@/product/PersonAvatar';
import type { PostSummary } from '@/types';
import { SectionTag } from './SectionTag';

export const RecentReads = ({ summaries, now }: { summaries: PostSummary[]; now: number }) => (
  <section
    aria-labelledby="recent-heading"
    className="mx-auto flex max-w-6xl flex-col gap-5 px-4 pb-16 md:px-8"
  >
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
      <div className="flex flex-col gap-3">
        <SectionTag icon={HistoryIcon}>Recent</SectionTag>
        <h2
          id="recent-heading"
          className="text-3xl font-semibold tracking-tight text-balance md:text-4xl"
        >
          Checked recently
        </h2>
      </div>
      <Link
        href={leaderboardPath}
        className="inline-flex items-center gap-1 rounded-sm text-sm font-medium underline-offset-4 hover:underline"
      >
        This week’s leaderboard
        <ArrowRightIcon className="size-3.5" aria-hidden="true" />
      </Link>
    </div>
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {summaries.map((summary) => (
        <li key={summary.post.postID}>
          <RecentRead summary={summary} now={now} />
        </li>
      ))}
    </ul>
  </section>
);

const RecentRead = ({ summary, now }: { summary: PostSummary; now: number }) => {
  const { post, breakdown, counts } = summary;
  return (
    <Link
      href={buildResultPath(post.postID)}
      className="flex h-full flex-col gap-3 rounded-2xl border bg-card p-4 transition-colors hover:border-foreground/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
    >
      <span className="flex items-center gap-2 text-xs text-muted-foreground">
        <PersonAvatar
          name={post.authorName !== '' ? post.authorName : post.authorHandle}
          seed={post.authorHandle}
          picture={post.authorImageURL}
          size="sm"
          isInk
        />
        <b className="truncate font-semibold text-foreground">@{post.authorHandle}</b>
        <span className="ml-auto shrink-0">{describeReadAge(summary.judgedAt, now)}</span>
      </span>
      <span className="line-clamp-2 text-sm leading-relaxed text-secondary-foreground">
        {post.text}
      </span>
      <span className="mt-auto flex items-baseline gap-1.5">
        <b className="text-2xl font-semibold tracking-tight text-buyer-text tabular-nums">
          {formatCount(breakdown.couldBuy)}
        </b>
        <span className="text-sm">could buy</span>
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">
          of {formatCount(counts.engaged)} engaged
        </span>
      </span>
    </Link>
  );
};
