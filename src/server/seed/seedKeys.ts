/** Every result store key seeding uses, under `seed:`. Posts read share autopost's markers. */
export const seedTickBucket = (minute: string) => `seed:tick:${minute}`;
export const seedDayDoneBucket = (day: string) => `seed:done:${day}`;
export const seedDailyReadsBucket = (day: string) => `seed:reads:${day}`;
/** One try per handle per UTC day, so a refusal is tried again tomorrow, never every minute. */
export const seedTryBucket = (handle: string, day: string) => `seed:try:${handle}:${day}`;
/** A value, not a claim: claims expire after 8 days, and a handle is seeded once ever. */
export const seedHandleKey = (handle: string) => `seed:handle:${handle}`;
