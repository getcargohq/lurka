import Link from 'next/link';
import { buildGuidePath, LEADERBOARD_PATH } from '@/lib/routes';
import { PAGE_COLUMN } from '@/lib/styles';
import { BoardWindow } from '@/product/BoardWindow';
import { SortedByJev } from '@/product/Brand';
import { PasteBox } from '@/product/PasteBox';
import type { Guide, PostSummary, RankedPost } from '@/types';

type GuideScreenProps = {
  guide: Guide;
  /** Real public answers with the most people who could buy. */
  proof: RankedPost[];
  /** The newest public check, for the line under the proof, or null before the first. */
  latest: PostSummary | null;
  otherGuides: Guide[];
  now: number;
};

const LINK_CLASS =
  'font-medium text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground';

/**
 * A guide for one search: the answer as the headline with the paste box under it, the method by
 * hand and why it is slow, how Lurka does it, real answers as proof, and the other guides.
 */
export const GuideScreen = ({ guide, proof, latest, otherGuides, now }: GuideScreenProps) => (
  <article className={`${PAGE_COLUMN} flex flex-col gap-14 pt-8 md:pt-12`}>
    <header className="flex max-w-3xl flex-col items-start gap-5">
      <h1 className="text-4xl leading-tight font-semibold tracking-tighter text-balance md:text-5xl">
        {guide.heading}
      </h1>
      <p className="text-lg leading-relaxed text-pretty text-secondary-foreground">{guide.lede}</p>
      <PasteBox placeholder="Paste a link to your X or LinkedIn post" isFramed className="mt-2" />
      <SortedByJev className="text-sm" />
    </header>
    <div className="flex max-w-3xl flex-col gap-10">
      {guide.sections.map((section) => (
        <section key={section.heading} className="flex flex-col gap-4">
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">{section.heading}</h2>
          {section.paragraphs.map((paragraph) => (
            <p
              key={paragraph}
              className="text-base leading-relaxed text-pretty text-secondary-foreground md:text-lg"
            >
              {paragraph}
            </p>
          ))}
          {section.steps.length > 0 ? (
            <ol className="flex list-decimal flex-col gap-2 pl-6 text-base leading-relaxed text-pretty text-secondary-foreground marker:text-muted-foreground md:text-lg">
              {section.steps.map((step) => (
                <li key={step} className="pl-1">
                  {step}
                </li>
              ))}
            </ol>
          ) : null}
        </section>
      ))}
    </div>
    <section aria-labelledby="proof-heading" className="flex max-w-3xl flex-col gap-4">
      <h2 id="proof-heading" className="text-2xl font-semibold tracking-tight md:text-3xl">
        {guide.proofHeading}
      </h2>
      <p className="text-base leading-relaxed text-pretty text-secondary-foreground md:text-lg">
        {guide.proofText}
      </p>
      <BoardWindow
        posts={proof}
        latest={latest}
        now={now}
        empty={
          <p className="px-3 py-6 text-sm text-muted-foreground md:px-4">
            No post has been checked here yet. Paste yours above to be the first.
          </p>
        }
        more={
          proof.length === 0 ? null : (
            <Link href={LEADERBOARD_PATH} className="shrink-0 underline underline-offset-4">
              This week’s board
            </Link>
          )
        }
      />
    </section>
    <nav aria-labelledby="guides-heading" className="flex max-w-3xl flex-col gap-3">
      <h2 id="guides-heading" className="text-lg font-semibold tracking-tight">
        More guides
      </h2>
      <ul className="flex flex-col gap-2 text-base">
        {otherGuides.map((entry) => (
          <li key={entry.slug}>
            <Link href={buildGuidePath(entry.slug)} className={LINK_CLASS}>
              {entry.heading}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  </article>
);
