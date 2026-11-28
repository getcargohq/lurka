import 'server-only';
export type ImportProgress = {
  addedOrganizationCount: number;
  organizationTotal: number;
  addedContactCount: number;
  contactTotal: number;
  skippedContactCount: number;
};

export function describePartialImport(progress: ImportProgress): string {
  const companies = progress.organizationTotal === 1 ? 'company' : 'companies';
  const people = progress.contactTotal === 1 ? 'person' : 'people';
  return `Partly imported: ${progress.addedOrganizationCount} of ${progress.organizationTotal} ${companies}, ${progress.addedContactCount} of ${progress.contactTotal} ${people} added. Re-run to finish.`;
}

const recentWindowMilliseconds = 15 * 60 * 1000;
const organizations = new Map<string, { id: string; createdAt: number }>();
const contacts = new Map<string, number>();

function dropExpired<Value>(
  entries: Map<string, Value>,
  readTime: (value: Value) => number,
  now: number
) {
  for (const [key, value] of entries) {
    if (now - readTime(value) > recentWindowMilliseconds) entries.delete(key);
  }
}

export const recentImports = {
  rememberOrganizations(created: { domain: string; id: string }[], now: number) {
    for (const { domain, id } of created) organizations.set(domain, { id, createdAt: now });
  },
  rememberContacts(emails: string[], now: number) {
    for (const email of emails) contacts.set(email, now);
  },
  organizationIDs(now: number): [string, string][] {
    dropExpired(organizations, (entry) => entry.createdAt, now);
    return [...organizations].map(([domain, { id }]) => [domain, id]);
  },
  contactEmails(now: number): string[] {
    dropExpired(contacts, (createdAt) => createdAt, now);
    return [...contacts.keys()];
  },
  clear() {
    organizations.clear();
    contacts.clear();
  }
};
