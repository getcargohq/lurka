import 'server-only';
import type { LaunchCandidate, LaunchConfirmation } from '../../types';
import { buildHostedApi } from '../cargo/hosted';
import { createCargoActionRunner } from '../pipeline/cargoActionRunner';
import { buildLaunchCheckRequest, parseLaunchVerdicts } from './launchCheckPrompt';

/**
 * Asks Cargo's managed OpenAI, on the hosted workspace, which launches are product launches,
 * and which company each launches for.
 */
export async function checkLaunchesWithCargo(
  candidates: LaunchCandidate[]
): Promise<LaunchConfirmation[]> {
  const api = buildHostedApi();
  if (api === undefined) throw new Error('No hosted Cargo token is set to check launches with.');
  const answer = await createCargoActionRunner(api).runConnector(
    'openAi',
    'instruct',
    buildLaunchCheckRequest(candidates)
  );
  return parseLaunchVerdicts(answer, candidates);
}
