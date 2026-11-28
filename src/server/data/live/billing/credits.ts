import 'server-only';
import type { Api } from '@cargo-ai/api';
import type { Credits } from '../../../../types';
import { buildWorkspaceURL } from '../crm/connections';

type CreditCounts = {
  subscriptionAvailableCreditsCount: number;
  subscriptionCreditsUsedCount: number;
  additionalAvailableCreditsCount: number;
};

type Subscription = CreditCounts & { resetAt: string | Date };

/**
 * Cargo's credits left: the plan's credits plus the bought ones, minus what
 * the plan used, summed in hundredths so float rounding never shows 4.92999.
 * Never below zero.
 */
export function countCreditsLeft(subscription: CreditCounts): number {
  const hundredths =
    Math.round(subscription.subscriptionAvailableCreditsCount * 100) +
    Math.round(subscription.additionalAvailableCreditsCount * 100) -
    Math.round(subscription.subscriptionCreditsUsedCount * 100);
  return Math.max(hundredths / 100, 0);
}

export function buildCredits(subscription: Subscription, workspaceUuid: string): Credits {
  return {
    left: countCreditsLeft(subscription),
    planRemaining: Math.max(
      subscription.subscriptionAvailableCreditsCount - subscription.subscriptionCreditsUsedCount,
      0
    ),
    planIncluded: subscription.subscriptionAvailableCreditsCount,
    additional: subscription.additionalAvailableCreditsCount,
    resetsAt: new Date(subscription.resetAt).toISOString(),
    buyURL: `${buildWorkspaceURL(workspaceUuid)}/settings/billing`
  };
}

/** The workspace's subscription, or null when Cargo will not say: billing is for admins. */
export async function readSubscription(api: Api): Promise<Subscription | null> {
  try {
    const { subscription } = await api.billing.subscription.get();
    return subscription;
  } catch {
    return null;
  }
}
