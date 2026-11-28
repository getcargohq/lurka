import { chooseSignOutPath } from '@/lib/routes';
import { AppShell } from '@/product/AppShell';
import { getShellAccount } from '@/server/data/workspaceData';
import { isTestFixtures } from '@/server/fixturesMode';
import { requireReadyViewer } from '@/server/guard';

export default async function ProductLayout({ children }: LayoutProps<'/app'>) {
  await requireReadyViewer();
  const account = await getShellAccount();
  return (
    <AppShell account={account} signOutHref={chooseSignOutPath(isTestFixtures())}>
      {children}
    </AppShell>
  );
}
