import { cn } from '@cargo-ai/ui/lib/utils';
import type { ReactNode } from 'react';
import { PostWindow, PostWindowSkeleton } from '@/product/PostWindow';
import type { PostCard } from '@/types';

type PostStatementProps = {
  /** The post, or null while it is not known yet. */
  post: PostCard | null;
  /** A small monospace line above the heading, such as how far the read is. */
  eyebrow?: string;
  /** The big pink number, or null for a heading in words. */
  number: string | null;
  sentence: ReactNode;
  /** Under the heading: the next step, the steps of a read, or why it stopped. */
  children?: ReactNode;
};

/** The left column of every post page: the post, one statement about it, and what comes next. */
export const PostStatement = ({
  post,
  eyebrow,
  number,
  sentence,
  children
}: PostStatementProps) => (
  <div className="flex min-w-0 flex-col gap-6 md:gap-7">
    {post !== null ? (
      <PostWindow post={post} hasViews className="w-full max-w-md" />
    ) : (
      <PostWindowSkeleton className="w-full max-w-md" />
    )}
    <div className="flex flex-col gap-2">
      {eyebrow !== undefined ? (
        <span className="font-mono text-xs text-muted-foreground tabular-nums">{eyebrow}</span>
      ) : null}
      <h1 className="flex flex-col">
        {number !== null ? (
          <span className="text-8xl leading-none font-semibold tracking-tighter text-buyer-text tabular-nums lg:text-9xl">
            {number}
          </span>
        ) : null}{' '}
        <span
          className={cn(
            'font-semibold tracking-tight',
            number !== null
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
