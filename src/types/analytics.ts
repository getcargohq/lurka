import type { Platform } from './platform';

/** Where a post was pasted: the public site or the signed-in app. */
export type AnalyticsSurface = 'site' | 'app';

/**
 * The funnel steps sent to Google Analytics. GA's own form events cannot see them: the paste box
 * is submitted in script and moves on without a page load, so its `form_submit` almost never fires.
 */
export type AnalyticsEvent =
  | { name: 'post_submitted'; params: { network: Platform; surface: AnalyticsSurface } }
  | { name: 'post_refused'; params: { surface: AnalyticsSurface } }
  | { name: 'answer_viewed'; params: { network: Platform; could_buy: number; engaged: number } }
  | { name: 'unlock_clicked'; params: Record<string, never> }
  | { name: 'share_clicked'; params: Record<string, never> };

declare global {
  // biome-ignore lint/style/useConsistentTypeDefinitions: only an interface merges into Window
  interface Window {
    gtag?: (command: 'event', name: string, params: Record<string, string | number>) => void;
  }
}
