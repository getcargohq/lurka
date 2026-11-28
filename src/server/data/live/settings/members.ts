import 'server-only';
import type { Api } from '@cargo-ai/api';
import type { WorkspaceMember } from '../../../../types';
import { formatUserName } from '../mappers';

/** The people in the workspace, by name, as Olna lists them; service users left out. Null when Cargo would not list them. */
export async function readWorkspaceMembers(api: Api): Promise<WorkspaceMember[] | null> {
  try {
    const { users } = await api.workspaceManagement.user.all();
    return users
      .filter((user) => user.kind === 'person')
      .map((user) => {
        const name = formatUserName(user);
        return {
          uuid: user.uuid,
          name: name !== '' ? name : user.email,
          email: user.email,
          picture: typeof user.picture === 'string' ? user.picture : null,
          role: user.role !== undefined && user.role !== null ? user.role.name : null
        };
      })
      .sort((left, right) => left.name.localeCompare(right.name));
  } catch (error) {
    console.error(error);
    return null;
  }
}
