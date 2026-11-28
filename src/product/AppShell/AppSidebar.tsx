'use client';

import { PoweredByCargo } from '@cargo-ai/ui/components/powered-by-cargo';
import { Badge } from '@cargo-ai/ui/primitives/badge';
import { Button } from '@cargo-ai/ui/primitives/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@cargo-ai/ui/primitives/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem
} from '@cargo-ai/ui/primitives/sidebar';
import { ArrowLeftRightIcon, ChevronsUpDownIcon, LogOutIcon, SettingsIcon } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';
import { EntityAvatar } from '@/product/EntityAvatar';
import type { Credits } from '@/types';
import { AppMark } from './AppMark';
import { CreditsMeter } from './CreditsMeter';
import { ActiveSidebarNavigation, SidebarNavigation } from './SidebarNavigation';

type AppSidebarProps = {
  userName: string;
  userFirstName: string;
  userPicture: string | null;
  workspaceName: string;
  todayCount: number;
  isDemo: boolean;
  canSignOut: boolean;
  /** Null for someone Cargo shows no billing to. */
  credits: Credits | null;
};

export const AppSidebar = ({
  userName,
  userFirstName,
  userPicture,
  workspaceName,
  todayCount,
  isDemo,
  canSignOut,
  credits
}: AppSidebarProps) => {
  return (
    <Sidebar>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton size="lg">
                  <AppMark />
                  <span className="grid min-w-0 flex-1 text-left leading-tight">
                    <b className="truncate text-sm">{workspaceName}</b>
                    <span className="truncate text-xs text-muted-foreground">Tiltly</span>
                  </span>
                  {isDemo === true ? <Badge variant="outline">Demo</Badge> : null}
                  <ChevronsUpDownIcon className="ml-auto" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-64">
                <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                  Tiltly works in one workspace at a time
                </DropdownMenuLabel>
                {canSignOut === true ? (
                  <DropdownMenuItem asChild>
                    <a href="/app/onboarding">
                      <ArrowLeftRightIcon />
                      Switch workspace
                    </a>
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <Suspense fallback={<SidebarNavigation todayCount={todayCount} pathname={null} />}>
            <ActiveSidebarNavigation todayCount={todayCount} />
          </Suspense>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t p-3">
        {credits !== null ? <CreditsMeter credits={credits} /> : null}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="justify-start px-2">
              <EntityAvatar name={userName} picture={userPicture} size="sm" />
              <span className="truncate">{userFirstName !== '' ? userFirstName : userName}</span>
              <ChevronsUpDownIcon className="ml-auto opacity-60" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-60">
            <DropdownMenuItem asChild>
              <Link href="/app/settings">
                <SettingsIcon />
                Settings
              </Link>
            </DropdownMenuItem>
            {canSignOut === true ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <a href="/auth/logout">
                    <LogOutIcon />
                    Sign out
                  </a>
                </DropdownMenuItem>
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
        <PoweredByCargo variant="plain" className="px-2" />
      </SidebarFooter>
    </Sidebar>
  );
};
