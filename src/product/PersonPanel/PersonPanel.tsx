'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { Button } from '@cargo-ai/ui/primitives/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@cargo-ai/ui/primitives/sheet';
import { CheckIcon, CopyIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { normalizeError } from '@/lib/errors';
import { formatCompact, formatShortDate, summarizePostText } from '@/lib/format';
import { copyFeedbackDuration } from '@/lib/timing';
import { XLogo } from '@/product/Brand';
import { ReachThem } from '@/product/PeopleTable';
import { PersonAvatar } from '@/product/PersonAvatar';
import { WarmthMeter } from '@/product/WarmthMeter';
import type { BoardPerson } from '@/types';

const kindLabels = { reply: 'Replied', quote: 'Quoted', repost: 'Reposted' } as const;

type PersonPanelProps = {
  person: BoardPerson | null;
  now: number;
  onClose: () => void;
};

/**
 * One person, opened from a row: their bio, where they work and how it is known, warmth, how
 * to reach them, why they could buy, and everything they did on the user's posts. Escape and
 * the close button shut it. Realreach sends nothing: the user replies on X.
 */
export const PersonPanel = ({ person, now, onClose }: PersonPanelProps) => (
  <Sheet
    open={person !== null}
    onOpenChange={(isOpen) => {
      if (isOpen === false) onClose();
    }}
  >
    <SheetContent side="right" className="flex w-full flex-col gap-0 bg-card p-0 sm:max-w-md">
      {person !== null ? <PanelContent person={person} now={now} /> : null}
    </SheetContent>
  </Sheet>
);

const PanelContent = ({ person, now }: { person: BoardPerson; now: number }) => {
  const reply = person.engagements.find((engagement) => engagement.replyID !== '');
  const replyHref =
    reply !== undefined
      ? `https://x.com/intent/post?in_reply_to=${encodeURIComponent(reply.replyID)}`
      : `https://x.com/${encodeURIComponent(person.handle)}`;
  const company = person.company;
  return (
    <>
      <SheetHeader className="flex-row items-start gap-3 p-5 pb-4">
        <PersonAvatar
          name={person.name}
          seed={person.handle}
          picture={person.profileImageURL}
          size="2xl"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 pr-8">
          <SheetTitle className="text-base font-semibold">{person.name}</SheetTitle>
          <SheetDescription className="text-xs">
            @{person.handle} · {formatCompact(person.followersCount)} followers
          </SheetDescription>
        </div>
      </SheetHeader>
      <div className="flex flex-1 flex-col gap-4.5 overflow-y-auto px-5 pb-5">
        {person.bio !== '' ? (
          <p className="text-sm leading-relaxed text-secondary-foreground">{person.bio}</p>
        ) : null}
        <dl
          className="grid items-center gap-y-2.5 text-sm"
          style={{ gridTemplateColumns: '80px minmax(0, 1fr)' }}
        >
          <dt className="text-muted-foreground">Works at</dt>
          <dd className="min-w-0">
            {company !== null ? (
              <>
                <b className="font-medium">{company.name}</b>{' '}
                <span className="text-faint">
                  · {company.source === 'bio' ? 'from bio' : 'from profile website'}
                </span>
              </>
            ) : (
              <span className="text-muted-foreground">Not named</span>
            )}
          </dd>
          <dt className="text-muted-foreground">Warmth</dt>
          <dd>
            <WarmthMeter warmth={person.warmth} isWide />
          </dd>
          <dt className="text-muted-foreground">Email</dt>
          <dd className="min-w-0">
            <ReachThem person={person} />
          </dd>
        </dl>
        <section className="flex flex-col gap-2 rounded-xl border bg-background p-3.5">
          <h3 className="text-xs font-medium text-muted-foreground">Why they could buy</h3>
          <ul className="flex flex-col gap-1.5">
            {person.reasons.map((reason) => (
              <li key={reason} className="flex gap-2 text-sm text-secondary-foreground">
                <CheckIcon
                  className="mt-0.5 size-3.5 shrink-0 text-buyer-text"
                  strokeWidth={2.5}
                  aria-hidden="true"
                />
                {reason}
              </li>
            ))}
          </ul>
        </section>
        <section className="flex flex-col gap-2.5">
          <h3 className="text-xs font-medium text-muted-foreground">With your posts</h3>
          <ol>
            {person.engagements.map((engagement, index) => (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: one person can repost and reply to the same post
                key={`${engagement.postID}-${engagement.kind}-${index}`}
                className="grid gap-2.5"
                style={{ gridTemplateColumns: '12px minmax(0, 1fr)' }}
              >
                <span className="flex flex-col items-center" aria-hidden="true">
                  <span
                    className={cn(
                      'mt-1.5 size-1.5 rounded-full',
                      engagement.text !== '' ? 'bg-foreground' : 'bg-faint'
                    )}
                  />
                  <span className="mt-1 w-px flex-1 bg-border" />
                </span>
                <span className="flex min-w-0 flex-col gap-1 pb-3.5">
                  <span className="text-xs text-muted-foreground">
                    <b className="font-medium text-foreground">{kindLabels[engagement.kind]}</b> ·{' '}
                    {formatShortDate(engagement.at, now)} · on “
                    {summarizePostText(engagement.postText, 44)}”
                  </span>
                  {engagement.text !== '' ? (
                    <span className="text-sm text-secondary-foreground">“{engagement.text}”</span>
                  ) : null}
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>
      <SheetFooter className="gap-2 border-t px-5 py-3.5">
        <div className="flex gap-2">
          <Button asChild>
            <a href={replyHref} target="_blank" rel="noreferrer">
              <XLogo className="text-primary-foreground" />
              Reply on X
            </a>
          </Button>
          {person.emailStatus === 'found' ? <CopyEmail email={person.email} /> : null}
        </div>
        <p className="text-xs text-muted-foreground">
          Realreach never sends anything. You reply yourself.
        </p>
      </SheetFooter>
    </>
  );
};

const CopyEmail = ({ email }: { email: string }) => {
  const [hasCopied, setHasCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setHasCopied(true);
      window.setTimeout(() => setHasCopied(false), copyFeedbackDuration);
    } catch (error) {
      toast.error(normalizeError(error));
    }
  };
  return (
    <Button variant="outline" onClick={copy} aria-live="polite">
      {hasCopied === true ? <CheckIcon /> : <CopyIcon />}
      {hasCopied === true ? 'Copied' : 'Copy email'}
    </Button>
  );
};
