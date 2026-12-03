import 'server-only';
import { LURKA_REPO_API_URL } from '../../lib/routes';
import { zodGitHubRepo } from '../../lib/validators';

const STARS_REVALIDATE_SECONDS = 60 * 60;

/** Lurka's stars on GitHub, refreshed at most hourly, or null when GitHub does not answer. */
export async function getRepoStars(): Promise<number | null> {
  try {
    const response = await fetch(LURKA_REPO_API_URL, {
      headers: { Accept: 'application/vnd.github+json' },
      next: { revalidate: STARS_REVALIDATE_SECONDS }
    });
    if (response.ok === false) return null;
    const parsed = zodGitHubRepo.safeParse(await response.json());
    return parsed.success === true ? parsed.data.stargazers_count : null;
  } catch {
    return null;
  }
}
