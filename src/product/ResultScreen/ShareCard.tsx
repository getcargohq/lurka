import { Button } from '@cargo-ai/ui/primitives/button';
import { CopyButton } from '@/product/CopyButton';

type ShareCardProps = {
  shareURL: string;
  shareText: string;
};

/** The page's own link and a post on X that carries its card. */
export const ShareCard = ({ shareURL, shareText }: ShareCardProps) => {
  const intent = `https://x.com/intent/post?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareURL)}`;
  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-card p-5 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <h2 className="text-sm font-semibold">Share this result</h2>
        <p className="truncate text-sm text-muted-foreground">{shareURL}</p>
      </div>
      <div className="flex gap-2">
        <CopyButton text={shareURL} label="Copy link" />
        <Button asChild size="sm">
          <a href={intent} target="_blank" rel="noreferrer">
            Post on X
          </a>
        </Button>
      </div>
    </section>
  );
};
