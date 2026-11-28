import { Landing } from '@/product/Landing';
import { getViewer } from '@/server/data/viewer';
import { listReadPosts } from '@/server/data/workspaceData';
import { readFrameAccount } from '@/server/frameAccount';
import { buildAgentLine } from '@/server/publicLinks';

export default async function HomeRoute() {
  const [account, viewer] = await Promise.all([readFrameAccount('/'), getViewer()]);
  const history = viewer.outcome === 'ready' ? await listReadPosts() : null;
  return (
    <Landing account={account} agentLine={buildAgentLine()} history={history} now={Date.now()} />
  );
}
