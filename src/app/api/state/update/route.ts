import { NextResponse } from 'next/server';
import { getCurrent } from '@/server/cargo/current';
import { updateState } from '@/server/data/live/state/deployState';

export const maxDuration = 300;

/**
 * Brings the picked workspace to this version of the app, out of sight: the
 * product keeps working on the older version while it runs. A route and not a
 * server action, since a page runs its server actions one at a time and this
 * one can take a minute. Answers null when the workspace was there already.
 */
export async function POST() {
  const current = await getCurrent();
  if (current.outcome !== 'picked') return NextResponse.json(null);
  const outcome = await updateState(current.session);
  if (outcome !== null && outcome.isDeployed === false) {
    console.error(`The workspace update failed: ${outcome.error}`);
  }
  return NextResponse.json(outcome);
}
