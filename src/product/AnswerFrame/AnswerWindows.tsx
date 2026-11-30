import type { ReactNode } from 'react';
import { getGroupsTotal } from '@/lib/notBuyers';
import { BuyersWall } from '@/product/BuyersWall';
import { JevWindow } from '@/product/JevWindow';
import { NotBuyersBreakdown } from '@/product/NotBuyersBreakdown';
import { SaidList } from '@/product/SaidList';
import type { JevRow, NotBuyerGroup } from '@/types';
import { AnswerFrame } from './AnswerFrame';

type AnswerWindowsProps = {
  postID: string;
  jevLine: string;
  /** How full Jev's bar is, from 0 to 1. */
  jevShare: number;
  jevRows: JevRow[];
  jevRowsLabel: string;
  buyerCount: number;
  groups: NotBuyerGroup[];
  /**
   * What they said: read rows, or placeholders while there are none. Left out in the app, where
   * the people table under the frame shows everyone.
   */
  said?: ReactNode;
  saidFooter?: ReactNode;
  isSaidFaded?: boolean;
};

/**
 * The frame's windows in their fixed order (Jev, Could buy beside Not buyers, then What they said
 * on the public pages), so every state of a post fills the same boxes instead of drawing its own.
 */
export const AnswerWindows = ({
  postID,
  jevLine,
  jevShare,
  jevRows,
  jevRowsLabel,
  buyerCount,
  groups,
  said,
  saidFooter,
  isSaidFaded = false
}: AnswerWindowsProps) => (
  <AnswerFrame postID={postID}>
    <JevWindow line={jevLine} share={jevShare} rows={jevRows} rowsLabel={jevRowsLabel} />
    <div className="grid gap-4 sm:grid-cols-2 md:gap-5">
      <BuyersWall postID={postID} count={buyerCount} />
      <NotBuyersBreakdown total={getGroupsTotal(groups)} groups={groups} />
    </div>
    {said !== undefined ? (
      <SaidList footer={saidFooter} isFaded={isSaidFaded}>
        {said}
      </SaidList>
    ) : null}
  </AnswerFrame>
);
