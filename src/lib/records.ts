import { z } from 'zod';
import type { Profile } from '../types';

/** A profile with nothing known, for the fields a network does not give. */
export const EMPTY_PROFILE: Profile = {
  userID: '',
  handle: '',
  name: '',
  bio: '',
  location: '',
  followersCount: 0,
  followingCount: 0,
  postCount: 0,
  isVerified: false,
  createdAt: '',
  profileImageURL: '',
  website: ''
};

/** A list action's output: an array of items, anything else as none. */
export function parseRecords(value: unknown): unknown[] {
  return z.array(z.unknown()).catch([]).parse(value);
}

/** Handles come with or without the @, and in any case. */
export function normalizeHandle(handle: string): string {
  return handle.trim().replace(/^@/, '').toLowerCase();
}
