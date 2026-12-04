'use client';

import { useEffect } from 'react';
import { sendAnalyticsEvent } from '@/lib/analytics';
import { getPlatform } from '@/lib/platform';
import type { PostSummary } from '@/types';

/** Tells Google Analytics a visitor got an answer, the step between pasting and signing in. */
export const AnswerViewed = ({ summary }: { summary: PostSummary }) => {
  const { postID } = summary.post;
  const couldBuy = summary.breakdown.couldBuy;
  const engaged = summary.counts.engaged;
  useEffect(() => {
    sendAnalyticsEvent({
      name: 'answer_viewed',
      params: { network: getPlatform(postID), could_buy: couldBuy, engaged }
    });
  }, [postID, couldBuy, engaged]);
  return null;
};
