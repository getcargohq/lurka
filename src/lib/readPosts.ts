import type { DeletedPost, JudgedPerson, PostAnalysis, ReadPost } from '../types';
import { countBreakdown } from './summary';

/**
 * The signed-in posts list: the app's own entries, plus the posts only the workspace model
 * holds (the command line's), newest first, at most `limit`. The app's entry wins for a post
 * both hold. A model read older than the post's deletion is rows Cargo still returns.
 */
export function mergeReadPosts(
  appPosts: ReadPost[],
  modelPosts: ReadPost[],
  deletedPosts: DeletedPost[],
  limit: number
): ReadPost[] {
  const listed = new Set(appPosts.map((entry) => entry.post.postID));
  const added = modelPosts.filter(
    (entry) => listed.has(entry.post.postID) === false && isDeleted(entry, deletedPosts) === false
  );
  return interleaveNewestFirst(appPosts, added).slice(0, limit);
}

/** A lookup still pending once no lookup is alive for its read will not answer any more. */
export function settlePendingEmails(people: JudgedPerson[]): JudgedPerson[] {
  return people.map((person) =>
    person.emailStatus === 'pending' ? { ...person, emailStatus: 'notFound' } : person
  );
}

/** A finished read rebuilt from a posts list entry and the model rows of that read. */
export function buildAnalysisFromRead(
  entry: ReadPost,
  people: JudgedPerson[]
): PostAnalysis | null {
  if (people.length === 0) return null;
  return {
    post: entry.post,
    counts: {
      reposts: entry.post.repostCount,
      replies: entry.post.replyCount,
      quotes: entry.post.quoteCount,
      engaged: Math.max(entry.engagedCount, people.length),
      people: people.length
    },
    breakdown: countBreakdown(people),
    previews: [],
    sellsTo: entry.sellsTo,
    judgedAt: entry.judgedAt,
    people,
    creditsUsed: 0
  };
}

function isDeleted(entry: ReadPost, deletedPosts: DeletedPost[]): boolean {
  return (
    deletedPosts.some(
      (deleted) =>
        deleted.postID === entry.post.postID &&
        Date.parse(deleted.deletedAt) >= Date.parse(entry.judgedAt)
    ) === true
  );
}

/** Merges the two lists by read date and keeps the app's own order among its entries. */
function interleaveNewestFirst(appPosts: ReadPost[], modelPosts: ReadPost[]): ReadPost[] {
  const merged: ReadPost[] = [];
  const pending = { app: [...appPosts], model: [...modelPosts] };
  while (pending.app.length > 0 || pending.model.length > 0) {
    const [nextApp] = pending.app;
    const [nextModel] = pending.model;
    const isModelNext =
      nextApp === undefined ||
      (nextModel !== undefined && Date.parse(nextModel.judgedAt) > Date.parse(nextApp.judgedAt));
    const takenFrom = isModelNext === true ? pending.model : pending.app;
    const taken = takenFrom.shift();
    if (taken !== undefined) merged.push(taken);
  }
  return merged;
}
