import 'server-only';
import { createOrganizationWrites } from './organizationWrites';
import { createRecordImports } from './recordImports';
import { createSettingsWrites } from './settingsWrites';
import type { LiveWriteDependencies, LiveWrites } from './writes.types';

export function createLiveWrites(dependencies: LiveWriteDependencies): LiveWrites {
  return {
    ...createOrganizationWrites(dependencies),
    ...createSettingsWrites(dependencies),
    ...createRecordImports(dependencies)
  };
}
