import type { AnalyticsEvent, AnalyticsSurface } from '../types';
import { getPostPlatform } from './platform';
import { parsePostID } from './postURL';

/** Sends one funnel step when Google Analytics is loaded; never breaks what triggered it. */
export function sendAnalyticsEvent({ name, params }: AnalyticsEvent): void {
  if (window.gtag === undefined) return;
  try {
    window.gtag('event', name, params);
  } catch {
    // Measuring is never worth breaking the page.
  }
}

/** A pasted link that was taken for reading, with the network it is on. */
export function sendPostSubmitted(link: string, surface: AnalyticsSurface): void {
  const postID = parsePostID(link);
  if (postID === null) return;
  sendAnalyticsEvent({
    name: 'post_submitted',
    params: { network: getPostPlatform(postID), surface }
  });
}

/** A pasted link the read refused: not a post, or a cap reached. */
export function sendPostRefused(surface: AnalyticsSurface): void {
  sendAnalyticsEvent({ name: 'post_refused', params: { surface } });
}
