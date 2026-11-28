import { defineModel } from '@cargo-ai/cdk';
import { engagerColumns, engagerModelSlug } from '../../src/server/data/live/engagerColumns';
import { projectModels } from './folders';

export const engagersModel = defineModel(engagerModelSlug, {
  kind: 'native',
  name: 'Realreach engagers',
  description:
    'Everyone who reposted, replied to or quoted a post checked in Realreach, sorted by TypeSafe’s Jev: role, buyer score, whether they were set aside as a paid promoter, the company their bio or website names, and the work email found for buyers.',
  extractSlug: 'defineCustom',
  folder: projectModels,
  config: { columns: engagerColumns.map((column) => ({ ...column })) }
});
