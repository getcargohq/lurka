/** Reports a click that leaves the page; the beacon is sent even as the page unloads. */
export function countClick(event: 'shareClicked' | 'unlockClicked'): void {
  try {
    navigator.sendBeacon(
      '/api/loop',
      new Blob([JSON.stringify({ event })], { type: 'application/json' })
    );
  } catch {
    // Counting is never worth breaking the click.
  }
}
