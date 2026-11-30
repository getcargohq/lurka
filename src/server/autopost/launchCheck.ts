import 'server-only';
import { buildLaunchCheckRequest, parseLaunchVerdicts } from '../../lib/launchCheck';
import type { LaunchCandidate } from '../../types';
import { buildHostedApi } from '../cargo/hosted';
import { createCargoActionRunner } from '../pipeline/cargoActionRunner';

/** Asks Cargo's managed OpenAI, on the hosted workspace, which launches are product launches. */
export async function checkLaunchesWithCargo(candidates: LaunchCandidate[]): Promise<string[]> {
  const api = buildHostedApi();
  if (api === undefined) throw new Error('No hosted Cargo token is set to check launches with.');
  const answer = await createCargoActionRunner(api).runConnector(
    'openAi',
    'instruct',
    buildLaunchCheckRequest(candidates)
  );
  return parseLaunchVerdicts(answer);
}
