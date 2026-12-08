import { getNewestSummary } from '@/lib/board';
import { EXAMPLE_SUMMARY } from '@/lib/explainer';
import { PAGE_COLUMN } from '@/lib/styles';
import { SortedByJev } from '@/product/Brand';
import { PasteBox } from '@/product/PasteBox';
import { PixelSky } from '@/product/PixelSky';
import { ProductHuntWelcome } from '@/product/ProductHuntWelcome';
import type { Leaderboard, PostSummary } from '@/types';
import { AgentSection } from './AgentSection';
import { ExplainerMachine } from './ExplainerMachine';
import { Questions } from './Questions';
import { TopPosts } from './TopPosts';

type LandingProps = {
  /** The latest public read with the most people who could buy, or null before the first. */
  featured: PostSummary | null;
  /** Other recent public reads with buyers, newest first. */
  others: PostSummary[];
  /** This week's board. */
  board: Leaderboard;
  now: number;
};

/**
 * The public home page: the headline and the paste box, a real answer replayed as the
 * explainer, this week's top posts, the agent line, the FAQ, and the paste box again.
 */
export const Landing = ({ featured, others, board, now }: LandingProps) => {
  const recent = featured !== null ? [featured, ...others] : others;
  const latest = getNewestSummary(recent);
  return (
    <>
      <section className={`${PAGE_COLUMN} flex flex-col items-center pt-8 text-center md:pt-12`}>
        <ProductHuntWelcome className="mb-6" />
        <h1 className="max-w-3xl text-5xl leading-none font-semibold tracking-tighter text-balance md:text-7xl">
          Find buyers engaged with your posts
        </h1>
        <p className="mt-4 mb-7 max-w-2xl text-lg leading-relaxed text-pretty text-secondary-foreground md:text-xl">
          Paste a post on X or LinkedIn. Lurka reads everyone who engaged with it and tells you how
          many could buy from you. About a minute, free, no sign-up.
        </p>
        <PasteBox
          placeholder="Paste a link to your X or LinkedIn post"
          isFramed
          className="text-left"
        />
        <SortedByJev className="mt-4 text-sm" />
      </section>
      <section id="how" aria-label="How it works" className={`${PAGE_COLUMN} mt-12 scroll-mt-20`}>
        <p
          className={
            featured !== null ? 'sr-only' : 'mb-3 text-center text-sm text-muted-foreground'
          }
        >
          {featured !== null
            ? 'Lurka reads everyone who engaged with a post on X or LinkedIn, and Jev sorts out who could buy.'
            : 'An example, until the first post is checked here.'}
        </p>
        <ExplainerMachine summary={featured !== null ? featured : EXAMPLE_SUMMARY} />
      </section>
      <TopPosts board={board} latest={latest} now={now} />
      <AgentSection />
      <Questions />
      <section className={`${PAGE_COLUMN} mt-28`}>
        <div className="relative isolate flex flex-col items-center gap-7 overflow-hidden border-2 border-window-edge bg-secondary px-4.5 py-20 text-center shadow-window-lg md:py-24">
          <PixelSky
            seed={23}
            isFlipped
            fadeFrom={0.12}
            fadeTo={0.74}
            edgeClouds={1}
            className="-z-10"
          />
          <h2 className="max-w-2xl text-4xl leading-tight font-semibold tracking-tighter text-balance md:text-5xl">
            Who could buy from your last post?
          </h2>
          <PasteBox
            placeholder="Paste a link to your X or LinkedIn post"
            fieldLabel="A link to your last post on X or LinkedIn"
            isFramed
            className="text-left"
          />
        </div>
      </section>
    </>
  );
};
