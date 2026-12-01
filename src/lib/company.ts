import type { Company } from '../types';
import { EMAIL_CONFIG } from './lurkaConfig';
import { ROLE_WORDS } from './roles';

const MENTION_PATTERN = /(^|[^\w@-])@([A-Za-z0-9_]{2,15})\b/g;
const PAST_PATTERN = /\b(ex|prev|previously|former|formerly|alum|alumni)\W*$/i;

const TITLE_SEPARATORS = [' @', ' at ', ' | ', ' · ', ' - ', ', ', '. '];

/** A domain that says where someone works: not a social network, a link page or a mailbox. */
export function getCompanyDomain(website: string): string {
  const domain = getDomain(website);
  if (domain === '') return '';
  const isGeneric = EMAIL_CONFIG.genericDomains.some(
    (generic) => domain === generic || domain.endsWith(`.${generic}`)
  );
  return isGeneric === true ? '' : domain;
}

/**
 * The company someone names: an @mention in the bio ("RevOps lead @northfold"), else the
 * company their profile website points at. Past roles ("ex-@acme") are not where they work.
 * Null when neither says, and those people stay out of the By company tab.
 */
export function extractCompany(bio: string, website: string): Company | null {
  const domain = getCompanyDomain(website);
  const mention = [...bio.matchAll(MENTION_PATTERN)].find(
    (match) =>
      PAST_PATTERN.test(
        bio.slice(0, match.index + (match[1] !== undefined ? match[1].length : 0))
      ) === false
  );
  const handle = mention !== undefined ? mention[2] : undefined;
  if (handle !== undefined) {
    const key = handle.toLowerCase().replace(/_/g, '');
    return {
      name: `@${handle}`,
      key,
      domain: domain !== '' && getDomainKey(domain) === key ? domain : '',
      source: 'bio'
    };
  }
  if (domain === '') return null;
  const key = getDomainKey(domain);
  return { name: key.charAt(0).toUpperCase() + key.slice(1), key, domain, source: 'website' };
}

/** The first line of a bio up to where it names a company ("Head of Growth @Acme"), when it names a job. */
export function getTitle(bio: string): string {
  const [lineOne = ''] = bio.split('\n');
  const firstLine = lineOne.trim();
  const cuts = TITLE_SEPARATORS.map((separator) =>
    firstLine.toLowerCase().indexOf(separator)
  ).filter((index) => index > 0);
  const end = cuts.length > 0 ? Math.min(...cuts) : firstLine.length;
  const title = firstLine.slice(0, end).trim();
  // The first line is often a place or a motto, and then the job line falls back to Jev's role.
  const namesJob = title
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .some((word) => ROLE_WORDS.includes(word));
  return title.length <= 40 && namesJob === true ? title : '';
}

/** `https://www.acme.example/about` to `acme.example`. Empty when there is no usable domain. */
function getDomain(website: string): string {
  const trimmed = website.trim();
  if (trimmed === '') return '';
  const url = URL.parse(/^https?:\/\//i.test(trimmed) === true ? trimmed : `https://${trimmed}`);
  if (url === null) return '';
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  return host.includes('.') === true ? host : '';
}

function getDomainKey(domain: string): string {
  const [root = ''] = domain.split('.');
  return root.replace(/[^a-z0-9]/g, '');
}
