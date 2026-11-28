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
import {
  ArrowLeftRightIcon,
  ChevronsUpDownIcon,
  ExternalLinkIcon,
  GlobeIcon,
  LogOutIcon,
  MoonIcon,
  SettingsIcon,
  SunIcon
} from 'lucide-react';
import Link from 'next/link';
import { setThemeMode, useTheme } from '@/client/useTheme';
import { appPostsPath, appSettingsPath, homePath } from '@/lib/routes';
import { RealreachMark, XLogo } from '@/product/Brand';
import { PersonAvatar } from '@/product/PersonAvatar';
import type { ShellAccount } from '@/types';
import { CreditsMeter } from './CreditsMeter';
import { SidebarNavigation } from './SidebarNavigation';

type AppSidebarProps = {
  account: ShellAccount;
  signOutHref: string;
};

/**
 * The app's sidebar, as in Tiltly: the Cargo workspace, the one action (check a post), Posts
 * and People, then credits, who is signed in, and Powered by Cargo. There is no top bar.
 */
export const AppSidebar = ({ account, signOutHref }: AppSidebarProps) => (
  <Sidebar>
    <SidebarHeader>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton size="lg">
                <RealreachMark isTiled />
                <span className="grid min-w-0 flex-1 text-left leading-tight">
                  <b className="truncate text-sm">{account.workspaceName}</b>
                  <span className="truncate text-xs text-muted-foreground">Realreach</span>
                </span>
                {account.isDemo === true ? <Badge variant="outline">Demo</Badge> : null}
                <ChevronsUpDownIcon className="ml-auto text-faint" />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64">
              <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                Realreach works in one Cargo workspace at a time
              </DropdownMenuLabel>
              {account.isDemo === false ? (
                <DropdownMenuItem asChild>
                  <a href="/app/onboarding">
                    <ArrowLeftRightIcon />
                    Switch workspace
                  </a>
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem asChild>
                <Link href={homePath}>
                  <GlobeIcon />
                  Public site
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
      <Button asChild className="mx-0.5 mt-1">
        <Link href={`${appPostsPath}#check`}>
          <XLogo className="size-3 text-primary-foreground" />
          Check a post
        </Link>
      </Button>
    </SidebarHeader>
    <SidebarContent>
      <SidebarGroup>
        <SidebarNavigation postCount={account.postCount} peopleCount={account.peopleCount} />
      </SidebarGroup>
    </SidebarContent>
    <SidebarFooter className="gap-1.5 border-t p-3">
      {account.credits !== null ? <CreditsMeter credits={account.credits} /> : null}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="justify-start px-2 font-medium">
            <PersonAvatar name={account.userName} seed={account.userName} size="sm" isInk />
            <span className="truncate">{account.userName}</span>
            <ChevronsUpDownIcon className="ml-auto text-faint" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="w-60">
          <DropdownMenuItem asChild>
            <Link href={appSettingsPath}>
              <SettingsIcon />
              Settings
            </Link>
          </DropdownMenuItem>
          <ThemeToggleItem />
          <DropdownMenuItem asChild>
            <a href={cargoAppURL} target="_blank" rel="noreferrer">
              <ExternalLinkIcon />
              Open Cargo
            </a>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <a href={signOutHref}>
              <LogOutIcon />
              Sign out
            </a>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <PoweredByCargo variant="plain" className="px-2" />
    </SidebarFooter>
  </Sidebar>
);

const cargoAppURL = 'https://app.getcargo.io';

/** Light or dark in one click, as in Olna: the item names the mode it switches to. */
const ThemeToggleItem = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  return (
    <DropdownMenuItem onClick={() => setThemeMode(isDark === true ? 'light' : 'dark')}>
      {isDark === true ? <SunIcon /> : <MoonIcon />}
      {isDark === true ? 'Light mode' : 'Dark mode'}
    </DropdownMenuItem>
  );
};
