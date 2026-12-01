import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '@cargo-ai/ui/primitives/accordion';
import Link from 'next/link';
import { PAGE_COLUMN } from '@/lib/styles';

const QUESTIONS = [
  {
    question: 'Do I need an account?',
    answer:
      'No, the answer is free and public. You sign in with Cargo only to see who the people are.'
  },
  {
    question: 'Why not likes?',
    answer:
      'X made likes private in 2024. Replies, reposts and quotes are public and carry more intent anyway.'
  },
  {
    question: 'Who decides who could buy?',
    answer:
      'TypeSafe reads each profile against who you sell to, guessed from your own profile. You can change it.'
  },
  {
    question: 'Does it post or message anyone?',
    answer: 'Never. It reads public engagement and shows it to you. You reply yourself.'
  },
  {
    question: 'Why is a post on the leaderboard?',
    answer:
      'Every post checked on Lurka this week is ranked by the people who could buy. It shows the post and the counts, never anyone who engaged.'
  }
];

/**
 * The FAQ: the title on the left, pinned below the header while the questions on the right scroll
 * past, and the questions closed.
 */
export const Questions = () => (
  <section
    id="faq"
    aria-labelledby="faq-heading"
    className={`${PAGE_COLUMN} grid scroll-mt-20 items-start gap-6 pt-24 md:grid-cols-12 md:gap-14`}
  >
    <div className="flex flex-col gap-3 md:sticky md:top-24 md:col-span-5">
      <h2
        id="faq-heading"
        className="text-3xl font-semibold tracking-tight text-balance md:text-4xl"
      >
        What people ask first
      </h2>
      <p className="max-w-sm text-base text-pretty text-secondary-foreground">
        Short answers. For anything else, reply to{' '}
        <a
          href="https://x.com/lurka_ai"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground"
        >
          @lurka_ai
        </a>{' '}
        or read{' '}
        <Link
          href="/#how"
          className="font-medium text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground"
        >
          how it works
        </Link>
        .
      </p>
    </div>
    <Accordion type="single" collapsible className="w-full border-t md:col-span-7">
      {QUESTIONS.map((entry) => (
        <AccordionItem key={entry.question} value={entry.question}>
          <AccordionTrigger className="-mx-3 px-3 py-5 text-base font-semibold">
            {entry.question}
          </AccordionTrigger>
          <AccordionContent className="text-base leading-relaxed text-pretty text-muted-foreground">
            {entry.answer}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  </section>
);
