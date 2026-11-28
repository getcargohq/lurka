'use server';

import type { ServerActionResult, SlackDestination } from '../../types';
import { runCargoAction } from './runCargoAction';

/** The Slack channels and people a list or an alert can be posted to. */
export async function listSlackDestinations(): Promise<ServerActionResult<SlackDestination[]>> {
  return runCargoAction({
    run: (client) => client.listSlackDestinations(),
    messages: { success: 'Here is Slack.', missing: 'Cargo could not read Slack just now.' },
    refreshesPage: false
  });
}
