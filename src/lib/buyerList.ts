import type { JudgedPerson } from '../types';

export type BuyerScope = 'buyers' | 'all' | 'setAside';

/** Buyers by fit, everyone by fit, or the ones the promoter check set aside. */
export function pickScope(people: JudgedPerson[], scope: BuyerScope): JudgedPerson[] {
  const byFit = [...people].sort(
    (left, right) => right.judgement.buyerScore - left.judgement.buyerScore
  );
  if (scope === 'buyers') return byFit.filter((person) => person.isBuyer === true);
  if (scope === 'setAside') return byFit.filter((person) => person.promoter.isSetAside === true);
  return byFit;
}

export function matchesSearch(person: JudgedPerson, query: string): boolean {
  const wanted = query.trim().toLowerCase();
  if (wanted === '') return true;
  return [person.name, person.handle, person.title, person.company, ...person.texts].some(
    (field) => field.toLowerCase().includes(wanted)
  );
}

/** "Strong fit" from 0.85, "Fit" from the buyer threshold, "Weak fit" under it. */
export function describeFitLevel(buyerScore: number): string {
  if (buyerScore >= 0.85) return 'Strong fit';
  if (buyerScore >= 0.7) return 'Fit';
  return 'Weak fit';
}
