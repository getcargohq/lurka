import type { Profile, SourcePost, WrittenPost } from '../types';
import { getLinkedInID, toLinkedInKey } from './platform';
import { EMPTY_PROFILE } from './records';
import {
  EMPTY_LINKEDIN_PERSON,
  zodLinkedInAuthor,
  zodLinkedInComment,
  zodLinkedInPost,
  zodLinkedInReaction
} from './validators';

const PROFILE_NAME_PATTERN = /linkedin\.com\/in\/([^/?#]+)/i;

const EMPTY_WRITTEN_POST: WrittenPost = {
  postID: '',
  text: '',
  createdAt: '',
  author: EMPTY_PROFILE,
  quotedPostID: '',
  quotedHandle: '',
  quotedText: '',
  isRepost: false,
  repostedHandle: '',
  repostedText: ''
};

/**
 * `enrichPost`, with LinkedIn's counts in the slots both networks share: reactions where
 * reposts are, comments where replies are, and reposts where quotes are, so the counts line up
 * with the lists read after it. LinkedIn gives no view count and no author photo or headline
 * here.
 */
export function parseLinkedInPost(value: unknown): SourcePost {
  const raw = zodLinkedInPost.catch(zodLinkedInPost.parse({})).parse(value);
  const profileName = getProfileName(raw.linkedin_profile_url);
  return {
    postID: raw.linkedin_post_id !== '' ? toLinkedInKey(raw.linkedin_post_id) : '',
    text: raw.content_text,
    createdAt: raw.published_date,
    likeCount: raw.reaction_count,
    repostCount: raw.reaction_count,
    replyCount: raw.comment_count,
    quoteCount: raw.repost_count,
    viewCount: 0,
    author: {
      ...EMPTY_PROFILE,
      userID: profileName,
      handle: profileName !== '' ? toLinkedInKey(profileName) : '',
      name: raw.full_name
    }
  };
}

/**
 * The author with what `enrichProfile` adds: headline as bio, photo, followers and company
 * website, and the member id their reactions carry. The handle stays the profile name.
 */
export function addLinkedInProfile(
  author: Profile,
  value: unknown
): { author: Profile; memberHandle: string } {
  const parsed = zodLinkedInAuthor.safeParse(value);
  if (parsed.success === false) return { author, memberHandle: '' };
  const raw = parsed.data;
  return {
    author: {
      ...author,
      name: raw.full_name !== '' ? raw.full_name : author.name,
      bio: raw.headline,
      location: raw.location,
      followersCount: raw.follower_count,
      profileImageURL: raw.profile_image_url,
      website: raw.company_website
    },
    memberHandle: raw.urn !== '' ? toLinkedInKey(raw.urn) : ''
  };
}

/** Everyone in `searchPostReactions`, keyed by member id so a reaction and a comment meet. */
export function parseLinkedInReactors(records: unknown[]): Profile[] {
  return records
    .map((record) =>
      toProfile(zodLinkedInReaction.catch({ reactor: EMPTY_LINKEDIN_PERSON }).parse(record).reactor)
    )
    .filter((user) => user.handle !== '');
}

/**
 * Every comment and reply under it from `searchPostComments`, as written posts, and each
 * commenter's profile name by member id. LinkedIn gives a comment no id Lurka can answer, so
 * `postID` stays empty.
 */
export function parseLinkedInComments(records: unknown[]): {
  comments: WrittenPost[];
  profileNames: Map<string, string>;
} {
  const comments: WrittenPost[] = [];
  const profileNames = new Map<string, string>();
  for (const record of records) {
    const parsed = zodLinkedInComment.safeParse(record);
    if (parsed.success === false) continue;
    const { replies, ...comment } = parsed.data;
    for (const item of [comment, ...replies]) {
      const author = toProfile(item.commenter);
      const name = getProfileName(item.commenter.linkedin_url);
      if (author.handle !== '' && name !== '') profileNames.set(author.handle, name);
      comments.push({
        ...EMPTY_WRITTEN_POST,
        text: item.text.trim(),
        createdAt: toISODate(item.created_at),
        author
      });
    }
  }
  return { comments, profileNames };
}

/**
 * Every handle the post's author goes by: comments carry the profile name someone chose and
 * reactions only the member id, so the author is found by their profile name among
 * commenters, and by the member id `enrichProfile` gave.
 */
export function getAuthorHandles(
  profileNames: Map<string, string>,
  authorHandle: string,
  memberHandle: string
): Set<string> {
  const authorName = getLinkedInID(authorHandle);
  const handles = new Set(
    [...profileNames].filter(([, name]) => name === authorName).map(([handle]) => handle)
  );
  if (memberHandle !== '') handles.add(memberHandle);
  return handles;
}

/**
 * The name in a profile link: the one someone chose (`in/jane-doe`), or the member id
 * LinkedIn uses when it gives no other (`in/ACoAA…`). Empty when the link is not a profile.
 */
function getProfileName(url: string): string {
  const match = url.match(PROFILE_NAME_PATTERN);
  return match !== null && match[1] !== undefined ? decodeURIComponent(match[1]) : '';
}

/** A LinkedIn person as a profile: the headline is what a bio is on X. */
function toProfile(person: typeof EMPTY_LINKEDIN_PERSON): Profile {
  return {
    ...EMPTY_PROFILE,
    userID: person.urn,
    handle: person.urn !== '' ? toLinkedInKey(person.urn) : '',
    name: person.name,
    bio: person.headline,
    profileImageURL: person.image_url
  };
}

/** LinkedIn times comments in milliseconds; an unreadable time stays empty. */
function toISODate(milliseconds: number): string {
  if (milliseconds <= 0) return '';
  const date = new Date(milliseconds);
  return Number.isNaN(date.getTime()) === true ? '' : date.toISOString();
}
