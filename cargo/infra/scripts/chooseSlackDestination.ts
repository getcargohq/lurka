import { defineScript } from '@cargo-ai/cdk';
import { chooseSlackTarget, markSlackNotFound } from '../../../src/lib/delivery';
import type { SlackDestinationInput } from '../../../src/types';

export const chooseSlackDestination = defineScript(
  ({ requested, channels, users, destinations }: SlackDestinationInput) => {
    const channelID = chooseSlackTarget(
      requested,
      channels !== undefined && channels !== null ? channels : [],
      users !== undefined && users !== null ? users : []
    );
    const knownDestinations =
      destinations !== undefined && destinations !== null ? destinations : '';
    return {
      isFound: channelID !== null,
      channelID: channelID !== null ? channelID : '',
      destinations: channelID === null ? markSlackNotFound(knownDestinations) : knownDestinations
    };
  }
);
