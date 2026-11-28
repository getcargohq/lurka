import { cn } from '@cargo-ai/ui/lib/utils';

type IntegrationLogoProps = {
  svg: string;
  className?: string;
};

/** An integration's logo. Cargo serves it as SVG markup, drawn as an image so nothing in it can run. */
export const IntegrationLogo = ({ svg, className }: IntegrationLogoProps) => (
  // biome-ignore lint/performance/noImgElement: a data URI, which next/image does not optimise
  <img
    src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
    alt=""
    className={cn('size-5 shrink-0 rounded-sm', className)}
  />
);
