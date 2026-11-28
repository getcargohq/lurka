import { defineScript } from '@cargo-ai/cdk';
import { listAlertOrganizationIDs } from '../../../src/server/data/live/delivery/deliveryRecords';
import type { EventRecordsInput } from '../../../src/types';

export const listAlertOrganizations = defineScript(({ eventRecords }: EventRecordsInput) => ({
  organizationIDs: listAlertOrganizationIDs(eventRecords, new Date())
}));
