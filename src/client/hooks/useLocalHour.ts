import { useSyncExternalStore } from 'react';

function subscribeToNothing(): () => void {
  return () => undefined;
}

function readLocalHour(): number {
  return new Date().getHours();
}

function readNoHour(): null {
  return null;
}

export function useLocalHour(): { localHour: number | null } {
  const localHour = useSyncExternalStore(subscribeToNothing, readLocalHour, readNoHour);
  return { localHour };
}
