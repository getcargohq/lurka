'use client';

import {
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar
} from '@cargo-ai/ui/primitives/sidebar';
import { Building2Icon, SunIcon, UsersIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

type SidebarNavigationProps = {
  todayCount: number;
  pathname: string | null;
};

const navigation = [
  { href: '/app', label: 'Today', icon: SunIcon },
  { href: '/app/organizations', label: 'Companies', icon: Building2Icon },
  { href: '/app/contacts', label: 'Contacts', icon: UsersIcon }
] as const;

export const SidebarNavigation = ({ todayCount, pathname }: SidebarNavigationProps) => {
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarMenu onClickCapture={() => setOpenMobile(false)}>
      {navigation.map((entry) => (
        <SidebarMenuItem key={entry.href}>
          <SidebarMenuButton asChild isActive={isActive(pathname, entry.href)}>
            <Link href={entry.href}>
              <entry.icon />
              <span>{entry.label}</span>
            </Link>
          </SidebarMenuButton>
          {entry.href === '/app' && todayCount !== 0 ? (
            <SidebarMenuBadge>{todayCount}</SidebarMenuBadge>
          ) : null}
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
};

export const ActiveSidebarNavigation = ({ todayCount }: { todayCount: number }) => (
  <SidebarNavigation todayCount={todayCount} pathname={usePathname()} />
);

function isActive(pathname: string | null, href: string): boolean {
  if (pathname === null) return false;
  if (href === '/app') return pathname === '/app';
  return pathname.startsWith(href);
}
