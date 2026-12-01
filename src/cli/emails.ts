import { markEmailLookups } from '../server/pipeline/findEmails';
import type { CheckEngine, JudgedPerson, PostAnalysis } from '../types';

/** Looks up the marked work emails and answers the analysis with each one written in. */
export async function findWarmestEmails(
  engine: CheckEngine,
  analysis: PostAnalysis,
  warmestHandles: string[],
  onAnswer: (handle: string, email: string) => void
): Promise<PostAnalysis> {
  const current = {
    analysis: { ...analysis, people: markWarmestForEmails(analysis.people, warmestHandles) }
  };
  await engine.findEmails(current.analysis.people, async (handle, email) => {
    current.analysis = {
      ...current.analysis,
      people: current.analysis.people.map((person) =>
        person.handle === handle
          ? { ...person, email, emailStatus: email !== '' ? 'found' : 'notFound' }
          : person
      )
    };
    onAnswer(handle, email);
  });
  return current.analysis;
}

/**
 * Marks the warmest buyers for an email lookup, the way the app marks every buyer after a read,
 * but only those named: each lookup costs credits, so the command looks up a few at a time.
 * People found before keep their email.
 */
function markWarmestForEmails(people: JudgedPerson[], warmestHandles: string[]): JudgedPerson[] {
  const marked = markEmailLookups(people);
  return people.map((person, index) => {
    const markedPerson = marked[index];
    if (markedPerson === undefined || markedPerson.emailStatus !== 'pending') return person;
    return warmestHandles.includes(person.handle) === true ? markedPerson : person;
  });
}
