import { formatLongDate } from '@/lib/format';
import { publicConfig } from '@/lib/lurkaConfig';
import { BoardWindow } from '@/product/BoardWindow';
import { SortedByJev } from '@/product/Brand';
import { pageColumn } from '@/product/PageColumn';
import { PasteBox } from '@/product/PasteBox';
import type { Leaderboard, PostSummary } from '@/types';

type LeaderboardScreenProps = {
  board: Leaderboard;
  latest: PostSummary | null;
  now: number;
};

/**
 * This week's public reads on X, ranked by the people who engaged and could buy, not views:
 * every post on the board, open spots while it is young, and the newest check.
 */
export const LeaderboardScreen = ({ board, latest, now }: LeaderboardScreenProps) => (
  <section className={`${pageColumn} flex flex-col gap-8 pt-8 md:pt-12`}>
    <div className="flex flex-col items-center gap-3 text-center">
      <h1 className="max-w-3xl text-4xl leading-tight font-semibold tracking-tighter text-balance md:text-6xl">
        This week&apos;s top posts
      </h1>
      <p className="max-w-xl text-base leading-relaxed text-pretty text-secondary-foreground md:text-lg">
        Every post checked on Lurka since Monday, {formatLongDate(board.weekStart)}, ranked by the
        people who engaged and could buy. Not views. It starts over every Monday.
      </p>
    </div>
    <BoardWindow
      posts={board.posts}
      latest={latest}
      now={now}
      openSpots={Math.max(0, publicConfig.leaderboardOpenSpots - board.posts.length)}
      empty={
        <div className="flex flex-col items-start gap-5 px-4 py-8 md:px-6 md:py-10">
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
              This week’s board is empty. Be on it.
            </h2>
            <p className="max-w-lg text-sm leading-relaxed text-pretty text-muted-foreground md:text-base">
              No post with buyers has been checked since Monday. Paste a launch post and it takes
              the first spot.
            </p>
          </div>
          <PasteBox isFramed />
        </div>
      }
    />
    <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
      <SortedByJev />
      <span>Numbers only: nobody who engaged is named here.</span>
    </p>
  </section>
);
