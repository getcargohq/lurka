import type { ReactNode } from 'react';
import { getBuyerSeed } from '@/lib/buyerFaces';
import { getDoneJevLine, getDoneJevRows } from '@/lib/jevRows';
import { getBreakdownGroups } from '@/lib/notBuyers';
import { AnswerWindows } from '@/product/AnswerFrame';
import { SaidRow } from '@/product/SaidList';
import type { PostSummary } from '@/types';

type AnswerStageProps = {
  summary: PostSummary;
  /**
   * Under What they said: where the rest of the buyers are, behind sign-in. Left out in the app,
   * where the people table shows everyone, and the window with it.
   */
  saidFooter?: (hidden: number) => ReactNode;
};

/**
 * The answer's windows, filled: Jev done, the buyers as made-up faces, everyone else by group, and
 * what the buyers said, fading into where the rest are. The public answer and the app share it.
 */
export const AnswerStage = ({ summary, saidFooter }: AnswerStageProps) => {
  const { breakdown, post, previews } = summary;
  const hidden = Math.max(0, breakdown.couldBuy - previews.length);
  return (
    <AnswerWindows
      postID={post.postID}
      jevLine={getDoneJevLine(summary)}
      jevShare={1}
      jevRows={getDoneJevRows(summary)}
      jevRowsLabel="The sort"
      buyerCount={breakdown.couldBuy}
      groups={getBreakdownGroups(breakdown)}
      isSaidFaded={hidden > 0 && previews.length > 2}
      said={
        saidFooter === undefined
          ? undefined
          : previews.map((preview, index) => (
              <SaidRow
                key={`${preview.role}-${preview.said}`}
                preview={preview}
                seed={getBuyerSeed(post.postID, index)}
              />
            ))
      }
      saidFooter={saidFooter === undefined ? undefined : saidFooter(hidden)}
    />
  );
};
