import { cn } from '@cargo-ai/ui/lib/utils';
import type { ReactNode } from 'react';
import { AnswerColumns, AnswerWindows } from '@/product/AnswerFrame';
import { PostStatement } from '@/product/PostStatement';
import { SAID_FOOTER, SaidPlaceholders } from '@/product/SaidList';
import type { JevRow, NotBuyerGroup, PostCard } from '@/types';

type StateViewProps = {
  postID: string;
  post: PostCard | null;
  /** The heading, in words: where the post stands. */
  title: ReactNode;
  text: string;
  /** What the visitor can do from here. */
  actions?: ReactNode;
  jevLine: string;
  jevShare?: number;
  jevRows?: JevRow[];
  buyerCount?: number;
  groups: NotBuyerGroup[];
  /** Under What they said, which stays empty in every state but the answer. */
  saidNote: string;
  /** In the app the page frame already sets the width and padding. */
  isInApp?: boolean;
};

/**
 * A post that is waiting, stopped or has nobody who could buy, in the same two columns and the
 * same windows as the answer, each window showing where things stand.
 */
export const StateView = ({
  postID,
  post,
  title,
  text,
  actions,
  jevLine,
  jevShare = 0,
  jevRows = [],
  buyerCount = 0,
  groups,
  saidNote,
  isInApp = false
}: StateViewProps) => (
  <AnswerColumns
    isInApp={isInApp}
    left={
      <PostStatement postID={postID} post={post} number={null} sentence={title}>
        <p className="max-w-md text-base leading-relaxed text-pretty text-secondary-foreground">
          {text}
        </p>
        {actions !== undefined ? (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </PostStatement>
    }
    right={
      <AnswerWindows
        postID={postID}
        jevLine={jevLine}
        jevShare={jevShare}
        jevRows={jevRows}
        jevRowsLabel="Where the read stands"
        buyerCount={buyerCount}
        groups={groups}
        said={isInApp === true ? undefined : <SaidPlaceholders />}
        saidFooter={
          <p className={cn(SAID_FOOTER, 'font-normal text-muted-foreground')}>{saidNote}</p>
        }
      />
    }
  />
);
