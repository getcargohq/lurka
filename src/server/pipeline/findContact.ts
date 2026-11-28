import { buildEmailLookup, parseWaterfallEmail } from '../../lib/email';
import {
  buildProfileSearch,
  checkProfileMatchesCompany,
  parseProfile,
  parseWaterfallPhone
} from '../../lib/phone';
import type { JudgedPerson } from '../../types';
import type { ActionRunner } from './pipeline.types';

export type ContactKind = 'email' | 'phone';

export type ContactAnswer =
  | { outcome: 'found'; value: string }
  | { outcome: 'notFound'; message: string }
  | { outcome: 'notEligible'; message: string };

/** A work email with Cargo's `email_waterfall`, from a full name and a company domain. */
export async function findEmail(
  runner: ActionRunner,
  person: JudgedPerson
): Promise<ContactAnswer> {
  const lookup = buildEmailLookup(
    person.name,
    person.website,
    person.company !== null ? person.company.domain : ''
  );
  if (lookup === null) {
    return { outcome: 'notEligible', message: 'Needs a full name and a company domain.' };
  }
  const email = parseWaterfallEmail(await runner.runTool('email_waterfall', lookup));
  return email !== ''
    ? { outcome: 'found', value: email }
    : { outcome: 'notFound', message: 'No work email found.' };
}

/**
 * A phone with Cargo's `phone_waterfall`, which needs a LinkedIn profile: LinkedIn's search finds
 * one from the full name and company, and it is used only when it works at that company.
 */
export async function findPhone(
  runner: ActionRunner,
  person: JudgedPerson
): Promise<ContactAnswer> {
  const search = buildProfileSearch(person.name, person.company);
  if (search === null || person.company === null) {
    return { outcome: 'notEligible', message: 'Needs a full name and a company.' };
  }
  const profile = parseProfile(await runner.runConnector('linkedin', 'findProfileUrl', search));
  if (
    profile === null ||
    checkProfileMatchesCompany(profile.companyName, person.company) === false
  ) {
    return { outcome: 'notFound', message: 'No LinkedIn profile at their company.' };
  }
  const phone = parseWaterfallPhone(
    await runner.runTool('phone_waterfall', { linkedinUrl: profile.url })
  );
  return phone !== ''
    ? { outcome: 'found', value: phone }
    : { outcome: 'notFound', message: 'No phone found.' };
}
