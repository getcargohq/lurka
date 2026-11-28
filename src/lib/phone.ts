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

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Whether the profile LinkedIn found works where the X profile says. Name search alone is
 * right about half the time, so a profile at another company is rejected, never guessed at.
 */
export function checkProfileMatchesCompany(profileCompany: string, company: Company): boolean {
  const found = normalize(profileCompany);
  if (found.length < 2) return false;
  const named = normalize(company.name);
  const domainRoot = normalize(company.domain.split('.')[0]);
  const candidates = [named, domainRoot].filter((candidate) => candidate.length >= 3);
  return candidates.some(
    (candidate) => found.includes(candidate) === true || candidate.includes(found) === true
  );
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
