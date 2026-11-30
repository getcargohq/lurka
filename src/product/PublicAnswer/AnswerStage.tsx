import { getBuyerSeed } from '@/lib/buyerFaces';
import { formatCount } from '@/lib/format';
import { describeSampleBrief } from '@/lib/summary';
import { AnswerFrame } from '@/product/AnswerFrame';
import { BuyersWall } from '@/product/BuyersWall';
import { JevWindow } from '@/product/JevWindow';
import { NotBuyersBreakdown } from '@/product/NotBuyersBreakdown';
import { SaidList, SaidRow, saidFooter } from '@/product/SaidList';
import type { PostSummary } from '@/types';
import { UnlockLink } from './UnlockLink';

type AnswerStageProps = {
  summary: PostSummary;
  unlockHref: string;
};

/**
 * The answer's frame, filled: Jev done, the buyers as made-up faces, everyone else by group, and
 * what the buyers said, fading into how many more sit behind sign-in. The reading page shows the
 * same windows while they fill.
 */
export const AnswerStage = ({ summary, unlockHref }: AnswerStageProps) => {
  const { breakdown, counts, post, previews } = summary;
  const sample = describeSampleBrief(counts);
  const hidden = Math.max(0, breakdown.couldBuy - previews.length);
  const groups = [
    { label: 'Creators', count: breakdown.creators },
    { label: 'Engineers', count: breakdown.engineers },
    { label: 'Bots, promoters', count: breakdown.botsAndPromoters },
    { label: 'Others', count: breakdown.others }
  ];
  const notBuyers = groups.reduce((sum, group) => sum + group.count, 0);
  return (
    <AnswerFrame postID={post.postID}>
      <JevWindow
        line={`Done. Sorted ${formatCount(counts.people)} people.`}
        share={1}
        rowsLabel="The sort"
        rows={[
          {
            key: 'sample',
            text: sample !== null ? sample : 'everyone who engaged',
            value: `${formatCount(counts.people)} / ${formatCount(counts.people)}`,
            isBuyer: false
          },
          {
            key: 'buyers',
            text: 'could buy',
            value: formatCount(breakdown.couldBuy),
            isBuyer: true
          },
          { key: 'others', text: 'not buyers', value: formatCount(notBuyers), isBuyer: false }
        ]}
      />
      <div className="grid gap-4 sm:grid-cols-2 md:gap-5">
        <BuyersWall postID={post.postID} count={breakdown.couldBuy} />
        <NotBuyersBreakdown total={notBuyers} groups={groups} />
      </div>
      <SaidList
        isFaded={hidden > 0 && previews.length > 2}
        footer={
          hidden > 0 ? (
            <UnlockLink
              href={unlockHref}
              className={`${saidFooter} transition-colors hover:bg-buyer-subtle`}
            >
              <span className="tabular-nums">{formatCount(hidden)}</span> more, with names and how
              to reach them
            </UnlockLink>
          ) : null
        }
      >
        {previews.map((preview, index) => (
          <SaidRow
            key={`${preview.role}-${preview.said}`}
            preview={preview}
            seed={getBuyerSeed(post.postID, index)}
          />
        ))}
      </SaidList>
    </AnswerFrame>
  );
};
