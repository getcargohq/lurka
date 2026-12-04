import 'server-only';
import { SEED_CONFIG } from '../../lib/lurkaConfig';
import { buildHostedApi } from '../cargo/hosted';
import { createCargoActionRunner } from '../pipeline/cargoActionRunner';

/** An account's recent posts, through the same `x.getUserPosts` action the pipeline reads with. */
export async function getUserPostsWithCargo(handle: string): Promise<unknown> {
  const api = buildHostedApi();
  if (api === undefined) throw new Error('No hosted Cargo token is set to read X with.');
  return createCargoActionRunner(api).runConnector('x', 'getUserPosts', {
    handle,
    limit: SEED_CONFIG.postLimit
  });
}
