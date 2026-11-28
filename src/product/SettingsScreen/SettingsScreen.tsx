'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@cargo-ai/ui/primitives/tabs';
import { ExternalLinkIcon, LogOutIcon } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { formatCredits } from '@/lib/format';
import { chooseSignOutPath } from '@/lib/routes';
import { PageFrame } from '@/product/PageFrame';
import type { Settings } from '@/server/data/workspaceData';
import { SellsToCard } from './SellsToCard';
import { SettingsCard as Card } from './SettingsCard';

export type SettingsTab = 'you' | 'workspace';

const cargoAppURL = 'https://app.getcargo.io';

/**
 * Settings, split by whose they are, as in Olna but simpler: you (the Cargo account you
 * signed in with) and the workspace (its credits and what you sell, which every read uses).
 */
export const SettingsScreen = ({ tab, settings }: { tab: SettingsTab; settings: Settings }) => {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <PageFrame section="Settings" title="Settings">
      <Tabs
        key={tab}
        defaultValue={tab}
        onValueChange={(value) => router.replace(`${pathname}?tab=${value}`, { scroll: false })}
        className="max-w-2xl gap-5"
      >
        <TabsList>
          <TabsTrigger value="you">You</TabsTrigger>
          <TabsTrigger value="workspace">Workspace</TabsTrigger>
        </TabsList>
        <TabsContent value="you" className="flex flex-col gap-5">
          <Card
            title={settings.userName !== '' ? settings.userName : 'You'}
            description={
              settings.email !== ''
                ? `Signed in with Cargo as ${settings.email}.`
                : 'Signed in with Cargo.'
            }
            action={
              <Button asChild variant="outline" size="sm">
                <a href={chooseSignOutPath(settings.isDemo)}>
                  <LogOutIcon />
                  Sign out
                </a>
              </Button>
            }
          />
        </TabsContent>
        <TabsContent value="workspace" className="flex flex-col gap-5">
          <Card
            title={settings.workspaceName}
            description="The Cargo workspace your reads run in, on its credits. Plans and members are managed in Cargo."
            action={
              <Button asChild variant="outline" size="sm">
                <a href={cargoAppURL} target="_blank" rel="noreferrer">
                  Open in Cargo
                  <ExternalLinkIcon />
                </a>
              </Button>
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-sm">
              {settings.credits !== null ? (
                <span>
                  <b className="font-semibold tabular-nums">
                    {formatCredits(settings.credits.left)}
                  </b>{' '}
                  <span className="text-muted-foreground">credits left</span>
                </span>
              ) : (
                <span className="text-muted-foreground">
                  Credits are shown to the workspace's admins.
                </span>
              )}
              <Button asChild variant="ghost" size="sm">
                <a href="/app/onboarding">Switch workspace</a>
              </Button>
            </div>
          </Card>
          <SellsToCard sellsTo={settings.sellsTo} isDemo={settings.isDemo} />
        </TabsContent>
      </Tabs>
    </PageFrame>
  );
};
