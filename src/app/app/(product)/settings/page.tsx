import type { Metadata } from 'next';
import { SettingsScreen } from '@/product/SettingsScreen';
import { getSettings } from '@/server/data/workspaceData';
import { requireReadyViewer } from '@/server/guard';

export const metadata: Metadata = { title: 'Settings' };

type SettingsRouteProps = { searchParams: Promise<{ tab?: string | string[] }> };

export default async function SettingsRoute({ searchParams }: SettingsRouteProps) {
  await requireReadyViewer();
  const [{ tab }, settings] = await Promise.all([searchParams, getSettings()]);
  return <SettingsScreen tab={tab === 'workspace' ? 'workspace' : 'you'} settings={settings} />;
}
