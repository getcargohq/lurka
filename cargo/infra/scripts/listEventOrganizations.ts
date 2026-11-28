import { defineScript } from '@cargo-ai/cdk';
import { listEventOrganizationIDs } from '../../../src/server/data/live/delivery/deliveryRecords';
import type { EventRecordsInput } from '../../../src/types';

const noMatchingID = 'none';

export const listEventOrganizations = defineScript(({ eventRecords }: EventRecordsInput) => {
  const organizationIDs = listEventOrganizationIDs(eventRecords);
  return { organizationIDs: organizationIDs.length > 0 ? organizationIDs : [noMatchingID] };
});
