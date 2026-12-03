'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { useBuyCredits } from '@/product/AppShell/useBuyCredits';

/** Opens Cargo's buy page for the workspace, as the sidebar's Buy credits does. */
export const BuyCreditsButton = ({ buyURL }: { buyURL: string }) => {
  const buy = useBuyCredits(buyURL);
  return <Button onClick={buy}>Buy credits</Button>;
};
