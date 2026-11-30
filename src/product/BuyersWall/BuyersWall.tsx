import type { ReactNode } from 'react';
import { facesShown, getBuyerSeeds, getFaceSize } from '@/lib/buyerFaces';
import { formatCount } from '@/lib/format';
import { OutcomeWindow } from '@/product/OutcomeWindow';
import { PixelFace } from '@/product/PixelFace';

type BuyersWallProps = {
  className?: string;
  postID: string;
  count: number;
  /** Beside the count: out of how many, in the app. */
  aside?: ReactNode;
};

/**
 * The people who could buy as made-up faces, never photos or names: big faces for a few, a wall
 * for a crowd, and "+N" past it. New faces fade in as a read finds them.
 */
export const BuyersWall = ({ className, postID, count, aside }: BuyersWallProps) => {
  const faceCount = Math.min(facesShown, count);
  return (
    <OutcomeWindow tone="buyer" count={count} aside={aside} className={className}>
      <ul className="mt-3.5 flex min-h-12 flex-wrap gap-2" aria-label="Faces made up, names hidden">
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
