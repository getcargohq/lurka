import { z } from 'zod';
import type { Company } from '../types';
import { getPlainFullName } from './email';

/** What LinkedIn's profile search is asked: a plain full name and the company they work at. */
export function buildProfileSearch(
  name: string,
  company: Company | null
): { fullName: string; companyName: string } | null {
  if (company === null) return null;
  const fullName = getPlainFullName(name);
  if (fullName === null) return null;
  return {
    fullName: `${fullName.firstName} ${fullName.lastName}`,
    companyName: company.name.replace(/^@/, '')
  };
}

/** Words that say what kind of company it is, not which one: "Acme, Inc." is Acme. */
const legalWords = new Set([
  'inc',
  'llc',
  'ltd',
  'limited',
  'gmbh',
  'sas',
  'sa',
  'bv',
  'corp',
  'co',
  'company',
  'plc',
  'ag'
]);

function normalize(text: string): string {
  const words = text.toLowerCase().match(/[a-z0-9]+/g);
  return (words !== null ? words : []).filter((word) => legalWords.has(word) === false).join('');
}

/**
 * Whether the profile LinkedIn found works where the X profile says. Name search alone is
 * right about half the time, so a profile at another company is rejected, never guessed at.
 */
export function checkProfileMatchesCompany(profileCompany: string, company: Company): boolean {
  const found = normalize(profileCompany);
  if (found.length < 3) return false;
  const named = normalize(company.name);
  const domainRoot = normalize(company.domain.split('.')[0]);
  // The same name, never a part of one: "Meta" is not "Metabase", "AI" is not "OpenAI".
  return [named, domainRoot].some((candidate) => candidate.length >= 3 && candidate === found);
}

const zodProfile = z.object({
  action: z.object({
    linkedin_profile_url: z.string().catch(''),
    company_name: z.string().catch('')
  })
});

/** The profile LinkedIn's search found, or null when it found none. */
export function parseProfile(runContext: unknown): { url: string; companyName: string } | null {
  const parsed = zodProfile.safeParse(runContext);
  if (parsed.success === false) return null;
  const { linkedin_profile_url: url, company_name: companyName } = parsed.data.action;
  return url.startsWith('https://') === true && url.includes('linkedin.com/in/') === true
    ? { url, companyName }
    : null;
}

const phonePattern = /\+?\d[\d\s().-]{6,}\d/;

/** The phone `phone_waterfall` found, wherever the run put it, or empty when none. */
export function parseWaterfallPhone(runContext: unknown): string {
  const places = z
    .object({
      action: z.unknown().optional(),
      end: z.unknown().optional(),
      phone: z.unknown().optional()
    })
    .catch({ action: undefined, end: undefined, phone: undefined })
    .parse(runContext);
  const zodPlace = z.object({ phone: z.string() });
  const structured = [places.action, places.end, { phone: places.phone }]
    .map((place) => zodPlace.safeParse(place))
    .filter((parsed) => parsed.success === true)
    .map((parsed) => parsed.data.phone.trim())
    .find((phone) => phonePattern.test(phone) === true);
  return structured !== undefined ? structured : '';
}
