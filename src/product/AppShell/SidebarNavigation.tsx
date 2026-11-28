'use client';

import {
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar
} from '@cargo-ai/ui/primitives/sidebar';
import { FileTextIcon, SettingsIcon, UsersIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { appPeoplePath, appPostsPath, appSettingsPath } from '@/lib/routes';

type SidebarNavigationProps = {
  postCount: number;
  peopleCount: number;
};

/** Posts and People with their counts, then Settings; the page you are on reads as a neutral fill. */
export const SidebarNavigation = ({ postCount, peopleCount }: SidebarNavigationProps) => {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const navigation = [
    { href: appPostsPath, label: 'Posts', icon: FileTextIcon, count: postCount },
    { href: appPeoplePath, label: 'People', icon: UsersIcon, count: peopleCount },
    { href: appSettingsPath, label: 'Settings', icon: SettingsIcon, count: null }
  ];
  return (
    <SidebarMenu onClickCapture={() => setOpenMobile(false)}>
      {navigation.map((entry) => (
        <SidebarMenuItem key={entry.href}>
          <SidebarMenuButton asChild isActive={pathname.startsWith(entry.href)}>
            <Link href={entry.href}>
              <entry.icon />
              <span>{entry.label}</span>
            </Link>
          </SidebarMenuButton>
          {entry.count !== null ? (
            <SidebarMenuBadge className="text-muted-foreground tabular-nums">
              {entry.count}
            </SidebarMenuBadge>
          ) : null}
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
};
