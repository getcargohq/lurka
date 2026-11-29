import 'server-only';
import type { Api } from '@cargo-ai/api';
import { zodStateContents, zodStateRecord } from '../../../../lib/validators';
import type { StateRecord, StoredState } from '../../../../types';
import { getAppMetaStore } from '../appMetaStore';

const stateRecordKey = 'project';

/** A resource only Lurka declares, which marks a state as a Lurka one. */
const stateMarker = 'model:lurka_engagers';

export async function getStateRecord(api: Api): Promise<StateRecord | null> {
  const parsed = zodStateRecord.safeParse(await getAppMetaStore(api).get(stateRecordKey));
  return parsed.success === true ? parsed.data : null;
}

export function writeStateRecord(api: Api, record: StateRecord): Promise<void> {
  return getAppMetaStore(api).set(stateRecordKey, record);
}

function checkHasStateMarker(contents: Record<string, unknown>): boolean {
  const parsed = zodStateContents.safeParse(contents);
  return parsed.success === true && stateMarker in parsed.data.resources;
}

/**
 * The state a CLI deploy already made for Lurka in this workspace, the latest one when
 * there are several: adopting it keeps those resources instead of creating every one twice.
 */
export function findExistingState(states: StoredState[], workspaceUuid: string): string | null {
  const matching = states
    .filter((state) => state.workspaceUuid === workspaceUuid && checkHasStateMarker(state.contents))
    .sort(
      (left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime()
    );
  return matching.length > 0 ? matching[0].uuid : null;
}

/** The state this workspace deploys into: the one in the meta, an existing one, or a new one. */
export async function ensureState(api: Api, workspaceUuid: string): Promise<StateRecord> {
  const stored = await getStateRecord(api);
  if (stored !== null) return stored;
  const stateUuid = await findOrCreateStateUuid(api, workspaceUuid);
  // Kept before deploying, so a deploy that fails partway continues in the same state.
  const record = { stateUuid, version: '' };
  await writeStateRecord(api, record);
  return record;
}

async function findOrCreateStateUuid(api: Api, workspaceUuid: string): Promise<string> {
  const { states } = await api.workspaceManagement.state.all();
  const existing = findExistingState(states, workspaceUuid);
  if (existing !== null) return existing;
  const { state } = await api.workspaceManagement.state.create({ gitProvider: 'github' });
  return state.uuid;
}
