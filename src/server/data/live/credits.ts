import 'server-only';
import type { Api } from '@cargo-ai/api';
import type { Credits } from '../../../types';

const cargoAppURL = 'https://app.getcargo.io';

type CreditCounts = {
  subscriptionAvailableCreditsCount: number;
  subscriptionCreditsUsedCount: number;
  additionalAvailableCreditsCount: number;
};

/**
 * Cargo's credits left: the plan's credits plus the bought ones, minus what the plan used,
 * summed in hundredths so float rounding never shows 4.92999. Never below zero.
 */
export function countCreditsLeft(subscription: CreditCounts): number {
  const hundredths =
    Math.round(subscription.subscriptionAvailableCreditsCount * 100) +
    Math.round(subscription.additionalAvailableCreditsCount * 100) -
    Math.round(subscription.subscriptionCreditsUsedCount * 100);
  return Math.max(hundredths / 100, 0);
}

/** The workspace's credits, or null when Cargo will not say: billing is for admins. */
export async function getCredits(api: Api, workspaceUuid: string): Promise<Credits | null> {
  try {
    const { subscription } = await api.billing.subscription.get();
    return {
      left: countCreditsLeft(subscription),
      planRemaining: Math.max(
        subscription.subscriptionAvailableCreditsCount - subscription.subscriptionCreditsUsedCount,
        0
      ),
      planIncluded: subscription.subscriptionAvailableCreditsCount,
      additional: subscription.additionalAvailableCreditsCount,
      resetsAt: String(subscription.resetAt),
      buyURL: `${cargoAppURL}/workspaces/${workspaceUuid}/settings/billing`
    };
  } catch {
    return null;
  }
}
