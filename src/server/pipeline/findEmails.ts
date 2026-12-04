import { mapWithConcurrency } from '../../lib/concurrency';
import { buildEmailLookup, parseWaterfallEmail } from '../../lib/email';
import { EMAIL_CONFIG } from '../../lib/lurkaConfig';
import type { JudgedPerson } from '../../types';
import type { ActionRunner } from './pipeline.types';

/**
 * Marks which buyers an email can be looked up for: a plain full name and a company domain.
 * Everyone else is reached by a DM on X or a LinkedIn message, at no cost.
 */
export function markEmailLookups(people: JudgedPerson[]): JudgedPerson[] {
  return people.map((person) => {
    if (person.isBuyer === false || person.emailStatus === 'found') return person;
    const lookup = buildEmailLookup(
      person.name,
      person.website,
      person.company !== null ? person.company.domain : ''
    );
    return { ...person, emailStatus: lookup !== null ? 'pending' : 'notEligible' };
  });
}

/**
 * Work emails for the buyers marked pending, with Cargo's `email_waterfall`, a few at once:
 * each takes about a minute and a half, so every answer is handed to `onFound` as it lands.
 */
export async function findEmails(
  runner: ActionRunner,
  people: JudgedPerson[],
  onAnswer: (handle: string, email: string) => Promise<void>
): Promise<void> {
  const pending = people.filter((person) => person.emailStatus === 'pending');
  await mapWithConcurrency(pending, EMAIL_CONFIG.concurrency, async (person) => {
    const lookup = buildEmailLookup(
      person.name,
      person.website,
      person.company !== null ? person.company.domain : ''
    );
    if (lookup === null) return;
    const email = await runner
      .runTool('email_waterfall', lookup)
      .then(parseWaterfallEmail)
      .catch((error: unknown) => {
        console.error(`An email lookup failed: ${String(error)}`);
        return '';
      });
    await onAnswer(person.handle, email);
  });
}
