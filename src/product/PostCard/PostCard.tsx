import { cn } from '@cargo-ai/ui/lib/utils';
import { formatCompact, formatCount, formatShortDate, summarizePostText } from '@/lib/format';
import { XLogo } from '@/product/Brand';
import { PersonAvatar } from '@/product/PersonAvatar';
import type { PostCard as PostCardData } from '@/types';

type PostCardProps = {
  post: PostCardData;
  now: number;
  /** The first sentence only, as the landing and answer pages show it. */
  isShort?: boolean;
  isTilted?: boolean;
  className?: string;
};

/** A post as X shows it: who, when, the words, and its replies, reposts, quotes and views. */
export const PostCard = ({
  post,
  now,
  isShort = false,
  isTilted = false,
  className
}: PostCardProps) => {
  const counts = [
    { label: 'replies', value: formatCount(post.replyCount) },
    { label: 'reposts', value: formatCount(post.repostCount) },
    { label: 'quotes', value: formatCount(post.quoteCount) }
  ];
  return (
    <article
      className={cn(
        'flex flex-col gap-2.5 rounded-2xl border bg-card px-4 py-3.5 shadow-xs',
        isTilted === true ? '-rotate-1' : null,
        className
      )}
      aria-label={`Post by @${post.authorHandle}`}
    >
      <div className="flex items-center gap-2.5">
        <PersonAvatar
          name={post.authorName !== '' ? post.authorName : post.authorHandle}
          seed={post.authorHandle}
          picture={post.authorImageURL}
          size="lg"
          isInk
        />
        <div className="flex min-w-0 flex-col leading-tight">
          <b className="truncate text-sm font-semibold">
            {post.authorName !== '' ? post.authorName : `@${post.authorHandle}`}
          </b>
          <span className="truncate text-xs text-muted-foreground">
            @{post.authorHandle} · {formatShortDate(post.createdAt, now)}
          </span>
        </div>
        <XLogo className="ml-auto size-3.5" />
      </div>
      <p className="text-sm leading-relaxed">
        {isShort === true ? summarizePostText(post.text, 60) : post.text}
      </p>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
        {counts.map((count) => (
          <span key={count.label}>
            <b className="font-semibold text-foreground">{count.value}</b> {count.label}
          </span>
        ))}
        <span className="ml-auto">
          <b className="font-semibold text-foreground">{formatCompact(post.viewCount)}</b> views
        </span>
      </div>
    </article>
  );
};
