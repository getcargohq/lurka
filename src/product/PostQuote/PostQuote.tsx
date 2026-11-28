import { formatDate } from '@/lib/format';
import { buildPostURL } from '@/lib/postURL';
import type { PostCard } from '@/types';

type PostQuoteProps = {
  post: PostCard;
};

/** The post itself: who wrote it, when, and what it says, linked to X. */
export const PostQuote = ({ post }: PostQuoteProps) => (
  <article className="flex flex-col gap-3 rounded-2xl border bg-card p-5">
    <header className="flex items-center justify-between gap-3 text-sm">
      <span className="min-w-0 truncate">
        <b className="font-semibold">
          {post.authorName !== '' ? post.authorName : post.authorHandle}
        </b>{' '}
        <span className="text-muted-foreground">@{post.authorHandle}</span>
      </span>
      <a
        href={buildPostURL(post.authorHandle, post.postID)}
        target="_blank"
        rel="noreferrer"
        className="shrink-0 text-xs text-muted-foreground hover:text-foreground hover:underline"
      >
        {formatDate(post.createdAt)} on X
      </a>
    </header>
    <p className="text-base leading-relaxed whitespace-pre-line">{post.text}</p>
  </article>
);
