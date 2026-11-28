import { cn } from '@cargo-ai/ui/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@cargo-ai/ui/primitives/avatar';
import { getToneIndex } from '@/lib/format';

/** Dark pinks and greys, every one above 4.5:1 under a white letter. */
const tones = [
  'bg-avatar-2',
  'bg-avatar-1',
  'bg-avatar-4',
  'bg-avatar-3',
  'bg-avatar-8',
  'bg-avatar-7'
];

/** The favicon service Cargo's web app shows MCP servers with. */
export function buildFaviconURL(domain: string): string {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;
}

type CompanyMarkProps = {
  name: string;
  domain: string;
  /** Picks the tone of the letter, so a company keeps its colour. */
  seed: string;
  className?: string;
};

/** A company's favicon on a white tile when its domain is known, else its first letter. */
export const CompanyMark = ({ name, domain, seed, className }: CompanyMarkProps) => (
  <Avatar
    aria-hidden="true"
    className={cn(
      'size-8 rounded-lg',
      domain !== '' ? 'border bg-card p-1.5' : undefined,
      className
    )}
  >
    {domain !== '' ? (
      <AvatarImage src={buildFaviconURL(domain)} alt="" className="rounded-sm" />
    ) : null}
    <AvatarFallback
      className={cn(
        'rounded-lg text-sm font-bold text-primary-foreground',
        tones[getToneIndex(seed, tones.length)]
      )}
    >
      {name.replace(/^@/, '').charAt(0).toUpperCase()}
    </AvatarFallback>
  </Avatar>
);
