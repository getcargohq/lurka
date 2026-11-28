import 'server-only';
import type { Api } from '@cargo-ai/api';
import type { WorkspacePage } from '../../types';

const workspacePageSize = 12;

export async function searchUserWorkspaces(api: Api, search: string): Promise<WorkspacePage> {
  const trimmedSearch = search.trim();
  const { workspaces } = await api.workspaceManagement.workspace.list({
    search: trimmedSearch.length > 0 ? trimmedSearch : undefined,
    limit: workspacePageSize + 1
  });
  return {
    workspaces: workspaces
      .slice(0, workspacePageSize)
      .map((workspace) => ({ uuid: workspace.uuid, name: workspace.name })),
    hasMore: workspaces.length > workspacePageSize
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
