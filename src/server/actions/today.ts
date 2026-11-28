'use server';

import type { ServerActionResult, TodayList } from '../../types';
import { runCargoAction } from './runCargoAction';

export async function readTodayAction(): Promise<ServerActionResult<TodayList>> {
  return runCargoAction({
    run: (client) => client.getToday(),
    messages: { success: 'Here is your list for today.', missing: 'We could not load your list.' },
    refreshesPage: false
  });
}
