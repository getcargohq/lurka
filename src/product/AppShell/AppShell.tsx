'use client';

import { SidebarInset, SidebarProvider } from '@cargo-ai/ui/primitives/sidebar';
import { Toaster } from '@cargo-ai/ui/primitives/sonner';
import { TooltipProvider } from '@cargo-ai/ui/primitives/tooltip';
import type { ReactNode } from 'react';
import { useRequest, useShellSettings } from '@/client/hooks';
import { fetchToday } from '@/client/requests';
import { AppSidebar } from './AppSidebar';
import { StateUpdate } from './StateUpdate';

type AppShellProps = {
  children: ReactNode;
};

export const AppShell = ({ children }: AppShellProps) => {
  const { settings } = useShellSettings();
  const today = useRequest(fetchToday, 'shell-today');

  return (
    <TooltipProvider>
      <SidebarProvider className="h-svh min-h-0">
        <AppSidebar
          userName={settings !== null ? settings.userName : ''}
          userFirstName={settings !== null ? settings.userFirstName : ''}
          userPicture={settings !== null ? settings.userPicture : null}
          workspaceName={settings !== null ? settings.workspaceName : ''}
          todayCount={today.data !== null ? today.data.items.length : 0}
          isDemo={settings !== null ? settings.isDemo : false}
          canSignOut={settings !== null ? settings.canSignOut : false}
          credits={settings !== null ? settings.credits : null}
        />
        <SidebarInset className="min-h-0 min-w-0 overflow-hidden">
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        </SidebarInset>
        <Toaster position="bottom-right" theme="light" />
        {/* Not behind the settings: a version that renames models fails to read until it is deployed. */}
        <StateUpdate />
      </SidebarProvider>
    </TooltipProvider>
  );
};
