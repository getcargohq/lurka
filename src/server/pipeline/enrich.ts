import { mapWithConcurrency } from '../../lib/concurrency';
import { readDomain } from '../../lib/work';
import type { JudgedPerson } from '../../types';
import type { ActionRunner } from './pipeline.types';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}

function readEmail(value: unknown): string | null {
  return typeof value === 'string' && emailPattern.test(value.trim()) === true
    ? value.trim().toLowerCase()
    : null;
}

/**
 * The email in an `email_waterfall` run context. The tool ends on a variable named `email`;
 * where the run context puts it has not been observed, so the likely places are tried.
 */
export function readWaterfallEmail(runContext: unknown): string | null {
  const context = asRecord(runContext);
  const nodes = asRecord(context.nodes);
  const candidates = [
    asRecord(context.action).email,
    asRecord(context.end).email,
    asRecord(nodes.end).email,
    asRecord(nodes.variables).email,
    context.email
  ];
  for (const candidate of candidates) {
    const email = readEmail(candidate);
    if (email !== null) return email;
  }
  return null;
}

function splitName(name: string): { firstName: string; lastName: string } {
  const parts = name
    .replace(/[^\p{L}\p{M}\s'-]/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter((part) => part !== '');
  if (parts.length < 2) return { firstName: parts.length > 0 ? parts[0] : '', lastName: '' };
  return { firstName: parts[0], lastName: parts[parts.length - 1] };
}

/**
 * A work email from Cargo's `email_waterfall` preset with name and company domain. Null
 * without a full name and a domain to look in, or when no provider found one.
 */
export async function findWorkEmail(
  runner: ActionRunner,
  person: { name: string; website: string }
): Promise<string | null> {
  const companyDomain = readDomain(person.website);
  const { firstName, lastName } = splitName(person.name);
  if (companyDomain === '' || firstName === '' || lastName === '') return null;
  try {
    return readWaterfallEmail(
      await runner.runTool('email_waterfall', { firstName, lastName, companyDomain })
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return null;
  }
}

/** About ten email lookups at once. */
const enrichConcurrency = 10;

/** Work emails for the buyers only: everyone else is left as is, at no cost. */
export function enrichBuyers(
  runner: ActionRunner,
  people: JudgedPerson[]
): Promise<JudgedPerson[]> {
  return mapWithConcurrency(people, enrichConcurrency, async (person) =>
    person.isBuyer === true && person.email === null
      ? { ...person, email: await findWorkEmail(runner, person) }
      : person
  );
}
