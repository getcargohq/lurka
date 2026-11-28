import { Tooltip, TooltipContent, TooltipTrigger } from '@cargo-ai/ui/primitives/tooltip';
import { useState } from 'react';

type SparklineProps = {
  values: number[];
  unitLabel: string;
};

const width = 96;
const height = 24;
const padding = 3;

export const Sparkline = ({ values, unitLabel }: SparklineProps) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const highest = Math.max(...values, 1);
  const step = (width - padding * 2) / Math.max(values.length - 1, 1);
  const coordinates = values.map((value, index) => ({
    x: padding + index * step,
    y: height - padding - (value / highest) * (height - padding * 2)
  }));
  const points = coordinates.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const hovered = hoveredIndex === null ? null : coordinates[hoveredIndex];
  const weeksAgo = hoveredIndex === null ? 0 : values.length - 1 - hoveredIndex;

  return (
    <span className="relative inline-block" onMouseLeave={() => setHoveredIndex(null)}>
      <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-hidden="true">
        <polyline
          points={points}
          fill="none"
          strokeWidth="1.25"
          strokeLinejoin="round"
          className={hovered !== null ? 'stroke-foreground' : 'stroke-muted-foreground'}
        />
        {hovered !== null ? (
          <circle cx={hovered.x} cy={hovered.y} r="2.5" className="fill-foreground" />
        ) : null}
        {coordinates.map(({ x }, index) => (
          <rect
            key={x}
            x={x - step / 2}
            y="0"
            width={step}
            height={height}
            fill="transparent"
            onMouseEnter={() => setHoveredIndex(index)}
          />
        ))}
      </svg>
      <Tooltip open={hovered !== null}>
        <TooltipTrigger asChild>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute size-0"
            style={{
              left: hovered !== null ? hovered.x : 0,
              top: hovered !== null ? hovered.y : 0
            }}
          />
        </TooltipTrigger>
        <TooltipContent>
          <span className="font-medium tabular-nums">
            {hovered !== null && hoveredIndex !== null ? values[hoveredIndex] : 0}
          </span>{' '}
          {unitLabel} · {weeksAgo === 0 ? 'this week' : `${weeksAgo}w ago`}
        </TooltipContent>
      </Tooltip>
    </span>
  );
};
