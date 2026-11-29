import type { Engager, XUser } from '../types';

/**
 * The author's own accounts: theirs and every @handle their bio names, such as the company they
 * work at. Those are the user's side of the post, never buyers in its crowd.
 */
export function getHouseHandles(author: XUser): string[] {
  const mentioned = author.bio.match(/@(\w{1,15})/g);
  const handles = mentioned !== null ? mentioned.map((mention) => mention.slice(1)) : [];
  return [author.handle, ...handles].map((handle) => handle.toLowerCase());
}

export function isHouseAccount(houseHandles: string[], handle: string): boolean {
  return houseHandles.includes(handle.toLowerCase());
}

/** Everyone in the crowd but the author's own accounts: the people a read sorts and counts. */
export function removeHouseAccounts(people: Engager[], author: XUser): Engager[] {
  const houseHandles = getHouseHandles(author);
  return people.filter((engager) => isHouseAccount(houseHandles, engager.user.handle) === false);
}
