import { Button } from '@cargo-ai/ui/primitives/button';
import { describeReadAge, formatCompact, formatCount, formatLongDate } from '@/lib/format';
import { peopleConfig } from '@/lib/lurkaConfig';
import { buildPostURL } from '@/lib/postURL';
import { SortedByTypeSafe, XLogo } from '@/product/Brand';
import { Crowd } from '@/product/Crowd';
import { PersonAvatar } from '@/product/PersonAvatar';
import type { Breakdown, PostCard } from '@/types';
import { PostMenu } from './PostMenu';
import { RefreshPostButton } from './RefreshPostButton';

type PostHeaderCardProps = {
  post: PostCard;
  breakdown: Breakdown;
  peopleCount: number;
  /** Everyone who engaged: more than `peopleCount` when only the most engaged were sorted. */
  engagedCount: number;
  /** When the post was last read, for "Read 3d ago". */
  judgedAt: string;
  now: number;
};

/** The post on the left; on the right how many could buy, out of everyone, and the crowd. */
export const PostHeaderCard = ({
  post,
  breakdown,
  peopleCount,
  engagedCount,
  judgedAt,
  now
}: PostHeaderCardProps) => {
  const counts = [
    { label: 'replies', value: formatCount(post.replyCount) },
    { label: 'reposts', value: formatCount(post.repostCount) },
    { label: 'quotes', value: formatCount(post.quoteCount) },
    { label: 'views', value: formatCompact(post.viewCount) }
  ];
  return (
    <section className="flex flex-col overflow-hidden rounded-2xl border bg-card lg:flex-row">
      <div className="flex min-w-0 flex-1 flex-col gap-3 px-6 py-5">
        <div className="flex items-center gap-2.5">
          <PersonAvatar
            name={post.authorName}
            seed={post.authorHandle}
            picture={post.authorImageURL}
            size="lg"
            isInk
          />
          <span className="flex min-w-0 flex-col leading-snug">
            <b className="truncate text-sm font-semibold">
              {post.authorName !== '' ? post.authorName : `@${post.authorHandle}`}
            </b>
            <span className="truncate text-xs text-muted-foreground">
              @{post.authorHandle} · {formatLongDate(post.createdAt)}
            </span>
          </span>
          <span className="ml-auto hidden text-xs text-faint sm:inline">
            {describeReadAge(judgedAt, now)}
          </span>
          <RefreshPostButton postID={post.postID} />
          <Button asChild variant="outline" size="sm">
            <a href={buildPostURL(post.authorHandle, post.postID)} target="_blank" rel="noreferrer">
              <XLogo />
              Open on X
            </a>
          </Button>
          <PostMenu postID={post.postID} />
        </div>
        <p className="text-base leading-relaxed">{post.text}</p>
        <p className="flex flex-wrap gap-x-4.5 gap-y-1 text-sm text-muted-foreground tabular-nums">
          {counts.map((count) => (
            <span key={count.label}>
              <b className="font-semibold text-foreground">{count.value}</b> {count.label}
            </span>
          ))}
        </p>
      </div>
      <div className="flex flex-col justify-center gap-3.5 border-t bg-buyer-subtle px-6 py-5 lg:w-85 lg:shrink-0 lg:border-t-0 lg:border-l">
        <p className="flex items-baseline gap-2">
          <b className="text-3xl leading-none font-semibold tracking-tight text-buyer-text tabular-nums">
            {formatCount(breakdown.couldBuy)}
          </b>
          <span className="text-sm font-medium">could buy</span>
          <span className="text-sm text-muted-foreground tabular-nums">
            of {formatCount(peopleCount)}
          </span>
        </p>
        {engagedCount > peopleCount ? (
          <p className="text-xs text-muted-foreground">
            The {formatCount(peopleCount)} most engaged of {formatCount(engagedCount)}. Read again
            sorts up to {formatCount(peopleConfig.workspaceSortCap)}, about{' '}
            {formatCount(
              Math.ceil(
                Math.min(engagedCount, peopleConfig.workspaceSortCap) *
                  peopleConfig.creditsPerSortedPerson
              )
            )}{' '}
            credits.
          </p>
        ) : null}
        <Crowd breakdown={breakdown} columns={24} tone="light" gap="tight" />
        <SortedByTypeSafe className="text-xs" />
      </div>
    </section>
  );
};
