import { getLatestSaid } from '../lib/board';
import { formatCount, pluralize, summarizePostText } from '../lib/format';
import { buildProfileURL, formatAuthor, formatHandle } from '../lib/platform';
import { buildPostURL } from '../lib/postURL';
import { getRoleOption } from '../lib/roles';
import { describeSample, describeSellsTo } from '../lib/summary';
import type { BoardPerson, CliBuyer, MarkdownAnswerInput, PostAnalysis } from '../types';
import { formatCreditEstimate } from './costLine';

const SAID_LIMIT = 100;

/** The answer as markdown, for the agent to show the user as it is. */
export function buildMarkdownAnswer(input: MarkdownAnswerInput): string {
  const { analysis, people, topCount, csvPath, notes } = input;
  const { post } = analysis;
  const shown = people.slice(0, topCount);
  const sample = describeSample(analysis.counts);
  const lines = [
    `## Who could buy from ${formatAuthor(post.postID, post.authorHandle, post.authorName)}'s post`,
    '',
    `> ${summarizePostText(post.text, 140)}`,
    '',
    buildPostURL(post.authorHandle, post.postID),
    '',
    buildCountsLine(analysis)
  ];
  if (sample !== null) lines.push(sample);
  lines.push('');
  if (shown.length > 0) {
    lines.push(...buildTable(shown, post.postID));
  } else {
    lines.push('Nobody who engaged reads as a buyer for what you sell.');
  }
  if (people.length > shown.length && csvPath !== null) {
    lines.push('', `The other ${formatCount(people.length - shown.length)} are in ${csvPath}.`);
  }
  lines.push('', describeOthers(analysis));
  if (notes.length > 0) lines.push('', ...notes);
  lines.push('', 'Next, try:', ...buildNextPrompts(post.postID).map((prompt) => `- ${prompt}`));
  return `${lines.join('\n').replace(/\n{3,}/g, '\n\n')}\n`;
}

/** The answer as JSON: the counts, and every buyer warmest first. */
export function buildJSONAnswer(
  analysis: PostAnalysis,
  people: BoardPerson[],
  notes: string[]
): string {
  const answer = {
    post: analysis.post,
    postURL: buildPostURL(analysis.post.authorHandle, analysis.post.postID),
    counts: analysis.counts,
    breakdown: analysis.breakdown,
    sellsTo: analysis.sellsTo,
    judgedAt: analysis.judgedAt,
    creditsUsed: analysis.creditsUsed,
    buyers: people.map((person) => toCliBuyer(person, analysis.post.postID)),
    notes,
    next: buildNextPrompts(analysis.post.postID)
  };
  return `${JSON.stringify(answer, null, 2)}\n`;
}

/** The three things to ask next, for the agent to offer the user. */
function buildNextPrompts(postID: string): string[] {
  return [
    'Draft a reply to each of the 5 warmest in my voice, and show me before anything is sent.',
    `Find work emails for the 5 warmest (about 1 to 4 credits each): npx lurka-ai check ${postID} --emails --yes`,
    'Check a competitor’s launch post the same way and tell me who could buy from it.'
  ];
}

const ENGAGEMENT_WORDS = {
  repost: 'Reposted',
  quote: 'Quoted',
  reply: 'Replied',
  reaction: 'Reacted',
  comment: 'Commented'
} as const;

/** "Replied", "Quoted", "Reposted": how they engaged when they wrote nothing. */
function describeEngagement(person: BoardPerson, postID: string): string {
  const engagement = person.engagements.find((candidate) => candidate.postID === postID);
  if (engagement === undefined) return '';
  return ENGAGEMENT_WORDS[engagement.kind];
}

/** What they wrote, quoted, or how they engaged when they wrote nothing. */
function describeWhatTheyDid(person: BoardPerson, postID: string): string {
  const said = getLatestSaid(person, postID);
  return said !== ''
    ? `"${summarizePostText(said, SAID_LIMIT)}"`
    : describeEngagement(person, postID);
}

function describeRole(person: BoardPerson): string {
  return person.title !== '' ? person.title : getRoleOption(person.role);
}

/** A table cell: one line, and a pipe that cannot end the cell. */
function toCell(value: string): string {
  return value.replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim();
}

function buildTable(people: BoardPerson[], postID: string): string[] {
  const hasEmails = people.some((person) => person.emailStatus === 'found') === true;
  const header = ['#', 'Who', 'Role', 'Company', 'What they did', 'Warmth'];
  const columns = hasEmails === true ? [...header, 'Work email'] : header;
  const rows = people.map((person, index) => {
    const cells = [
      String(index + 1),
      formatHandle(person.handle) !== ''
        ? `${formatHandle(person.handle)} (${person.name})`
        : person.name,
      describeRole(person),
      person.company !== null ? person.company.name : '',
      describeWhatTheyDid(person, postID),
      String(person.warmth)
    ];
    return hasEmails === true ? [...cells, person.email] : cells;
  });
  return [columns, columns.map(() => '---'), ...rows].map(
    (row) => `| ${row.map(toCell).join(' | ')} |`
  );
}

function describeOthers(analysis: PostAnalysis): string {
  const { breakdown } = analysis;
  const groups = [
    breakdown.creators > 0 ? pluralize(breakdown.creators, 'creator', 'creators') : '',
    breakdown.engineers > 0 ? pluralize(breakdown.engineers, 'engineer', 'engineers') : '',
    breakdown.botsAndPromoters > 0
      ? `${formatCount(breakdown.botsAndPromoters)} bots and paid promoters set aside`
      : '',
    breakdown.others > 0 ? pluralize(breakdown.others, 'other', 'others') : ''
  ].filter((group) => group !== '');
  return groups.length > 0 ? `The rest: ${groups.join(', ')}.` : '';
}

function buildCountsLine(analysis: PostAnalysis): string {
  const { counts, breakdown } = analysis;
  const credits =
    analysis.creditsUsed > 0 ? ` ${formatCreditEstimate(analysis.creditsUsed)} credits used.` : '';
  return `**${formatCount(counts.engaged)} engaged, ${formatCount(counts.people)} sorted, ${formatCount(breakdown.couldBuy)} could buy.** Sorted for: ${describeSellsTo(analysis.sellsTo)}.${credits}`;
}

function toCliBuyer(person: BoardPerson, postID: string): CliBuyer {
  return {
    handle: person.handle,
    name: person.name,
    url: buildProfileURL(person.handle),
    role: describeRole(person),
    title: person.title,
    company: person.company !== null ? person.company.name : '',
    companyDomain: person.company !== null ? person.company.domain : '',
    engagement: describeEngagement(person, postID),
    said: getLatestSaid(person, postID),
    warmth: person.warmth,
    reasons: person.reasons,
    email: person.emailStatus === 'found' ? person.email : ''
  };
}
