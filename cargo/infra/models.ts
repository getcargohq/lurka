import { defineModel } from '@cargo-ai/cdk';
import { ENGAGER_COLUMNS, ENGAGER_MODEL_SLUG } from '../../src/server/data/live/engagerColumns';
import { projectModels } from './folders';

export const engagersModel = defineModel(ENGAGER_MODEL_SLUG, {
  kind: 'native',
  name: 'Lurka engagers',
  description:
    'Everyone who reposted, replied to or quoted a post checked in Lurka, sorted by TypeSafe’s Jev: role, buyer score, whether they were set aside as a paid promoter, the company their bio or website names, and the work email found for buyers.',
  extractSlug: 'defineCustom',
  folder: projectModels,
  config: { columns: ENGAGER_COLUMNS.map((column) => ({ ...column })) }
});
