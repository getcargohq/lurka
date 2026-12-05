import Link from 'next/link';
import { formatAuthor } from '@/lib/platform';
import type { AuthorLink, PostCard } from '@/types';

/** Under an answer: the author's page, with every one of their posts Lurka answered. */
export const AuthorPostsLink = ({ post, link }: { post: PostCard; link: AuthorLink }) => (
  <Link href={link.path} className="underline underline-offset-4 hover:text-foreground">
    All {link.postCount} of {formatAuthor(post.postID, post.authorHandle, post.authorName)}’s posts
    checked
  </Link>
);
