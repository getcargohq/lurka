'use client';

import { useSettingsEditor } from '@/client/hooks';
import { PageLoading } from '@/product/PageLoading';
import { ScoringCard } from '@/product/ScoringSettings';
import { SignalsCard } from '@/product/SignalSettings';
import { AlertsCard } from './AlertsCard';
import { ConnectionsCard } from './ConnectionsCard';
import { MembersCard } from './MembersCard';
import { MessagesCard } from './MessagesCard';
import { PersonalDailyListCard } from './PersonalDailyListCard';
import { SettingsTabs } from './SettingsTabs';
import { WorkspaceCard } from './WorkspaceCard';

export const SettingsPanels = () => {
  const {
    data: settings,
    saveSettings,
    recheckSettings,
    saveSignal,
    removeSignal
  } = useSettingsEditor();
  if (settings === null) return <PageLoading />;

  return (
    <SettingsTabs
      panels={{
        you:
          settings.personalDailyList !== null ? (
            <PersonalDailyListCard
              personalDailyList={settings.personalDailyList}
              isSlackConnected={settings.connections.slack}
              slackLogo={settings.connectionLogos.slack}
            />
          ) : (
            <p className="rounded-2xl border bg-card p-5 text-sm text-muted-foreground">
              Cargo could not read your daily list just now. Reload in a minute.
            </p>
          ),
        project: (
          <>
            <SignalsCard settings={settings} onSave={saveSignal} onRemove={removeSignal} />
            <ConnectionsCard
              settings={settings}
              onSave={saveSettings}
              onRecheck={recheckSettings}
            />
            <AlertsCard settings={settings} onSave={saveSettings} />
            <MessagesCard settings={settings} onSave={saveSettings} />
            <ScoringCard
              scores={settings.scores}
              moments={settings.moments}
              onSave={(scores) => saveSettings({ scores })}
            />
          </>
        ),
        workspace: (
          <>
            <WorkspaceCard settings={settings} />
            <MembersCard
              members={settings.members}
              manageURL={
                settings.workspaceURL !== null ? `${settings.workspaceURL}/settings/users` : null
              }
            />
          </>
        )
      }}
    />
  );
};
