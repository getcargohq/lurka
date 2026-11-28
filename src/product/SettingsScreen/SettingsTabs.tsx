'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@cargo-ai/ui/primitives/tabs';
import { useRouter, useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { readSettingsTab } from '@/lib/routes';
import type { SettingsTab } from '@/types';

type SettingsTabsProps = {
  panels: Record<SettingsTab, ReactNode>;
};

const tabLabels: Record<SettingsTab, string> = {
  you: 'You',
  project: 'Project',
  workspace: 'Workspace'
};

const tabs: SettingsTab[] = ['you', 'project', 'workspace'];

/** The tab follows `?tab=` in the address, so a link or the back button opens the right one. */
export const SettingsTabs = ({ panels }: SettingsTabsProps) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const tab = readSettingsTab(tabParam !== null ? tabParam : undefined);

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => router.replace(`/app/settings?tab=${value}`, { scroll: false })}
      className="gap-6"
    >
      <TabsList>
        {tabs.map((tab) => (
          <TabsTrigger key={tab} value={tab}>
            {tabLabels[tab]}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((tab) => (
        <TabsContent key={tab} value={tab} className="flex flex-col gap-6">
          {panels[tab]}
        </TabsContent>
      ))}
    </Tabs>
  );
};
