import { sendAnalyticsEvent } from './analytics';

/**
 * Reports a click that leaves the page, to the loop stats and to Google Analytics; the beacon is
 * sent even as the page unloads.
 */
export function countClick(event: 'shareClicked' | 'unlockClicked'): void {
  sendAnalyticsEvent(
    event === 'shareClicked'
      ? { name: 'share_clicked', params: {} }
      : { name: 'unlock_clicked', params: {} }
  );
  try {
    navigator.sendBeacon(
      '/api/loop',
      new Blob([JSON.stringify({ event })], { type: 'application/json' })
    );
  } catch {
    // Counting is never worth breaking the click.
  }
}
