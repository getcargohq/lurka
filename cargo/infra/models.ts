import { defineModel } from '@cargo-ai/cdk';
import { engagerColumns, engagerModelSlug } from '../../src/server/data/live/engagerColumns';
import { projectModels } from './folders';

export const engagersModel = defineModel(engagerModelSlug, {
  kind: 'native',
  name: 'Realreach engagers',
  description:
    'Everyone who reposted, replied to or quoted a post read in Realreach, judged with Jev: role, buyer score, whether they were set aside as a launch promoter, and the work email found for buyers.',
  extractSlug: 'defineCustom',
  folder: projectModels,
  config: { columns: engagerColumns.map((column) => ({ ...column })) }
});
