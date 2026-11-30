import type { ReactNode } from 'react';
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

const bubble = 'rounded-2xl rounded-tl-sm bg-card font-sans text-sm';

/** The sample session in a coding agent, shown in full: the prompt, the cost, yes, the buyers. */
export const AgentSession = ({ prompt }: AgentSessionProps) => (
  <Window
    label={
      <span className="flex items-center gap-2">
        Claude Code, Cursor, Codex or Grok Bot
        <span className="opacity-60">· sample session</span>
      </span>
    }
    shadow="md"
    className="mx-auto w-full max-w-3xl"
    bodyClassName="p-0"
  >
    <ol
      className="flex flex-col gap-4 p-4 md:p-5"
      aria-label="A sample conversation: you ask your agent, it shows the cost, you say yes, it lists who could buy"
    >
      <Turn speaker="you">
        <span className={`${bubble} relative w-fit max-w-full py-2.5 pr-20 pl-3.5`}>
          {prompt}
          <span className="absolute top-1.5 right-1.5">
            <CopyButton text={prompt} label="Copy" accessibleLabel="Copy the prompt" isCompact />
          </span>
        </span>
      </Turn>
      <Turn speaker="agent">
        <span className="font-sans text-sm text-secondary-foreground">
          Runs <span className="font-mono text-xs text-foreground">npx lurka-ai check</span> on your
          post: 121 people engaged. Sorting them costs about 2.7 to 6.1 credits. Go on?
        </span>
      </Turn>
      <Turn speaker="you">
        <span className={`${bubble} w-fit px-3.5 py-2`}>Yes</span>
      </Turn>
      <Turn speaker="agent">
        <span className="font-sans text-lg font-semibold">
          <span className="text-buyer-text">29 could buy</span>, of 121 who engaged. The warmest:
        </span>
        <ul className="flex flex-col border border-window-edge bg-card">
          {sampleBuyers.map((buyer) => (
            <li
              key={buyer.role}
              className="flex items-center gap-3 border-b border-foreground/15 px-3 py-2 last:border-b-0"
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
        <span className="text-muted-foreground">
          26 more in a CSV. Next: draft a reply to the 3 warmest, or find their work emails.
        </span>
      </Turn>
    </ol>
  </Window>
);

/** One message: who speaks, in the monospace face, then what they said. */
const Turn = ({ speaker, children }: { speaker: 'you' | 'agent'; children: ReactNode }) => (
  <li className="flex gap-3">
    <span className="w-12 shrink-0 pt-2 text-muted-foreground">{speaker}</span>
    <span className="flex min-w-0 flex-1 flex-col gap-2.5">{children}</span>
  </li>
);
