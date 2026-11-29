import { ArrowRightIcon } from 'lucide-react';
import Link from 'next/link';
import { buildResultPath } from '@/lib/routes';
import { SortedByTypeSafe } from '@/product/Brand';
import { TiltCard } from '@/product/TiltCard';
import type { Leaderboard, PostSummary } from '@/types';
import { AgentSection } from './AgentSection';
import { BoardTeaser } from './BoardTeaser';
import { FirstAnswerCard } from './FirstAnswerCard';
import { HeroProof } from './HeroProof';
import { HowItWorks } from './HowItWorks';
import { PasteBox } from './PasteBox';
import { PrivacyPanel } from './PrivacyPanel';
import { ProofCard } from './ProofCard';
import { Questions } from './Questions';
import { RecentReads } from './RecentReads';
import { ShareCardSection } from './ShareCardSection';

type LandingProps = {
  /** The latest public read with the most people who could buy, or null before the first. */
  featured: PostSummary | null;
  /** Other recent public reads with buyers, newest first. */
  others: PostSummary[];
  /** Posts checked publicly in the last seven days. */
  weeklyCheckCount: number;
  /** This week's board: its top three show on the page. */
  board: Leaderboard;
  now: number;
};

/** The public home page: the paste box, a real answer as proof, recent answers, and the FAQ. */
export const Landing = ({ featured, others, weeklyCheckCount, board, now }: LandingProps) => (
  <>
    <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-4 pb-14 md:grid-cols-2 md:gap-14 md:px-8 md:pt-12 md:pb-20">
      <div className="flex min-w-0 flex-col gap-5 md:gap-6">
        <h1 className="text-4xl leading-tight font-semibold tracking-tighter text-balance md:text-5xl">
          Find <span className="text-buyer-text">buyers</span> lurking in your audience.
        </h1>
        <p className="max-w-md text-base leading-relaxed text-pretty text-secondary-foreground md:text-lg">
          Paste a post on X. Lurka reads everyone who replied, reposted or quoted it and tells you
          how many could buy from you. About a minute, free, no sign-up.
        </p>
        <PasteBox />
        {featured !== null ? (
          <Link
            href={buildResultPath(featured.post.postID)}
            className="inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium underline-offset-4 hover:underline"
          >
            No post handy? See a real answer
            <ArrowRightIcon className="size-3.5" aria-hidden="true" />
          </Link>
        ) : null}
        <HeroProof board={board} weeklyCheckCount={weeklyCheckCount} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          <SortedByTypeSafe />
          <span>Nobody is named until you sign in</span>
        </div>
      </div>
      {featured !== null ? (
        <TiltCard className="min-w-0">
          <ProofCard summary={featured} now={now} />
        </TiltCard>
      ) : (
        <TiltCard className="min-w-0">
          <FirstAnswerCard />
        </TiltCard>
      )}
    </section>
    {others.length > 0 ? <RecentReads summaries={others} now={now} /> : null}
    <HowItWorks />
    {featured !== null ? <ShareCardSection summary={featured} /> : null}
    <BoardTeaser board={board} />
    <AgentSection />
    <PrivacyPanel />
    <Questions />
  </>
);
