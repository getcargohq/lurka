import { cn } from '@cargo-ai/ui/lib/utils';
import { Skeleton } from '@cargo-ai/ui/primitives/skeleton';
import {
  ExternalLinkIcon,
  EyeIcon,
  type LucideIcon,
  MessageCircleIcon,
  QuoteIcon,
  Repeat2Icon,
  ThumbsUpIcon
} from 'lucide-react';
import { formatCompact, formatCount } from '@/lib/format';
import {
  formatHandle,
  formatPostHost,
  getCountLabels,
  getNetworkHost,
  getPlatform,
  getPlatformName
} from '@/lib/platform';
import { buildPostURL } from '@/lib/postURL';
import { NetworkLogo } from '@/product/Brand';
import { PersonAvatar } from '@/product/PersonAvatar';
import { Window } from '@/product/Window';
import type { CountLabels, Platform, PostCard } from '@/types';

/** The icon beside each count, matching the network's names for them in `getCountLabels`. */
const COUNT_ICONS: Record<Platform, Record<keyof CountLabels, LucideIcon>> = {
  x: { replies: MessageCircleIcon, reposts: Repeat2Icon, quotes: QuoteIcon },
  linkedin: { replies: MessageCircleIcon, reposts: ThumbsUpIcon, quotes: Repeat2Icon }
};

type PostWindowProps = {
  post: PostCard;
  /** Views beside the replies, reposts and quotes. */
  hasViews?: boolean;
  /** Off where the window sits in a picture hidden from assistive tech: clickable, not tabbable. */
  isFocusable?: boolean;
  className?: string;
};

/**
 * A post in the window look: its address, who wrote it, the words and how people engaged, in
 * its network's words. The whole window opens the post on its network in a new tab.
 */
export const PostWindow = ({
  post,
  hasViews = false,
  isFocusable = true,
  className
}: PostWindowProps) => {
  const platform = getPlatform(post.postID);
  const shownHandle = formatHandle(post.authorHandle);
  const name = post.authorName !== '' ? post.authorName : shownHandle;
  const labels = getCountLabels(post.postID);
  const icons = COUNT_ICONS[platform];
  const stats = [
    { label: labels.replies, icon: icons.replies, value: formatCount(post.replyCount) },
    { label: labels.reposts, icon: icons.reposts, value: formatCount(post.repostCount) },
    { label: labels.quotes, icon: icons.quotes, value: formatCount(post.quoteCount) }
  ];
  const shown =
    hasViews === true && platform === 'x'
      ? [...stats, { label: 'views', icon: EyeIcon, value: formatCompact(post.viewCount) }]
      : stats;
  return (
    <a
      href={buildPostURL(post.authorHandle, post.postID)}
      target="_blank"
      rel="noopener noreferrer"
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
              {formatPostHost(post.postID, post.authorHandle)}
            </span>
            <ExternalLinkIcon
              className="size-2.5 opacity-0 transition-opacity group-hover/post:opacity-100 group-focus-visible/post:opacity-100"
              aria-hidden="true"
            />
          </span>
        }
        icon={<NetworkLogo platform={platform} className="size-2.5" />}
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
            {shownHandle !== '' ? (
              <span className="truncate text-xs text-muted-foreground">{shownHandle}</span>
            ) : null}
          </span>
        </span>
        <p className="mt-2 mb-3 line-clamp-3 text-sm leading-snug">{post.text}</p>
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
      <span className="sr-only">, opens on {getPlatformName(platform)}</span>
    </a>
  );
};

/** The post window before the post is known: its network's frame, with grey bars for the words. */
export const PostWindowSkeleton = ({
  postID,
  className
}: {
  postID: string;
  className?: string;
}) => {
  const platform = getPlatform(postID);
  return (
    <Window
      label={`${getNetworkHost(platform)}/…`}
      icon={<NetworkLogo platform={platform} className="size-2.5" />}
      className={className}
      bodyClassName="flex flex-col gap-2.5"
    >
      <Skeleton className="h-8 w-40 rounded-none" />
      <Skeleton className="h-4 w-full rounded-none" />
      <Skeleton className="h-4 w-3/4 rounded-none" />
    </Window>
  );
};
