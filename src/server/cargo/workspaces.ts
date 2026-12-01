import 'server-only';
import type { Api } from '@cargo-ai/api';
import type { WorkspacePage } from '../../types';

const WORKSPACE_PAGE_SIZE = 12;

export async function searchUserWorkspaces(api: Api, search: string): Promise<WorkspacePage> {
  const trimmedSearch = search.trim();
  const { workspaces } = await api.workspaceManagement.workspace.list({
    search: trimmedSearch.length > 0 ? trimmedSearch : undefined,
    limit: WORKSPACE_PAGE_SIZE + 1
  });
  return {
    workspaces: workspaces
      .slice(0, WORKSPACE_PAGE_SIZE)
      .map((workspace) => ({ uuid: workspace.uuid, name: workspace.name })),
    hasMore: workspaces.length > WORKSPACE_PAGE_SIZE
  };
}

export async function isWorkspaceMember(api: Api): Promise<boolean> {
  try {
    await api.workspaceManagement.workspace.getCurrent();
    return true;
  } catch {
    return false;
  }
}
