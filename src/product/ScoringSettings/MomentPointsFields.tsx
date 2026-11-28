import { moments as allMoments } from '@/lib/moments';
import type { MomentSlug } from '@/types';
import { NumberField } from './NumberField';

type MomentPointsFieldsProps = {
  idPrefix: string;
  momentPoints: Record<MomentSlug, number>;
  moments: Record<MomentSlug, boolean>;
  onChange: (momentPoints: Record<MomentSlug, number>) => void;
};

export const MomentPointsFields = ({
  idPrefix,
  momentPoints,
  moments,
  onChange
}: MomentPointsFieldsProps) =>
  allMoments.map((moment) => (
    <NumberField
      key={moment.slug}
      id={`${idPrefix}-moment-${moment.slug}`}
      label={moment.title}
      description={
        moments[moment.slug] === true
          ? 'Each time it happens.'
          : 'Off in Signals, so it adds nothing.'
      }
      value={momentPoints[moment.slug]}
      onChange={(points) => onChange({ ...momentPoints, [moment.slug]: points })}
    />
  ));
