import type {
  Appearance,
  Board,
  BoardEngagement,
  BoardPerson,
  CompanyGroup,
  EmailStatus,
  PhoneStatus,
  PostAnalysis,
  PostSummary,
  PostsStats,
  ReadPost
} from '../types';
import { compareInOrder } from './compare';
import { checkIsSilent } from './engagement';
import { JUDGE_CONFIG } from './lurkaConfig';
import { getRoleOption } from './roles';
import { computeWarmth } from './warmth';
import { normalizeHandle } from './xParsing';

/**
 * The signed-in board: everyone who could buy across the posts the user checked, one entry
 * per person, warmest first, with the companies they name. A map, since every buyer of every
 * post looks up the people so far.
 */
export function buildBoard(analyses: PostAnalysis[], now: number): Board {
  const byHandle = new Map<string, [Appearance, ...Appearance[]]>();
  const newestFirst = [...analyses].sort((left, right) =>
    right.judgedAt.localeCompare(left.judgedAt)
  );
  for (const analysis of newestFirst) {
    for (const person of analysis.people.filter((candidate) => candidate.isBuyer === true)) {
      const handle = normalizeHandle(person.handle);
      const appearances = byHandle.get(handle);
      if (appearances !== undefined) appearances.push({ analysis, person });
      else byHandle.set(handle, [{ analysis, person }]);
    }
  }
  const people = [...byHandle.values()]
    .map((appearances) => buildPerson(appearances, now))
    .sort((left, right) => right.warmth - left.warmth);
  const companies = groupCompanies(people);
  return {
    people,
    companies,
    withoutCompanyCount: people.filter((person) => person.company === null).length,
    stats: {
      couldBuy: people.length,
      cameBack: people.filter((person) => person.postIDs.length >= 2).length,
      companiesNamed: companies.length,
      workEmails: people.filter((person) => person.emailStatus === 'found').length
    }
  };
}

/** The people who could buy from one post, warmest first, as the post page lists them. */
export function getPostPeople(board: Board, postID: string): BoardPerson[] {
  return board.people.filter((person) => person.postIDs.includes(postID));
}

/** Whether someone wrote something, on one post or on any. */
export function checkHasSaidSomething(person: BoardPerson, postID: string | null): boolean {
  return person.engagements.some(
    (engagement) => engagement.text !== '' && (postID === null || engagement.postID === postID)
  );
}

/** What they last wrote on one post or on any, or empty. */
export function getLatestSaid(person: BoardPerson, postID: string | null): string {
  const written = person.engagements.find(
    (engagement) => engagement.text !== '' && (postID === null || engagement.postID === postID)
  );
  return written !== undefined ? written.text : '';
}

/** Search over name, handle, bio and the company they name. */
export function checkMatchesSearch(person: BoardPerson, query: string): boolean {
  const wanted = query.trim().toLowerCase();
  if (wanted === '') return true;
  const company = person.company;
  return [
    person.name,
    person.handle,
    person.bio,
    company !== null ? company.name : '',
    company !== null ? company.domain : ''
  ].some((field) => field.toLowerCase().includes(wanted));
}

/** "named in 10 bios", "from a profile website": how a company is known. */
export function describeCompanySource(group: CompanyGroup): string {
  const bios = group.bioCount === 1 ? 'a bio' : `${group.bioCount} bios`;
  const websites =
    group.websiteCount === 1 ? 'a profile website' : `${group.websiteCount} profile websites`;
  if (group.websiteCount === 0) return `named in ${bios}`;
  if (group.bioCount === 0) return `from ${websites}`;
  return `named in ${bios} and ${websites}`;
}

export function getPostsStats(posts: ReadPost[]): PostsStats {
  const best = [...posts].sort((left, right) => right.buyerCount - left.buyerCount)[0];
  const shares = posts
    .filter((post) => post.peopleCount > 0)
    .map((post) => post.buyerCount / post.peopleCount);
  return {
    postsChecked: posts.length,
    bestPost:
      best !== undefined ? { buyerCount: best.buyerCount, createdAt: best.post.createdAt } : null,
    averageShare:
      shares.length > 0 ? shares.reduce((sum, share) => sum + share, 0) / shares.length : 0,
    views: posts.reduce((sum, post) => sum + post.post.viewCount, 0)
  };
}

/** Why someone could buy, in three plain lines at most. */
function buildReasons(person: BoardPerson): string[] {
  const company = person.company;
  const asked = person.engagements.some(
    (engagement) =>
      engagement.text.includes('?') === true && checkIsSilent(engagement.kind) === false
  );
  const posts = person.postIDs.length;
  const engagement =
    asked === true
      ? posts > 1
        ? `Asked a question and engaged with ${posts} of your posts`
        : 'Asked a question on your post'
      : posts > 1
        ? `Engaged with ${posts} of your posts`
        : describeOneEngagement(person.engagements[0]);
  return [
    // Jev's role is what made them a buyer; the bio's first line is often not a job at all.
    `Reads as ${getRoleOption(person.role)}`,
    company === null
      ? ''
      : company.source === 'bio'
        ? `Names ${company.name} in the bio`
        : `Profile website is ${company.domain}`,
    engagement
  ].filter((reason) => reason !== '');
}

function buildPerson(appearances: [Appearance, ...Appearance[]], now: number): BoardPerson {
  const [newest] = appearances;
  const engagements = appearances
    .flatMap(({ analysis, person }) =>
      person.engagements.map((engagement) => ({
        postID: analysis.post.postID,
        postText: analysis.post.text,
        kind: engagement.kind,
        replyID: engagement.postID,
        text: engagement.text,
        at: engagement.at !== '' ? engagement.at : analysis.post.createdAt,
        hasInterest: person.judgement.genuineInterest >= JUDGE_CONFIG.interestThreshold
      }))
    )
    .sort((left, right) => right.at.localeCompare(left.at));
  const withCompany = appearances.find(({ person }) => person.company !== null);
  const withEmail = appearances.find(({ person }) => person.emailStatus === 'found');
  const withPhone = appearances.find(({ person }) => person.phoneStatus === 'found');
  const postIDs = appearances.map(({ analysis }) => analysis.post.postID);
  const person: BoardPerson = {
    handle: newest.person.handle,
    name: newest.person.name,
    bio: newest.person.bio,
    title: newest.person.title,
    role: newest.person.judgement.role,
    company: withCompany !== undefined ? withCompany.person.company : null,
    website: newest.person.website,
    profileImageURL: newest.person.profileImageURL,
    followersCount: newest.person.followersCount,
    email: withEmail !== undefined ? withEmail.person.email : '',
    emailStatus: getEmailStatus(appearances.map((appearance) => appearance.person.emailStatus)),
    phone: withPhone !== undefined ? withPhone.person.phone : '',
    phoneStatus: getPhoneStatus(appearances.map((appearance) => appearance.person.phoneStatus)),
    warmth: computeWarmth(
      engagements,
      Math.max(...appearances.map((appearance) => appearance.person.judgement.buyerScore)),
      now
    ),
    engagements: engagements.map(({ hasInterest: _, ...engagement }) => engagement),
    postIDs: postIDs.filter((postID, index) => postIDs.indexOf(postID) === index),
    reasons: []
  };
  return { ...person, reasons: buildReasons(person) };
}

/** The best news across posts: an email found anywhere, then one still being looked up. */
function getEmailStatus(statuses: EmailStatus[]): EmailStatus {
  const order: EmailStatus[] = ['found', 'pending', 'notFound', 'notEligible', 'notLooked'];
  const best = order.find((status) => statuses.includes(status));
  return best !== undefined ? best : 'notLooked';
}

/** A phone found on any post, then a lookup that found nothing. */
function getPhoneStatus(statuses: PhoneStatus[]): PhoneStatus {
  if (statuses.includes('found') === true) return 'found';
  return statuses.includes('notFound') === true ? 'notFound' : 'notLooked';
}

function groupCompanies(people: BoardPerson[]): CompanyGroup[] {
  const groups: CompanyGroup[] = [];
  for (const person of people) {
    const company = person.company;
    if (company === null) continue;
    const group = groups.find((candidate) => candidate.key === company.key);
    if (group === undefined) {
      groups.push({
        key: company.key,
        name: company.name,
        domain: company.domain,
        bioCount: company.source === 'bio' ? 1 : 0,
        websiteCount: company.source === 'website' ? 1 : 0,
        warmth: person.warmth,
        people: [person]
      });
      continue;
    }
    group.people.push(person);
    group.warmth = Math.max(group.warmth, person.warmth);
    if (company.source === 'bio') {
      group.bioCount += 1;
      group.name = company.name;
    } else group.websiteCount += 1;
    if (group.domain === '') group.domain = company.domain;
  }
  return groups.sort((left, right) =>
    compareInOrder(right.people.length - left.people.length, right.warmth - left.warmth)
  );
}

const ENGAGEMENT_LINES = {
  repost: 'Reposted your post',
  quote: 'Quoted your post',
  reply: 'Replied to your post',
  reaction: 'Reacted to your post',
  comment: 'Commented on your post'
} as const;

function describeOneEngagement(engagement: BoardEngagement | undefined): string {
  if (engagement === undefined) return '';
  return ENGAGEMENT_LINES[engagement.kind];
}

/** The most recently read of these answers, for the "just checked" line, or null for none. */
export function getNewestSummary(summaries: PostSummary[]): PostSummary | null {
  return summaries.reduce<PostSummary | null>(
    (newest, summary) =>
      newest === null || Date.parse(summary.judgedAt) > Date.parse(newest.judgedAt)
        ? summary
        : newest,
    null
  );
}
