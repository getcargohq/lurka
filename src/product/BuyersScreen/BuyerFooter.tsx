'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { Kbd } from '@cargo-ai/ui/primitives/kbd';
import { ArrowRight, Building2, MessageSquare } from 'lucide-react';

type BuyerFooterProps = {
  onSkip: () => void;
};

const comingSoon = 'Coming soon: export the CSV for now.';

/** What to do with this person, as Review's footer. CRM and drafts come after v1. */
export const BuyerFooter = ({ onSkip }: BuyerFooterProps) => (
  <div className="mx-auto flex max-w-2xl flex-wrap items-center gap-2">
    <Button disabled title={comingSoon} className="rounded-full">
      <Building2 />
      Add to HubSpot
      <Kbd>A</Kbd>
    </Button>
    <Button variant="outline" disabled title={comingSoon} className="rounded-full">
      <MessageSquare />
      Draft a message
      <Kbd>M</Kbd>
    </Button>
    <Button variant="ghost" onClick={onSkip} className="rounded-full">
      <ArrowRight />
      Skip
      <Kbd>S</Kbd>
    </Button>
    <span className="ml-auto text-xs text-muted-foreground max-md:hidden">
      <Kbd>J</Kbd> <Kbd>K</Kbd> to move
    </span>
  </div>
);
