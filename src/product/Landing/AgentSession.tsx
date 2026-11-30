'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { getStringSeed } from '@/lib/pixelArt';
import { CopyButton } from '@/product/CopyButton';
import { PixelFace } from '@/product/PixelFace';
import { Window } from '@/product/Window';

type AgentSessionProps = {
  prompt: string;
};

/** A made-up session: roles and companies only, never anyone's name. */
const sampleBuyers = [
  {
    role: 'RevOps lead',
    company: 'Northwind',
    said: 'Replied “does it sync with our CRM?”',
    warmth: 82
  },
  {
    role: 'Head of Sales',
    company: 'Acme Labs',
    said: 'Quoted “we need this for our SDRs”',
    warmth: 74
  },
  { role: 'Growth lead', company: 'Brightline', said: 'Reposted it', warmth: 41 }
];

/** What shows, in order, after the prompt is typed: cost, yes, the count, three rows, the CSV line. */
const lastStep = 7;
/** Milliseconds before each step shows, counted from the one before. */
const stepDelays = [0, 700, 900, 800, 450, 450, 450, 650];
const typingDelay = 26;

/**
 * The sample session in a coding agent, played once when it scrolls into view: the prompt types
 * out, the agent states the cost, the user says yes, and the buyers arrive one by one. Every
 * line is laid out from the start, so nothing below moves; less motion shows the end at once.
 */
export const AgentSession = ({ prompt }: AgentSessionProps) => {
  const windowRef = useRef<HTMLDivElement>(null);
  const [play, setPlay] = useState({ typed: 0, step: -1 });

  useEffect(() => {
    const element = windowRef.current;
    if (element === null) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches === true) {
      setPlay({ typed: prompt.length, step: lastStep });
      return;
    }
    const timers: number[] = [];
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting === true) === false) return;
        observer.disconnect();
        setPlay({ typed: 0, step: 0 });
        Array.from({ length: prompt.length }).forEach((_, index) => {
          timers.push(
            window.setTimeout(
              () => setPlay({ typed: index + 1, step: 0 }),
              300 + index * typingDelay
            )
          );
        });
        const typedAt = 300 + prompt.length * typingDelay;
        stepDelays.slice(1).reduce((at, delay, index) => {
          const shownAt = at + delay;
          timers.push(
            window.setTimeout(() => setPlay({ typed: prompt.length, step: index + 1 }), shownAt)
          );
          return shownAt;
        }, typedAt);
      },
      { threshold: 0.35 }
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      timers.forEach((timer) => {
        window.clearTimeout(timer);
      });
    };
  }, [prompt]);

  const isShown = (step: number) => play.step >= step;

  return (
    <div ref={windowRef} className="min-w-0 md:col-span-7">
      <Window
        label={
          <span className="flex items-center gap-2">
            Claude Code, Cursor, Codex or Grok Bot
            <span className="opacity-60">· sample session</span>
          </span>
        }
        shadow="md"
        bodyClassName="p-0"
      >
        <ol
          className="flex flex-col gap-4 p-4 md:p-5"
          aria-label="A sample conversation: you ask your agent, it shows the cost, you say yes, it lists who could buy"
        >
          <Turn speaker="you" isShown>
            <span className="flex w-fit max-w-full flex-col items-start gap-2 rounded-2xl rounded-tl-sm bg-card px-3.5 py-2.5 font-sans text-sm">
              <span className="relative">
                <span className="invisible">{prompt}</span>
                <span className="absolute inset-0">
                  {prompt.slice(0, play.step < 0 ? prompt.length : play.typed)}
                  {play.step === 0 && play.typed < prompt.length ? (
                    <span
                      className="ml-px inline-block h-4 w-1.5 translate-y-0.5 animate-pulse bg-foreground"
                      aria-hidden="true"
                    />
                  ) : null}
                </span>
              </span>
              <CopyButton text={prompt} label="Copy" />
            </span>
          </Turn>
          <Turn speaker="agent" isShown={isShown(1)}>
            <span className="font-sans text-sm text-secondary-foreground">
              Runs <span className="font-mono text-xs text-foreground">npx lurka-ai check</span> on
              your post: 121 people engaged. Sorting them costs about 2.7 to 6.1 credits. Go on?
            </span>
          </Turn>
          <Turn speaker="you" isShown={isShown(2)}>
            <span className="w-fit rounded-2xl rounded-tl-sm bg-card px-3.5 py-2 font-sans text-sm">
              Yes
            </span>
          </Turn>
          <Turn speaker="agent" isShown={isShown(3)}>
            <span className="font-sans text-lg font-semibold">
              <span className="text-buyer-text">29 could buy</span>, of 121 who engaged. The
              warmest:
            </span>
            <ul className="flex flex-col border border-window-edge bg-card">
              {sampleBuyers.map((buyer, index) => (
                <li
                  key={buyer.role}
                  className={cn(
                    'flex items-center gap-3 border-b border-foreground/15 px-3 py-2 transition duration-500 last:border-b-0 motion-reduce:transition-none',
                    isShown(4 + index) === true
                      ? 'translate-x-0 opacity-100'
                      : '-translate-x-3 opacity-0'
                  )}
                >
                  <PixelFace seed={getStringSeed(buyer.role)} className="size-8 shrink-0" isBuyer />
                  <span className="flex min-w-0 flex-1 flex-col font-sans">
                    <span className="text-sm font-medium">
                      {buyer.role}{' '}
                      <span className="font-normal text-muted-foreground">at {buyer.company}</span>
                    </span>
                    <span className="truncate text-xs text-secondary-foreground">{buyer.said}</span>
                  </span>
                  <span className="shrink-0 font-semibold text-buyer-text tabular-nums">
                    {buyer.warmth}
                  </span>
                </li>
              ))}
            </ul>
            <span
              className={cn(
                'text-muted-foreground transition-opacity duration-500 motion-reduce:transition-none',
                isShown(lastStep) === true ? 'opacity-100' : 'opacity-0'
              )}
            >
              26 more in a CSV. Next: draft a reply to the 3 warmest, or find their work emails.
            </span>
          </Turn>
        </ol>
      </Window>
    </div>
  );
};

/** One message: who speaks, in the monospace face, then what they said, faded in when its turn comes. */
const Turn = ({
  speaker,
  isShown,
  children
}: {
  speaker: 'you' | 'agent';
  isShown: boolean;
  children: ReactNode;
}) => (
  <li
    className={cn(
      'flex gap-3 transition duration-500 motion-reduce:transition-none',
      isShown === true ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0'
    )}
  >
    <span className="w-12 shrink-0 pt-2 text-muted-foreground">{speaker}</span>
    <span className="flex min-w-0 flex-1 flex-col gap-2.5">{children}</span>
  </li>
);
