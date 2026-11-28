'use server';

import { feedbackBody, organizationBody, saveOrganizationBody } from '../../lib/validators';
import type { Organization, ServerActionResult, SuggestedMessage } from '../../types';
import { parseActionInput } from './parseActionInput';
import { runCargoAction } from './runCargoAction';

const missingCompanyMessage = 'We could not find that company.';

export async function saveOrganizationAction(
  organizationID: string,
  shouldSave: boolean
): Promise<ServerActionResult<Organization>> {
  const parsed = parseActionInput(saveOrganizationBody, { organizationID, shouldSave });
  if (parsed.outcome === 'notParsed') return parsed.failure;
  return runCargoAction({
    run: (client) => client.saveOrganization(parsed.input.organizationID, parsed.input.shouldSave),
    messages: {
      success: parsed.input.shouldSave === true ? 'Saved for later.' : 'Removed from Saved.',
      missing: missingCompanyMessage
    },
    refreshesPage: false
  });
}

export async function addOrganizationToCRMAction(
  organizationID: string
): Promise<ServerActionResult<Organization>> {
  const parsed = parseActionInput(organizationBody, { organizationID });
  if (parsed.outcome === 'notParsed') return parsed.failure;
  return runCargoAction({
    run: (client) => client.addOrganizationToCRM(parsed.input.organizationID),
    messages: { success: 'Added to your CRM.', missing: missingCompanyMessage },
    refreshesPage: false
  });
}

export async function recordFeedbackAction(
  organizationID: string,
  isUseful: boolean
): Promise<ServerActionResult<boolean>> {
  const parsed = parseActionInput(feedbackBody, { organizationID, isUseful });
  if (parsed.outcome === 'notParsed') return parsed.failure;
  return runCargoAction({
    run: (client) => client.recordFeedback(parsed.input.organizationID, parsed.input.isUseful),
    messages: { success: 'Thanks, that helps us pick better.', missing: missingCompanyMessage },
    refreshesPage: false
  });
}

export async function writeFirstMessageAction(
  organizationID: string
): Promise<ServerActionResult<SuggestedMessage>> {
  const parsed = parseActionInput(organizationBody, { organizationID });
  if (parsed.outcome === 'notParsed') return parsed.failure;
  return runCargoAction({
    run: (client) => client.writeFirstMessage(parsed.input.organizationID),
    messages: {
      success: 'Here is a message you could send.',
      missing: 'There is no buying moment to write about for this company yet.'
    },
    refreshesPage: false
  });
}

export async function rewriteMessageAction(
  organizationID: string
): Promise<ServerActionResult<SuggestedMessage>> {
  const parsed = parseActionInput(organizationBody, { organizationID });
  if (parsed.outcome === 'notParsed') return parsed.failure;
  return runCargoAction({
    run: (client) => client.rewriteMessage(parsed.input.organizationID),
    messages: {
      success: 'Here is another way to say it.',
      missing: 'There is nothing to rewrite for this company yet.'
    },
    refreshesPage: false
  });
}
