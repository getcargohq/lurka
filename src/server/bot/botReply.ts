import { formatCount } from '../../lib/format';
import { BOT_CONFIG } from '../../lib/lurkaConfig';
import type { PendingReply, PendingStep, PostSummary, PublicResult } from '../../types';

/**
 * What a waiting reply does now: answer a finished read, say once that a read failed, stay
 * quiet on a post that cannot be read (private or deleted), drop it when it waited too long,
 * or wait.
 */
export function getPendingStep(
  pending: PendingReply,
  result: PublicResult,
  answerURL: string,
  now: number
): PendingStep {
  if (result.outcome === 'done') {
    return { outcome: 'reply', text: buildBotReply(result.summary, answerURL) };
  }
  if (result.outcome === 'failed') {
    if (result.reason === 'notReadable') return { outcome: 'drop' };
    return { outcome: 'reply', text: buildFailedReply(answerURL) };
  }
  const waited = now - new Date(pending.at).getTime();
  if (Number.isFinite(waited) === false || waited > BOT_CONFIG.pendingLifetimeMilliseconds) {
    return { outcome: 'drop' };
  }
  return { outcome: 'wait' };
}

function describePeople(count: number): string {
  return `${formatCount(count)} ${count === 1 ? 'person' : 'people'}`;
}

/**
 * The bot's answer under a post: counts and the link, the way the public answer says it. It
 * never carries a name or a handle, since a public answer never names anyone.
 */
function buildBotReply(summary: PostSummary, answerURL: string): string {
  const engaged = summary.counts.engaged;
  const couldBuy = summary.breakdown.couldBuy;
  const link = `See the breakdown: ${answerURL}`;
  if (engaged === 0) return `Nobody has engaged with this post yet. ${link}`;
  if (couldBuy === 0) {
    return `None of the ${describePeople(engaged)} who engaged look like buyers yet. ${link}`;
  }
  return `${formatCount(couldBuy)} of ${describePeople(engaged)} who engaged could buy. ${link}`;
}

function buildFailedReply(answerURL: string): string {
  return `I could not read this post just now. Try again in a few minutes: ${answerURL}`;
}
