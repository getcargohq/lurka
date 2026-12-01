import 'server-only';
import type { Api } from '@cargo-ai/api';
import type { CreditCounts, Credits } from '../../../types';

const CARGO_APP_URL = 'https://app.getcargo.io';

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
      buyURL: getBuyCreditsURL(workspaceUuid)
    };
  } catch {
    return null;
  }
}

/**
 * Cargo's page for buying credits and nothing else of billing, with a way back to Lurka's app
 * once they are bought. Cargo only offers the way back to the origins it allows (lurka.ai).
 */
function getBuyCreditsURL(workspaceUuid: string): string {
  const appBaseURL =
    process.env.APP_BASE_URL !== undefined && process.env.APP_BASE_URL !== ''
      ? process.env.APP_BASE_URL
      : 'https://lurka.ai';
  const returnTo = encodeURIComponent(`${appBaseURL}/app`);
  return `${CARGO_APP_URL}/workspaces/${workspaceUuid}/_cli/credits/buy?returnTo=${returnTo}`;
}

/**
 * Cargo's credits left: the plan's credits plus the bought ones, minus what the plan used,
 * summed in hundredths so float rounding never shows 4.92999. Never below zero.
 */
function countCreditsLeft(subscription: CreditCounts): number {
  const hundredths =
    Math.round(subscription.subscriptionAvailableCreditsCount * 100) +
    Math.round(subscription.additionalAvailableCreditsCount * 100) -
    Math.round(subscription.subscriptionCreditsUsedCount * 100);
  return Math.max(hundredths / 100, 0);
}
