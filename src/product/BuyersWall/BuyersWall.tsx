import { FACES_SHOWN, getBuyerSeeds, getFaceSize } from '@/lib/buyerFaces';
import { formatCount } from '@/lib/format';
import { OutcomeWindow } from '@/product/OutcomeWindow';
import { PixelFace } from '@/product/PixelFace';

type BuyersWallProps = {
  postID: string;
  count: number;
};

/**
 * The people who could buy as made-up faces, never photos or names: big faces for a few, a wall
 * for a crowd, and "+N" past it. New faces fade in as a read finds them.
 */
export const BuyersWall = ({ postID, count }: BuyersWallProps) => {
  const faceCount = Math.min(FACES_SHOWN, count);
  return (
    <OutcomeWindow tone="buyer" count={count}>
      <p className="sr-only">
        {formatCount(count)} {count === 1 ? 'person' : 'people'} could buy. Names stay hidden.
      </p>
      <ul className="mt-3.5 flex min-h-12 flex-wrap gap-2" aria-hidden="true">
        {getBuyerSeeds(postID, faceCount).map((seed) => (
          <li key={seed} className="animate-in fade-in zoom-in motion-reduce:animate-none">
            <PixelFace seed={seed} className={getFaceSize(faceCount)} isBuyer />
          </li>
        ))}
        {count > faceCount ? (
          <li className="grid place-items-center px-1.5 text-muted-foreground">
            +{formatCount(count - faceCount)}
          </li>
        ) : null}
      </ul>
    </OutcomeWindow>
  );
};
