'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@cargo-ai/ui/primitives/tabs';
import { usePathname, useRouter } from 'next/navigation';
import { PageFrame } from '@/product/PageFrame';
import type { Settings } from '@/server/data/workspaceData';
import { AccountCard } from './AccountCard';
import { SellsToCard } from './SellsToCard';
import { WorkspaceCard } from './WorkspaceCard';

export type SettingsTab = 'you' | 'workspace';

/**
 * Settings, split by whose they are, laid out as in Olna: You (the Cargo account you signed
 * in with) and Workspace (its credits, and what you sell, which every read sorts for). The tab
 * is in the URL (`?tab=`), so a link can open one.
 */
export const SettingsScreen = ({ tab, settings }: { tab: SettingsTab; settings: Settings }) => {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <PageFrame section="Settings">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <Tabs
          key={tab}
          defaultValue={tab}
          onValueChange={(value) => router.replace(`${pathname}?tab=${value}`, { scroll: false })}
          className="gap-6"
        >
          <TabsList>
            <TabsTrigger value="you">You</TabsTrigger>
            <TabsTrigger value="workspace">Workspace</TabsTrigger>
          </TabsList>
          <TabsContent value="you" className="flex flex-col gap-6">
            <AccountCard
              name={settings.userName}
              email={settings.email}
              isFixtures={settings.isFixtures}
            />
          </TabsContent>
          <TabsContent value="workspace" className="flex flex-col gap-6">
            <WorkspaceCard name={settings.workspaceName} credits={settings.credits} />
            <SellsToCard sellsTo={settings.sellsTo} isFixtures={settings.isFixtures} />
          </TabsContent>
        </Tabs>
      </div>
    </PageFrame>
  );
};
