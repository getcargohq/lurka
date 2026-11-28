'use client';

import { SidebarInset, SidebarProvider } from '@cargo-ai/ui/primitives/sidebar';
import type { ReactNode } from 'react';
import { StateUpdate } from '@/product/StateUpdate';
import type { ShellAccount } from '@/types';
import { AppSidebar } from './AppSidebar';

type AppShellProps = {
  account: ShellAccount;
  signOutHref: string;
  children: ReactNode;
};

export const AppShell = ({ account, signOutHref, children }: AppShellProps) => (
  <SidebarProvider className="h-svh min-h-0">
    <AppSidebar account={account} signOutHref={signOutHref} />
    <SidebarInset className="min-h-0 min-w-0 overflow-hidden">
      <div id="main" className="min-h-0 flex-1 overflow-y-auto">
        {children}
      </div>
    </SidebarInset>
    {/* Not behind the data: a version that adds columns writes nothing until it is deployed. */}
    {account.isFixtures === false ? <StateUpdate /> : null}
  </SidebarProvider>
);
