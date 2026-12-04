import type { LinkedInPerson, XPost, XUser, XWrittenPost } from '../types';
import { toLinkedInKey } from './platform';
import {
  EMPTY_X_USER,
  zodLinkedInActivity,
  zodLinkedInAuthor,
  zodLinkedInComment,
  zodLinkedInPost,
  zodLinkedInReaction
} from './validators';

const PROFILE_NAME_PATTERN = /linkedin\.com\/in\/([^/?#]+)/i;

/**
 * The name in a profile link: the one someone chose (`in/jane-doe`), or the member id
 * LinkedIn uses when it gives no other (`in/ACoAA…`). Empty when the link is not a profile.
 */
export function getProfileName(url: string): string {
  const match = url.match(PROFILE_NAME_PATTERN);
  return match !== null && match[1] !== undefined ? decodeURIComponent(match[1]) : '';
}

/**
 * `enrichPost` in X's post shape: reactions stand where reposts do, comments where replies
 * do, and reposts where quotes do, so the counts line up with the lists read after it.
 * LinkedIn gives no view count and no author photo or headline here.
 */
export function parseLinkedInPost(value: unknown): XPost {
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
      ...EMPTY_X_USER_FIELDS,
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
  author: XUser,
  value: unknown
): { author: XUser; memberHandle: string } {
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
export function parseLinkedInReactors(records: unknown[]): XUser[] {
  return records
    .map((record) =>
      toUser(zodLinkedInReaction.catch({ reactor: EMPTY_PERSON }).parse(record).reactor)
    )
    .filter((user) => user.handle !== '');
}

/**
 * Every comment and reply under it from `searchPostComments`, as written posts. LinkedIn
 * gives a comment no id Lurka can answer, so `postID` stays empty.
 */
export function parseLinkedInComments(records: unknown[]): XWrittenPost[] {
  return records.flatMap((record) => {
    const parsed = zodLinkedInComment.safeParse(record);
    if (parsed.success === false) return [];
    const { replies, ...comment } = parsed.data;
    return [comment, ...replies].map((item) => ({
      ...EMPTY_WRITTEN_FIELDS,
      text: item.text.trim(),
      createdAt: toISODate(item.created_at),
      author: toUser(item.commenter)
    }));
  });
}

/**
 * The profile names of people who commented, by member id: comments carry the name someone
 * chose, reactions only the member id, so this is how the author's own comments are found.
 */
export function getCommenterProfileNames(records: unknown[]): Map<string, string> {
  const names = new Map<string, string>();
  for (const record of records) {
    const parsed = zodLinkedInComment.safeParse(record);
    if (parsed.success === false) continue;
    for (const item of [parsed.data, ...parsed.data.replies]) {
      const name = getProfileName(item.commenter.linkedin_url);
      if (item.commenter.urn !== '' && name !== '')
        names.set(toLinkedInKey(item.commenter.urn), name);
    }
  }
  return names;
}

/** `extractProfilePostActivity` as recent posts: reshares count as reposts of their author. */
export function parseLinkedInActivity(records: unknown[], owner: XUser): XWrittenPost[] {
  return records.flatMap((record) => {
    const parsed = zodLinkedInActivity.safeParse(record);
    if (parsed.success === false) return [];
    const raw = parsed.data;
    const isRepost = raw.linkedin_post_type.toLowerCase() === 'reshare';
    const originalName =
      raw.original_author.linkedin_profile_handle !== ''
        ? raw.original_author.linkedin_profile_handle
        : raw.original_author.sales_navigator_profile_id;
    return [
      {
        ...EMPTY_WRITTEN_FIELDS,
        postID: raw.linkedin_post_id !== '' ? toLinkedInKey(raw.linkedin_post_id) : '',
        text: isRepost === true ? '' : raw.content_text,
        createdAt: raw.published_date,
        author: owner,
        isRepost,
        repostedHandle: isRepost === true && originalName !== '' ? toLinkedInKey(originalName) : '',
        repostedText: isRepost === true ? raw.content_text : ''
      }
    ];
  });
}

const EMPTY_X_USER_FIELDS: XUser = {
  userID: EMPTY_X_USER.user_id,
  handle: EMPTY_X_USER.handle,
  name: EMPTY_X_USER.name,
  bio: EMPTY_X_USER.bio,
  location: EMPTY_X_USER.location,
  followersCount: 0,
  followingCount: 0,
  postCount: 0,
  isVerified: false,
  createdAt: '',
  profileImageURL: '',
  website: ''
};

const EMPTY_PERSON: LinkedInPerson = {
  name: '',
  headline: '',
  linkedin_url: '',
  image_url: '',
  urn: ''
};

const EMPTY_WRITTEN_FIELDS: XWrittenPost = {
  postID: '',
  text: '',
  createdAt: '',
  author: EMPTY_X_USER_FIELDS,
  quotedPostID: '',
  quotedHandle: '',
  quotedText: '',
  isRepost: false,
  repostedHandle: '',
  repostedText: ''
};

/** A LinkedIn person in X's user shape: the headline is what a bio is on X. */
function toUser(person: LinkedInPerson): XUser {
  return {
    ...EMPTY_X_USER_FIELDS,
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
