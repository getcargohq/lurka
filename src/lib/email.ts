import { z } from 'zod';
import { getCompanyDomain } from './company';

type EmailLookup = { firstName: string; lastName: string; companyDomain: string };

/**
 * What `email_waterfall` is asked: a first and last name and a company domain. Null when the
 * display name is not a plain full name ("jk ⚡", "Ravi | Sales") or there is no company
 * domain, so no credits go to a lookup that cannot find anyone.
 */
export function buildEmailLookup(name: string, website: string, domain: string) {
  const companyDomain = domain !== '' ? domain : getCompanyDomain(website);
  if (companyDomain === '') return null;
  const fullName = getPlainFullName(name);
  if (fullName === null) return null;
  return { ...fullName, companyDomain } satisfies EmailLookup;
}

/**
 * A first and last name from an X display name, or null when it is not a plain full name
 * ("jk ⚡", "Ravi | Sales"): no credits go to a lookup that cannot find anyone.
 */
export function getPlainFullName(name: string): { firstName: string; lastName: string } | null {
  const beforeSeparator = name.split(/\s[|•·-]\s|\|/)[0];
  const words = beforeSeparator
    .replace(/[^\p{L}\p{M}\s'-]/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);
  if (words.length < 2) return null;
  const firstName = words[0];
  const lastName = words[words.length - 1];
  const isCapitalized = (word: string) => /^\p{Lu}/u.test(word);
  if (firstName.length < 2 || lastName.length < 2) return null;
  if (isCapitalized(firstName) === false || isCapitalized(lastName) === false) return null;
  return { firstName, lastName };
}

const zodEmail = z.email();
const emailPattern = /[\w.+-]+@[\w-]+(\.[\w-]+)+/;

/**
 * The email in an `email_waterfall` run context. The tool ends on a variable named `email`;
 * the places it was seen are tried first, then the first address anywhere in the context.
 */
export function parseWaterfallEmail(runContext: unknown): string {
  const zodPlace = z.object({ email: z.string() });
  const places = z
    .object({
      action: z.unknown().optional(),
      end: z.unknown().optional(),
      nodes: z.object({ end: z.unknown().optional() }).catch({ end: undefined }),
      email: z.unknown().optional()
    })
    .catch({ action: undefined, end: undefined, nodes: { end: undefined }, email: undefined })
    .parse(runContext);
  const candidates = [places.action, places.end, places.nodes.end, { email: places.email }]
    .map((place) => zodPlace.safeParse(place))
    .filter((parsed) => parsed.success === true)
    .map((parsed) => parsed.data.email.trim().toLowerCase());
  const structured = candidates.find((candidate) => zodEmail.safeParse(candidate).success === true);
  if (structured !== undefined) return structured;
  const match = JSON.stringify(runContext === undefined ? null : runContext).match(emailPattern);
  return match !== null ? match[0].toLowerCase() : '';
}
