/** The one model Realreach deploys: a row per person judged, per post read signed in. */
export const engagerModelSlug = 'realreach_engagers';

export const engagerTable = `object.${engagerModelSlug}`;

export const engagerColumns = [
  { slug: 'post_id', type: 'string' },
  { slug: 'handle', type: 'string' },
  { slug: 'name', type: 'string' },
  { slug: 'title', type: 'string' },
  { slug: 'company', type: 'string' },
  { slug: 'website', type: 'string' },
  { slug: 'role', type: 'string' },
  { slug: 'buyer_score', type: 'number' },
  { slug: 'genuine_interest', type: 'number' },
  { slug: 'set_aside', type: 'boolean' },
  { slug: 'set_aside_reason', type: 'string' },
  { slug: 'how_engaged', type: 'string' },
  { slug: 'what_they_wrote', type: 'string' },
  { slug: 'email', type: 'string' },
  { slug: 'judged_at', type: 'date' }
] as const;
