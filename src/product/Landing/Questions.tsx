import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '@cargo-ai/ui/primitives/accordion';
import { CircleHelpIcon } from 'lucide-react';
import { SectionTag } from './SectionTag';

const questions = [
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
 * The FAQ as Olna draws it, in this page's own column: a pill and the title on the left, the
 * questions on the right, all closed.
 */
export const Questions = () => (
  <section
    id="faq"
    aria-labelledby="faq-heading"
    className="mx-auto grid max-w-6xl scroll-mt-6 items-start gap-8 px-4 pt-8 pb-20 md:grid-cols-5 md:gap-12 md:px-8"
  >
    <div className="flex flex-col gap-4 md:sticky md:top-24 md:col-span-2">
      <SectionTag icon={CircleHelpIcon}>FAQ</SectionTag>
      <h2
        id="faq-heading"
        className="text-3xl font-semibold tracking-tight text-balance md:text-4xl"
      >
        What people ask first
      </h2>
    </div>
    <Accordion type="single" collapsible className="w-full md:col-span-3">
      {questions.map((entry) => (
        <AccordionItem key={entry.question} value={entry.question}>
          <AccordionTrigger className="py-5 text-base font-semibold">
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
