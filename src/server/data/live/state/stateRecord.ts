import 'server-only';
import type { Api } from '@cargo-ai/api';
import type { StateRecord } from '../../../../types';

// The meta key stays 'project': records already stored under it are kept.
const stateRecordKey = 'project';

/** A resource only Tiltly declares, which marks a state as a Tiltly one. */
const stateMarker = 'model:tiltly_company_state';

type StoredState = {
  uuid: string;
  workspaceUuid: string;
  contents: Record<string, unknown>;
  updatedAt: string | Date;
};

export async function readStateRecord(api: Api): Promise<StateRecord | null> {
  const value = await api.oauth.meta.get(stateRecordKey);
  if (typeof value !== 'object' || value === null) return null;
  const record = value as Record<string, unknown>;
  if (typeof record.stateUuid !== 'string' || record.stateUuid === '') return null;
  return {
    stateUuid: record.stateUuid,
    version: typeof record.version === 'string' ? record.version : ''
  };
}

export function writeStateRecord(api: Api, record: StateRecord): Promise<void> {
  return api.oauth.meta.set({ key: stateRecordKey, value: record });
}

function hasStateMarker(contents: Record<string, unknown>): boolean {
  const resources = contents.resources;
  return typeof resources === 'object' && resources !== null && stateMarker in resources;
}

/**
 * The state a CLI deploy already made for Tiltly in this workspace, the latest one when
 * there are several: adopting it keeps those resources instead of creating every one twice.
 */
export function findExistingState(states: StoredState[], workspaceUuid: string): string | null {
  const matching = states
    .filter((state) => state.workspaceUuid === workspaceUuid && hasStateMarker(state.contents))
    .sort(
      (left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime()
    );
  return matching.length > 0 ? matching[0].uuid : null;
}

/** The state this workspace deploys into: the one in the meta, an existing one, or a new one. */
export async function ensureState(api: Api, workspaceUuid: string): Promise<StateRecord> {
  const stored = await readStateRecord(api);
  if (stored !== null) return stored;
  const { states } = await api.workspaceManagement.state.all();
  const existing = findExistingState(states, workspaceUuid);
  const stateUuid =
    existing !== null
      ? existing
      : (await api.workspaceManagement.state.create({ gitProvider: 'github' })).state.uuid;
  // Kept before deploying, so a deploy that fails partway continues in the same state.
  const record = { stateUuid, version: '' };
  await writeStateRecord(api, record);
  return record;
}
