/**
 * The one model Lurka deploys: a row per person sorted, per post read in the app or from the
 * command line. Each row also carries its post and its read, so the app can list a post the
 * command line saved without the app's own posts list.
 */
export const ENGAGER_MODEL_SLUG = 'lurka_engagers';

export const ENGAGER_TABLE = `object.${ENGAGER_MODEL_SLUG}`;

export const ENGAGER_COLUMNS = [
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
  { slug: 'judged_at', type: 'date' },
  { slug: 'post_text', type: 'string' },
  { slug: 'post_created_at', type: 'date' },
  { slug: 'post_view_count', type: 'number' },
  { slug: 'post_reply_count', type: 'number' },
  { slug: 'post_repost_count', type: 'number' },
  { slug: 'post_quote_count', type: 'number' },
  { slug: 'post_author_handle', type: 'string' },
  { slug: 'post_author_name', type: 'string' },
  { slug: 'post_author_image_url', type: 'string' },
  { slug: 'engaged_count', type: 'number' },
  { slug: 'sells_to', type: 'string' },
  { slug: 'source', type: 'string' }
] as const;
