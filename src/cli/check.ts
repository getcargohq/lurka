import { join } from 'node:path';
import { buildBoard, getPostPeople } from '../lib/board';
import { buildPeopleCSV } from '../lib/csv';
import { normalizeError } from '../lib/errors';
import { formatCount, pluralize, summarizePostText } from '../lib/format';
import { formatAuthor, formatHandle } from '../lib/platform';
import type {
  BoardPerson,
  CheckEngine,
  CheckRequest,
  CliEnvironment,
  KeptAnswer,
  PostAnalysis
} from '../types';
import { buildJSONAnswer, buildMarkdownAnswer } from './answerFormat';
import { SIGNED_OUT_MESSAGE } from './cargoAccess';
import { buildCostLine, buildEmailCostLine } from './costLine';
import { findWarmestEmails } from './emails';
import { getKeptAnswer, keepAnswer } from './keptAnswers';
import { createProgressPrinter } from './progress';
import { DEFAULT_LURKA_URL, findShareLink } from './shareLink';

/** `npx lurka-ai check`: answers the exit code, 0 when it did what was asked. */
export async function runCheck(
  request: CheckRequest,
  environment: CliEnvironment
): Promise<number> {
  try {
    const engine = await environment.openEngine();
    if (engine === null) {
      environment.output.writeError(`${SIGNED_OUT_MESSAGE}\n`);
      return 1;
    }
    const kept = await getReusableAnswer(request, engine, environment);
    if (request.isConfirmed === false) await printCost(request, engine, kept, environment);
    else await runConfirmed(request, engine, kept, environment);
    return 0;
  } catch (error) {
    environment.output.writeError(`${normalizeError(error)}\n`);
    return 1;
  }
}

function getBuyers(analysis: PostAnalysis, engine: CheckEngine): BoardPerson[] {
  return getPostPeople(buildBoard([analysis], engine.getNow()), analysis.post.postID);
}

/** Without --yes: the post and what sorting it costs, and nothing spent on sorting. */
async function printCost(
  request: CheckRequest,
  engine: CheckEngine,
  kept: KeptAnswer | null,
  environment: CliEnvironment
): Promise<void> {
  const { writeOut } = environment.output;
  if (kept !== null) {
    writeOut(`${buildEmailCostLine(request.emailCount, kept.keptAt)}\n`);
    return;
  }
  environment.output.writeError('Reading the post and everyone who engaged.\n');
  const preview = await engine.preview(request.postID, request.sortCap);
  const author = formatAuthor(
    preview.post.postID,
    preview.post.authorHandle,
    preview.post.authorName
  );
  writeOut(`Post by ${author}: ${summarizePostText(preview.post.text, 100)}\n`);
  writeOut(`${buildCostLine(preview, request.emailCount)}\n`);
}

/** The read itself, or the answer kept from a check a moment ago. */
async function getAnalysis(
  request: CheckRequest,
  engine: CheckEngine,
  kept: KeptAnswer | null,
  environment: CliEnvironment
): Promise<PostAnalysis> {
  if (kept !== null) return kept.analysis;
  return engine.check(request.postID, {
    sellsTo: request.sellsTo,
    sortCap: request.sortCap,
    sortMilliseconds:
      request.timeLimitMinutes !== null
        ? request.timeLimitMinutes * 60_000
        : Number.POSITIVE_INFINITY,
    shouldCheckPromoters: request.shouldCheckPromoters,
    onProgress: createProgressPrinter(environment.output.writeError)
  });
}

async function lookUpEmails(
  request: CheckRequest,
  engine: CheckEngine,
  analysis: PostAnalysis,
  environment: CliEnvironment
): Promise<{ analysis: PostAnalysis; note: string }> {
  if (request.emailCount <= 0) return { analysis, note: '' };
  const warmest = getBuyers(analysis, engine)
    .filter((person) => person.emailStatus !== 'found')
    .slice(0, request.emailCount)
    .map((person) => person.handle);
  if (warmest.length === 0) return { analysis, note: '' };
  environment.output.writeError(
    `Looking up work emails for ${pluralize(warmest.length, 'person', 'people')}, about a minute and a half each, a few at once.\n`
  );
  const found = await findWarmestEmails(engine, analysis, warmest, (handle, email) =>
    environment.output.writeError(
      `${getPersonLabel(analysis, handle)}: ${email !== '' ? email : 'no work email found'}\n`
    )
  );
  const foundCount = found.people.filter(
    (person) => warmest.includes(person.handle) === true && person.emailStatus === 'found'
  ).length;
  return {
    analysis: found,
    note: `Work emails: found ${formatCount(foundCount)} of ${formatCount(warmest.length)} looked up.`
  };
}

/** Saves to the workspace with --save, unless this answer was saved already. */
async function saveWhenAsked(
  request: CheckRequest,
  engine: CheckEngine,
  analysis: PostAnalysis,
  wasSaved: boolean
): Promise<{ isSaved: boolean; note: string }> {
  if (request.shouldSave === false || wasSaved === true) return { isSaved: wasSaved, note: '' };
  return save(engine, analysis);
}

async function save(
  engine: CheckEngine,
  analysis: PostAnalysis
): Promise<{ isSaved: boolean; note: string }> {
  try {
    const outcome = await engine.save(analysis);
    if (outcome.outcome === 'skipped') return { isSaved: false, note: outcome.message };
    return {
      isSaved: true,
      note: `Saved ${pluralize(outcome.rowCount, 'person', 'people')} to the Lurka people list in your workspace.`
    };
  } catch (error) {
    return { isSaved: false, note: `Not saved: ${normalizeError(error)}` };
  }
}

async function findLink(engine: CheckEngine, postID: string, environment: CliEnvironment) {
  if (engine.kind === 'fixtures') return '';
  const base = environment.variables.LURKA_URL;
  const link = await findShareLink(
    postID,
    base !== undefined && base !== '' ? base : DEFAULT_LURKA_URL,
    environment.fetchURL
  );
  return link !== null ? `Public answer to share: ${link}` : '';
}

/** With --yes: sort, look up emails when asked, save, and print the answer. */
async function runConfirmed(
  request: CheckRequest,
  engine: CheckEngine,
  kept: KeptAnswer | null,
  environment: CliEnvironment
): Promise<void> {
  const read = await getAnalysis(request, engine, kept, environment);
  const keptAt = kept !== null ? kept.keptAt : new Date().toISOString();
  await keepAnswer(environment.keptFolder, engine, { keptAt, isSaved: false, analysis: read });
  const emails = await lookUpEmails(request, engine, read, environment);
  const { analysis } = emails;
  const wasSaved = kept !== null && kept.isSaved === true;
  const saved = await saveWhenAsked(request, engine, analysis, wasSaved);
  await keepAnswer(environment.keptFolder, engine, { keptAt, isSaved: saved.isSaved, analysis });
  const link = await findLink(engine, request.postID, environment);
  const notes = [emails.note, saved.note, link].filter((note) => note !== '');
  const people = getBuyers(analysis, engine);
  printAnswer(request, analysis, people, notes, environment);
  if (request.format === 'markdown' && people.length > request.topCount) {
    await environment.output.writeFile(
      join(environment.workingFolder, getCSVName(request.postID)),
      `${buildPeopleCSV(people, request.postID)}\n`
    );
  }
}

function getCSVName(postID: string): string {
  return `lurka-${postID}.csv`;
}

function printAnswer(
  request: CheckRequest,
  analysis: PostAnalysis,
  people: BoardPerson[],
  notes: string[],
  environment: CliEnvironment
): void {
  const { writeOut } = environment.output;
  if (request.format === 'json') {
    writeOut(buildJSONAnswer(analysis, people, notes));
    return;
  }
  if (request.format === 'csv') {
    writeOut(`${buildPeopleCSV(people, request.postID)}\n`);
    return;
  }
  writeOut(
    buildMarkdownAnswer({
      analysis,
      people,
      topCount: request.topCount,
      csvPath: getCSVName(request.postID),
      notes
    })
  );
}

/** The answer this machine kept, reused only to look up emails without sorting again. */
async function getReusableAnswer(
  request: CheckRequest,
  engine: CheckEngine,
  environment: CliEnvironment
): Promise<KeptAnswer | null> {
  if (request.emailCount <= 0 || request.isFresh === true) return null;
  return getKeptAnswer(environment.keptFolder, engine, request.postID, request.sellsTo);
}

/** Who an email line is about: the handle a reader recognises, else the person's name. */
function getPersonLabel(analysis: PostAnalysis, handle: string): string {
  const shownHandle = formatHandle(handle);
  if (shownHandle !== '') return shownHandle;
  const person = analysis.people.find((candidate) => candidate.handle === handle);
  return person !== undefined ? person.name : handle;
}
