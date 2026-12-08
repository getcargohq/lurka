/** Every result store key autopost uses, under `autopost:`. `mode` keeps dry runs apart. */
export const AUTOPOST_PENDING_KEY = 'autopost:pending';

export const autopostTickBucket = (minute: string) => `autopost:tick:${minute}`;
export const discoveredBucket = (mode: string, day: string) => `autopost:discovered:${mode}:${day}`;
export const discoverTryBucket = (mode: string, hour: string) =>
  `autopost:discover-try:${mode}:${hour}`;
export const discoverDayTriesBucket = (mode: string, day: string) =>
  `autopost:discover-tries:${mode}:${day}`;
export const dailyReadsBucket = (day: string) => `autopost:reads:${day}`;
export const postReadBucket = (postID: string) => `autopost:read:${postID}`;
export const dailyPostsBucket = (day: string) => `autopost:posts:${day}`;
export const hourSlotBucket = (hour: string) => `autopost:slot:${hour}`;
export const postedBucket = (mode: string, postID: string) => `autopost:posted:${mode}:${postID}`;
export const digestBucket = (mode: string, day: string) => `autopost:digest:${mode}:${day}`;
/** The company a launch was made for, as the launch check found it, for the digest's tag. */
export const companyKey = (postID: string) => `autopost:company:${postID}`;
/** The launches read on a UTC day, for the next day's digest. */
export const dayReadsKey = (day: string) => `autopost:day:${day}`;
