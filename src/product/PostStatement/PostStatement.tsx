import { cn } from '@cargo-ai/ui/lib/utils';
import type { ReactNode } from 'react';
import { PostWindow, PostWindowSkeleton } from '@/product/PostWindow';
import type { PostCard } from '@/types';

type PostStatementProps = {
  /** Which post, so the frame shown before it is known is its network's. */
  postID: string;
  /** The post, or null while it is not known yet. */
  post: PostCard | null;
  /** A small monospace line above the heading, such as how far the read is. */
  eyebrow?: string;
  /** The big pink number, or null for a heading in words. */
  number: string | null;
  sentence: ReactNode;
  /**
   * The number above the sentence (the public pages), or beside it, smaller, as on the share
   * cover (the app, where the frame beside it is shorter).
   */
  layout?: 'stacked' | 'inline';
  /** Under the heading: the next step, the steps of a read, or why it stopped. */
  children?: ReactNode;
};

/** The left column of every post page: the post, one statement about it, and what comes next. */
export const PostStatement = ({
  postID,
  post,
  eyebrow,
  number,
  sentence,
  layout = 'stacked',
  children
}: PostStatementProps) => (
  <div className="flex min-w-0 flex-col gap-6 md:gap-7">
    {post !== null ? (
      <PostWindow post={post} hasViews className="w-full max-w-md" />
    ) : (
      <PostWindowSkeleton postID={postID} className="w-full max-w-md" />
    )}
    <div className="flex flex-col gap-2">
      {eyebrow !== undefined ? (
        <span className="font-mono text-xs text-muted-foreground tabular-nums">{eyebrow}</span>
      ) : null}
      <h1 className={layout === 'inline' ? 'flex items-center gap-4' : 'flex flex-col'}>
        {number !== null ? (
          <span
            className={cn(
              'leading-none font-semibold tracking-tighter text-buyer-text tabular-nums',
              layout === 'inline' ? 'text-7xl lg:text-8xl' : 'text-8xl lg:text-9xl'
            )}
          >
            {number}
          </span>
        ) : null}{' '}
        <span
          className={cn(
            'font-semibold tracking-tight',
            number !== null && layout === 'inline'
              ? 'text-2xl leading-tight'
              : number !== null
                ? 'mt-1 text-2xl leading-tight text-balance lg:text-3xl'
                : 'text-4xl leading-tight tracking-tighter lg:text-5xl'
          )}
        >
          {sentence}
        </span>
      </h1>
    </div>
    {children}
  </div>
);
