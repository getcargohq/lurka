import { buildEmailLookup, parseWaterfallEmail } from '../../lib/email';
import {
  buildProfileSearch,
  checkProfileMatchesCompany,
  parseProfile,
  parseWaterfallPhone
} from '../../lib/phone';
import { buildProfileURL, getHandlePlatform } from '../../lib/platform';
import type { JudgedPerson } from '../../types';
import type { ActionRunner, ContactAnswer } from './pipeline.types';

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
 * A phone with Cargo's `phone_waterfall`, which needs a LinkedIn profile: someone met on
 * LinkedIn already has theirs; for anyone else LinkedIn's search finds one from the full name
 * and company, and it is used only when it works at that company.
 */
export async function findPhone(
  runner: ActionRunner,
  person: JudgedPerson
): Promise<ContactAnswer> {
  if (getHandlePlatform(person.handle) === 'linkedin') {
    return getPhoneAnswer(
      await runner.runTool('phone_waterfall', { linkedinUrl: buildProfileURL(person.handle) })
    );
  }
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
  return getPhoneAnswer(await runner.runTool('phone_waterfall', { linkedinUrl: profile.url }));
}

function getPhoneAnswer(runContext: unknown): ContactAnswer {
  const phone = parseWaterfallPhone(runContext);
  return phone !== ''
    ? { outcome: 'found', value: phone }
    : { outcome: 'notFound', message: 'No phone found.' };
}
