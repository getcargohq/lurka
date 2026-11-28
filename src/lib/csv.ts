import type { JudgedPerson } from '../types';
import { formatPercent } from './format';
import { describeEngagements, describeFit } from './summary';

function quoteCell(value: string): string {
  // A leading = + - @ would run as a formula in a spreadsheet.
  const safe = /^[=+\-@]/.test(value) === true ? `'${value}` : value;
  return /[",\n]/.test(safe) === true ? `"${safe.replace(/"/g, '""')}"` : safe;
}

const header = [
  'name',
  'x_handle',
  'title',
  'company',
  'website',
  'why_they_fit',
  'how_they_engaged',
  'fit_score',
  'work_email'
];

export function buildBuyersCSV(people: JudgedPerson[]): string {
  const rows = people.map((person) => [
    person.name,
    person.handle,
    person.title,
    person.company,
    person.website,
    describeFit(person),
    describeEngagements(person.engagements),
    formatPercent(person.judgement.buyerScore),
    person.email !== null ? person.email : ''
  ]);
  return [header, ...rows].map((row) => row.map(quoteCell).join(',')).join('\n');
}
