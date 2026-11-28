import type { ConnectionSlug } from '../types';

export const connections: Array<{ slug: ConnectionSlug; name: string; description: string }> = [
  {
    slug: 'hubspot',
    name: 'HubSpot',
    description: 'Reads your target accounts and leaves customers out.'
  },
  {
    slug: 'salesforce',
    name: 'Salesforce',
    description: 'Reads your target accounts and leaves customers out.'
  },
  { slug: 'slack', name: 'Slack', description: 'Posts daily lists and alerts.' }
];

export function chooseCRMName(connections: { hubspot: boolean; salesforce: boolean }): string {
  return connections.salesforce === true && connections.hubspot === false
    ? 'Salesforce'
    : 'HubSpot';
}
