export type CargoUser = {
  firstName: string;
  name: string;
  email: string;
};

export type WorkspaceOption = {
  uuid: string;
  name: string;
};

export type WorkspacePage = {
  workspaces: WorkspaceOption[];
  hasMore: boolean;
};
