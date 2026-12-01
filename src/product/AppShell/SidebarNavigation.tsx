'use client';

import {
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar
} from '@cargo-ai/ui/primitives/sidebar';
import { FileTextIcon, UsersIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { APP_PEOPLE_PATH, APP_POSTS_PATH } from '@/lib/routes';

type SidebarNavigationProps = {
  postCount: number;
  peopleCount: number;
};

/** Posts and People, with their counts; the page you are on reads as a neutral fill. */
export const SidebarNavigation = ({ postCount, peopleCount }: SidebarNavigationProps) => {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const navigation = [
    { href: APP_POSTS_PATH, label: 'Posts', icon: FileTextIcon, count: postCount },
    { href: APP_PEOPLE_PATH, label: 'People', icon: UsersIcon, count: peopleCount }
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
          <SidebarMenuBadge className="text-muted-foreground tabular-nums">
            {entry.count}
          </SidebarMenuBadge>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
};
