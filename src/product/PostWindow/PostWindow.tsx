import { cn } from '@cargo-ai/ui/lib/utils';
import { Skeleton } from '@cargo-ai/ui/primitives/skeleton';
import { ExternalLinkIcon, EyeIcon, MessageCircleIcon, QuoteIcon, Repeat2Icon } from 'lucide-react';
import { formatCompact, formatCount } from '@/lib/format';
import { buildPostURL } from '@/lib/postURL';
import { XLogo } from '@/product/Brand';
import { PersonAvatar } from '@/product/PersonAvatar';
import { Window } from '@/product/Window';
import type { PostCard } from '@/types';

type PostWindowProps = {
  post: PostCard;
  /** Lines of the post shown before it is cut. */
  lines?: 3 | 5;
  /** Views beside the replies, reposts and quotes. */
  hasViews?: boolean;
  shadow?: 'sm' | 'md' | 'none';
  /** Off where the window sits in a picture hidden from assistive tech: clickable, not tabbable. */
  isFocusable?: boolean;
  className?: string;
};

const clamps = { 3: 'line-clamp-3', 5: 'line-clamp-5' };

/**
 * A post on X in the window look: its address, who wrote it, the words and how people engaged.
 * The whole window opens the post on X in a new tab.
 */
export const PostWindow = ({
  post,
  lines = 3,
  hasViews = false,
  shadow = 'sm',
  isFocusable = true,
  className
}: PostWindowProps) => {
  const name = post.authorName !== '' ? post.authorName : post.authorHandle;
  const stats = [
    { label: 'replies', icon: MessageCircleIcon, value: formatCount(post.replyCount) },
    { label: 'reposts', icon: Repeat2Icon, value: formatCount(post.repostCount) },
    { label: 'quotes', icon: QuoteIcon, value: formatCount(post.quoteCount) }
  ];
  const shown =
    hasViews === true
      ? [...stats, { label: 'views', icon: EyeIcon, value: formatCompact(post.viewCount) }]
      : stats;
  return (
    <a
      href={buildPostURL(post.authorHandle, post.postID)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Open the post on X"
      tabIndex={isFocusable === true ? undefined : -1}
      className={cn(
        'group/post flex flex-col outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
        className
      )}
    >
      <Window
        label={
          <span className="inline-flex items-center gap-1.5">
            <span className="underline-offset-2 group-hover/post:underline">
              x.com/{post.authorHandle}
            </span>
            <ExternalLinkIcon
              className="size-2.5 opacity-0 transition-opacity group-hover/post:opacity-100 group-focus-visible/post:opacity-100"
              aria-hidden="true"
            />
          </span>
        }
        icon={<XLogo className="size-2.5" />}
        shadow={shadow}
        bodyClassName="flex flex-col font-sans text-sm"
      >
        <span className="flex items-center gap-2.5">
          <PersonAvatar
            name={name}
            seed={post.authorHandle}
            picture={post.authorImageURL}
            size="sm"
            isInk
          />
          <span className="flex min-w-0 flex-col leading-tight">
            <b className="truncate text-sm font-semibold">{name}</b>
            <span className="truncate text-xs text-muted-foreground">@{post.authorHandle}</span>
          </span>
        </span>
        <p className={cn('mt-2 mb-3 text-sm leading-snug', clamps[lines])}>{post.text}</p>
        <span className="flex justify-between gap-2 border-t border-dashed border-foreground/30 pt-2 font-mono text-xs">
          {shown.map((stat) => (
            <span key={stat.label} className="inline-flex items-center gap-1.5">
              <stat.icon className="size-3.5" aria-hidden="true" />
              <b className="font-semibold tabular-nums">{stat.value}</b>
              <span className="sr-only">{stat.label}</span>
            </span>
          ))}
        </span>
      </Window>
    </a>
  );
};

/** The post window before the post is known: its frame, with grey bars for the words. */
export const PostWindowSkeleton = ({ className }: { className?: string }) => (
  <Window
    label="x.com/…"
    icon={<XLogo className="size-2.5" />}
    className={className}
    bodyClassName="flex flex-col gap-2.5"
  >
    <Skeleton className="h-8 w-40 rounded-none" />
    <Skeleton className="h-4 w-full rounded-none" />
    <Skeleton className="h-4 w-3/4 rounded-none" />
  </Window>
);
