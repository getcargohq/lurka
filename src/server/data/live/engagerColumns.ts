/** The one model Realreach deploys: a row per person sorted, per post read signed in. */
export const engagerModelSlug = 'realreach_engagers';

export const engagerTable = `object.${engagerModelSlug}`;

export const engagerColumns = [
  { slug: 'post_id', type: 'string' },
  { slug: 'handle', type: 'string' },
  { slug: 'name', type: 'string' },
  { slug: 'bio', type: 'string' },
  { slug: 'title', type: 'string' },
  { slug: 'company', type: 'string' },
  { slug: 'company_domain', type: 'string' },
  { slug: 'company_source', type: 'string' },
  { slug: 'website', type: 'string' },
  { slug: 'profile_image_url', type: 'string' },
  { slug: 'followers_count', type: 'number' },
  { slug: 'role', type: 'string' },
  { slug: 'buyer_score', type: 'number' },
  { slug: 'genuine_interest', type: 'number' },
  { slug: 'is_buyer', type: 'boolean' },
  { slug: 'set_aside', type: 'boolean' },
  { slug: 'set_aside_reason', type: 'string' },
  { slug: 'engagements', type: 'string' },
  { slug: 'last_engaged_at', type: 'date' },
  { slug: 'email', type: 'string' },
  { slug: 'email_status', type: 'string' },
  { slug: 'phone', type: 'string' },
  { slug: 'phone_status', type: 'string' },
  { slug: 'judged_at', type: 'date' }
] as const;
