import type { Guide } from '../types';
import { LAUNCH_BUYERS_GUIDE } from './guideContent/launchBuyers';
import { LEADS_FROM_ENGAGEMENT_GUIDE } from './guideContent/leadsFromEngagement';
import { SEE_WHO_ENGAGED_GUIDE } from './guideContent/seeWhoEngaged';

/** The public guides, in the order the footer lists them. */
export const GUIDES: Guide[] = [
  SEE_WHO_ENGAGED_GUIDE,
  LEADS_FROM_ENGAGEMENT_GUIDE,
  LAUNCH_BUYERS_GUIDE
];

/** The guide at a slug, or null when there is none. */
export function getGuide(slug: string): Guide | null {
  const guide = GUIDES.find((entry) => entry.slug === slug);
  return guide !== undefined ? guide : null;
}

/** The other guides, for the links at the end of one. */
export function getOtherGuides(slug: string): Guide[] {
  return GUIDES.filter((entry) => entry.slug !== slug);
}
