import { checkIsBuyer } from '../../../lib/buyerRule';
import { getTitle } from '../../../lib/company';
import { parseJSON } from '../../../lib/json';
import { NOT_CHECKED } from '../../../lib/promoter';
import { zodEngagerEngagements, zodEngagerRow } from '../../../lib/validators';
import type { EngagerSource, JudgedPerson, PostAnalysis } from '../../../types';

/**
 * One model row per person, as the engagers model declares its columns. The post and the read
 * ride on every row, so the posts the command line saves can be listed and opened in the app.
 */
export function buildEngagerRow(
  analysis: PostAnalysis,
  person: JudgedPerson,
  source: EngagerSource
) {
  const { post, judgedAt } = analysis;
  const times = person.engagements.map((engagement) => engagement.at).filter((at) => at !== '');
  return {
    post_id: post.postID,
    handle: person.handle,
    name: person.name,
    bio: person.bio,
    title: person.title,
    company: person.company !== null ? person.company.name : '',
    company_domain: person.company !== null ? person.company.domain : '',
    company_source: person.company !== null ? person.company.source : '',
    website: person.website,
    profile_image_url: person.profileImageURL,
    followers_count: person.followersCount,
    role: person.judgement.role,
    buyer_score: person.judgement.buyerScore,
    genuine_interest: person.judgement.genuineInterest,
    is_buyer: person.isBuyer,
    set_aside: person.promoter.isSetAside,
    set_aside_reason: person.promoter.reason,
    engagements: JSON.stringify(person.engagements),
    last_engaged_at: times.length > 0 ? [...times].sort().reverse()[0] : judgedAt,
    email: person.email,
    email_status: person.emailStatus,
    phone: person.phone,
    phone_status: person.phoneStatus,
    judged_at: judgedAt,
    post_text: post.text,
    post_created_at: post.createdAt,
    post_view_count: post.viewCount,
    post_reply_count: post.replyCount,
    post_repost_count: post.repostCount,
    post_quote_count: post.quoteCount,
    post_author_handle: post.authorHandle,
    post_author_name: post.authorName,
    post_author_image_url: post.authorImageURL,
    engaged_count: analysis.counts.engaged,
    sells_to: analysis.sellsTo,
    source
  };
}

/** A model row back into a person: the model is where a signed-in read lives. */
export function parseEngagerRow(row: unknown): JudgedPerson {
  const raw = zodEngagerRow.parse(row);
  const judgement = {
    role: raw.role,
    roleConfidence: 0,
    buyerScore: raw.buyer_score,
    genuineInterest: raw.genuine_interest
  };
  const promoter = { ...NOT_CHECKED, isSetAside: raw.set_aside, reason: raw.set_aside_reason };
  const engagements = zodEngagerEngagements.catch([]).parse(parseJSON(raw.engagements));
  const source =
    raw.company_source === 'bio' || raw.company_source === 'website' ? raw.company_source : null;
  return {
    handle: raw.handle,
    name: raw.name,
    bio: raw.bio,
    // Titles stored before the job check could be a place or a motto; the check drops those.
    title: getTitle(raw.title),
    company:
      source !== null && raw.company !== ''
        ? {
            name: raw.company,
            key: raw.company
              .replace(/^@/, '')
              .toLowerCase()
              .replace(/[^a-z0-9]/g, ''),
            domain: raw.company_domain,
            source
          }
        : null,
    website: raw.website,
    profileImageURL: raw.profile_image_url,
    followersCount: raw.followers_count,
    engagements,
    judgement,
    promoter,
    isBuyer: checkIsBuyer(judgement, promoter),
    email: raw.email,
    // Still pending: whether a lookup is alive to answer it is the store's to say (settlePendingEmails).
    emailStatus: raw.email_status,
    phone: raw.phone,
    phoneStatus: raw.phone_status
  };
}
