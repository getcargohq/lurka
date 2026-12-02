import 'server-only';
import type { Api, WorkspaceManagement } from '@cargo-ai/api';
import type { CreditCounts, Credits } from '../../../types';

const CARGO_APP_URL = 'https://app.getcargo.io';
const BUY_TOKEN_TTL_SECONDS = 900;
const BUY_CREDITS_PERMISSIONS: WorkspaceManagement.Action[] = [
  'billing:credits:write',
  'billing:paymentMethod:write'
];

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
 * Cargo's buy page carrying a 15-minute token that can only buy credits and save a card, so it
 * works while the user is signed out of Cargo. The token rides in the fragment, which the
 * browser never sends to a server. Without one, the plain page asks them to sign in.
 */
export async function getMintedBuyCreditsURL(api: Api, workspaceUuid: string): Promise<string> {
  const url = getBuyCreditsURL(workspaceUuid);
  try {
    const { token } = await api.workspaceManagement.token.createTemporary({
      permissions: BUY_CREDITS_PERMISSIONS,
      ttlSeconds: BUY_TOKEN_TTL_SECONDS
    });
    return `${url}#token=${token}`;
  } catch {
    return url;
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
  return `${CARGO_APP_URL}/workspaces/${workspaceUuid}/_handoff/credits/buy?returnTo=${returnTo}`;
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
