import Link from 'next/link';
import { getAuthorName } from '@/lib/authorMetadata';
import { formatCount, pluralize } from '@/lib/format';
import { formatHandle, getPlatform, getPlatformName } from '@/lib/platform';
import { buildAuthorPath, LEADERBOARD_PATH } from '@/lib/routes';
import { PAGE_COLUMN } from '@/lib/styles';
import { BoardWindow } from '@/product/BoardWindow';
import { SortedByJev } from '@/product/Brand';
import { PasteBox } from '@/product/PasteBox';
import { PersonAvatar } from '@/product/PersonAvatar';
import type { AuthorOverview } from '@/types';

type AuthorScreenProps = {
  author: AuthorOverview;
  now: number;
};

/**
 * One author's page: who they are, what Lurka found across their posts, every post ranked by the
 * people who could buy, each opening its answer, and the paste box for the reader's own post.
 */
export const AuthorScreen = ({ author, now }: AuthorScreenProps) => {
  const name = getAuthorName(author);
  const handle = formatHandle(author.handle);
  const network = getPlatformName(getPlatform(author.handle));
  return (
    <section className={`${PAGE_COLUMN} flex flex-col gap-8 pt-8 md:pt-12`}>
      <header className="flex max-w-3xl flex-col items-start gap-4">
        <span className="flex items-center gap-3">
          <PersonAvatar name={name} seed={author.handle} picture={author.imageURL} size="xl" />
          <span className="flex min-w-0 flex-col leading-tight">
            <b className="truncate font-semibold">{name}</b>
            {handle !== '' ? (
              <span className="truncate text-sm text-muted-foreground">{handle}</span>
            ) : null}
          </span>
        </span>
        <h1 className="text-4xl leading-tight font-semibold tracking-tighter text-balance md:text-5xl">
          Who could buy from {name}’s posts
        </h1>
        <p className="text-lg leading-relaxed text-pretty text-secondary-foreground">
          {pluralize(author.posts.length, 'post', 'posts')} on {network} checked on Lurka. Of the{' '}
          {pluralize(author.engaged, 'person', 'people')} who engaged,{' '}
          <b className="font-semibold text-buyer-text">{formatCount(author.couldBuy)}</b> could buy.
        </p>
      </header>
      <BoardWindow
        posts={author.posts}
        latest={author.latest}
        now={now}
        address={`lurka.ai${buildAuthorPath(author.handle)}`}
        listLabel={`${name}’s posts`}
        empty={null}
        more={
          <Link href={LEADERBOARD_PATH} className="shrink-0 underline underline-offset-4">
            This week’s board
          </Link>
        }
      />
      <div className="flex max-w-3xl flex-col items-start gap-4">
        <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
          Who could buy from your posts?
        </h2>
        <PasteBox placeholder="Paste a link to your X or LinkedIn post" isFramed />
      </div>
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <SortedByJev />
        <span>Numbers only: nobody who engaged is named here.</span>
      </p>
    </section>
  );
};
