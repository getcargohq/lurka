import { Button } from '@cargo-ai/ui/primitives/button';
import { LURKA_REPO_URL } from '@/lib/routes';
import { GitHubLogo } from '@/product/Brand';
import { getRepoStars } from '@/server/github/repoStars';

const STARS_FORMAT = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1
});

/** Lurka's source on GitHub, with its stars when GitHub answers, as open source sites do. */
export const GitHubLink = async () => {
  const stars = await getRepoStars();
  const label = stars !== null ? `Lurka on GitHub, ${stars} stars` : 'Lurka on GitHub';
  return (
    <Button asChild variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
      <a href={LURKA_REPO_URL} target="_blank" rel="noreferrer" aria-label={label} title={label}>
        <GitHubLogo />
        {stars !== null ? <span className="tabular-nums">{STARS_FORMAT.format(stars)}</span> : null}
      </a>
    </Button>
  );
};
