import 'server-only';
import { getCurrent } from '../cargo/current';
import { buildHostedApi } from '../cargo/hosted';
import { isTestFixtures } from '../fixturesMode';
import { createCargoActionRunner } from '../pipeline/cargoActionRunner';
import { resolveLinkedInPostID } from '../pipeline/resolveLinkedInPost';

/** A LinkedIn post pasted by its content id, as its post id, looked up in the hosted workspace. */
export async function resolvePublicLinkedInLink(shareURL: string): Promise<string | null> {
  if (isTestFixtures() === true) return null;
  const api = buildHostedApi();
  if (api === undefined) return null;
  return resolveLinkedInPostID(createCargoActionRunner(api), shareURL);
}

/** The same lookup in the signed-in user's own workspace, which pays for it. */
export async function resolveWorkspaceLinkedInLink(shareURL: string): Promise<string | null> {
  const current = await getCurrent();
  if (current.outcome !== 'picked') return null;
  return resolveLinkedInPostID(createCargoActionRunner(current.session.api), shareURL);
}
