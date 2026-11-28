import { PageFrame } from '@/product/PageFrame';
import { SettingsEditorProvider } from '@/product/SettingsEditor';
import { readSettings } from '@/server/reads';
import { SettingsPanels } from './SettingsPanels';

export const SettingsPage = async () => {
  const settings = await readSettings();
  return (
    <SettingsEditorProvider initialSettings={settings}>
      <PageFrame section="Settings" heading="Settings" isNarrow={true}>
        <SettingsPanels />
      </PageFrame>
    </SettingsEditorProvider>
  );
};
