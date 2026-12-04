import type { BoardPerson } from '../types';
import { getLatestSaid } from './board';
import { buildProfileURL } from './platform';

const HEADER = [
  'name',
  'x_handle',
  'x_url',
  'title',
  'company',
  'company_domain',
  'warmth',
  'posts_engaged',
  'last_engaged',
  'what_they_said',
  'work_email',
  'phone',
  'why_they_could_buy'
];

/** The people as a spreadsheet: one row each, the way the table lists them. */
export function buildPeopleCSV(people: BoardPerson[], postID: string | null): string {
  const rows = people.map((person) => {
    const last = person.engagements[0];
    return [
      person.name,
      person.handle,
      buildProfileURL(person.handle),
      person.title,
      person.company !== null ? person.company.name : '',
      person.company !== null ? person.company.domain : '',
      String(person.warmth),
      String(person.postIDs.length),
      last !== undefined ? last.at.slice(0, 10) : '',
      getLatestSaid(person, postID),
      person.emailStatus === 'found' ? person.email : '',
      person.phoneStatus === 'found' ? person.phone : '',
      person.reasons.join('; ')
    ];
  });
  return [HEADER, ...rows].map((row) => row.map(quoteCell).join(',')).join('\n');
}

function quoteCell(value: string): string {
  // A leading = + - @ would run as a formula in a spreadsheet.
  const safe = /^[=+\-@]/.test(value) === true ? `'${value}` : value;
  return /[",\n]/.test(safe) === true ? `"${safe.replace(/"/g, '""')}"` : safe;
}
