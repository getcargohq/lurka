import { z } from 'zod';
import { zodStoredMap } from '../../lib/validators';
import type { QueueLimits, QueueState } from './resultStore.types';

/**
 * The queue operations as plain functions, for the file store and for the fake Upstash that
 * stands in for the Lua scripts in `redisResultStore`. Each does what its script does.
 */

/** A stored queue; anything that is not a list reads as empty, and only strings are kept. */
export function parseQueue(value: unknown): string[] {
  return z
    .array(z.unknown())
    .catch([])
    .parse(value)
    .flatMap((entry) => (z.string().safeParse(entry).success === true ? [String(entry)] : []));
}

/** A stored map of running ids; anything that is not a map reads as empty, and only numbers are kept. */
export function parseRunning(value: unknown): Record<string, number> {
  const parsed = zodStoredMap.parse(value);
  return Object.fromEntries(
    Object.entries(parsed).flatMap(([id, startedAt]) =>
      z.number().safeParse(startedAt).success === true ? [[id, Number(startedAt)]] : []
    )
  );
}

export function addToQueue(queue: string[], id: string): { queue: string[]; place: number } {
  const index = queue.indexOf(id);
  if (index !== -1) return { queue, place: index + 1 };
  return { queue: [...queue, id], place: queue.length + 1 };
}

export function takeNext(
  state: QueueState,
  limits: QueueLimits
): QueueState & { startedID: string | null } {
  const running = Object.fromEntries(
    Object.entries(state.running).filter(([, startedAt]) => startedAt >= limits.staleBefore)
  );
  const isFree = Object.keys(running).length < limits.concurrency && state.used < limits.budgetCap;
  if (isFree === false) return { ...state, running, startedID: null };
  const queue = [...state.queue];
  while (queue.length > 0) {
    const id = String(queue.shift());
    if (id in running === false) {
      return {
        queue,
        running: { ...running, [id]: limits.now },
        used: state.used + 1,
        startedID: id
      };
    }
  }
  return { queue, running, used: state.used, startedID: null };
}

export function removeRunning(running: Record<string, number>, id: string): Record<string, number> {
  return Object.fromEntries(Object.entries(running).filter(([entry]) => entry !== id));
}
