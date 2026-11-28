import { defineTool } from '@cargo-ai/cdk';
import { alertsToolName } from '../../src/lib/delivery';
import { buildAlertWorkflow } from './alertWorkflow';
import { defineConnectorInUse } from './connectors';
import { liveWorkspace } from './workspace';

function keepTriggers(toolName: string) {
  if (liveWorkspace === null) return [];
  const triggers = liveWorkspace.toolTriggers[toolName];
  return triggers !== undefined ? triggers : [];
}

const isSlackConnected =
  liveWorkspace !== null ? liveWorkspace.integrationSlugs.includes('slack') : true;

if (isSlackConnected === true) {
  const slack = defineConnectorInUse('slack');
  defineTool('tiltly-instant-alerts', {
    name: alertsToolName,
    description:
      'Tells the rep, within about two hours of the signal, when a new event makes a company a call-today, at most once per company per day.',
    workflow: buildAlertWorkflow(slack),
    triggers: keepTriggers(alertsToolName)
  });
} else {
  console.warn(
    'Skipping instant alerts: Slack is not connected. Connect Slack in Cargo, then deploy again.'
  );
}
