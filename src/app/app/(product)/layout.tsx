import { chooseSignOutPath } from '@/lib/routes';
import { AppShell } from '@/product/AppShell';
import { getShellAccount } from '@/server/data/workspaceData';
import { requireReadyViewer } from '@/server/guard';
import { isDemo } from '@/server/mode';

export default async function ProductLayout({ children }: LayoutProps<'/app'>) {
  await requireReadyViewer();
  const account = await getShellAccount();
  return (
    <AppShell account={account} signOutHref={chooseSignOutPath(isDemo())}>
      {children}
    </AppShell>
  );
}
