import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkText } from './checkPublicText';
import type { TextToCheck } from './checkPublicText.types';

const repositoryRoot = join(import.meta.dirname, '..', '..');
const CHECKED_FILE_PATTERN = /\.(md|mdx|ts|tsx|mts|json|ya?ml|example)$/;
const SKIPPED_FILE_PATTERNS = [/^package-lock\.json$/, /^scripts\/public-text\//];
const COMMIT_SEPARATOR = '\u001e';

function runGit(argumentsList: string[]): string {
  return execFileSync('git', argumentsList, { cwd: repositoryRoot, encoding: 'utf8' });
}

function listTrackedFiles(): TextToCheck[] {
  return (
    runGit(['ls-files'])
      .split('\n')
      .filter((path) => CHECKED_FILE_PATTERN.test(path))
      .filter((path) => !SKIPPED_FILE_PATTERNS.some((pattern) => pattern.test(path)))
      // A file deleted in the working tree is still tracked until the deletion is committed.
      .filter((path) => existsSync(join(repositoryRoot, path)))
      .map((path) => ({
        source: path,
        kind: 'file' as const,
        text: readFileSync(join(repositoryRoot, path), 'utf8')
      }))
  );
}

function listCommits(baseSHA: string | undefined, headSHA: string | undefined): TextToCheck[] {
  if (!baseSHA || !headSHA) return [];
  return runGit([
    'log',
    '--no-merges',
    `--format=%h%n%B${COMMIT_SEPARATOR}`,
    `${baseSHA}..${headSHA}`
  ])
    .split(COMMIT_SEPARATOR)
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0)
    .map((entry) => {
      const [shortSHA = '', ...messageLines] = entry.split('\n');
      return {
        source: `commit ${shortSHA}`,
        kind: 'commit' as const,
        text: messageLines.join('\n')
      };
    });
}

function readPullRequest(eventPath: string | undefined): TextToCheck[] {
  if (!eventPath) return [];
  const event = JSON.parse(readFileSync(eventPath, 'utf8'));
  const pullRequest = event.pull_request;
  if (!pullRequest) return [];
  const text = `${pullRequest.title ?? ''}\n${pullRequest.body ?? ''}`;
  return [{ source: `pull request #${pullRequest.number}`, kind: 'pull-request', text }];
}

const SCOPE = process.env.PUBLIC_TEXT_SCOPE ?? 'files';
const items =
  SCOPE === 'pull-request'
    ? [
        ...readPullRequest(process.env.GITHUB_EVENT_PATH),
        ...listCommits(process.env.PUBLIC_TEXT_BASE_SHA, process.env.PUBLIC_TEXT_HEAD_SHA)
      ]
    : listTrackedFiles();
const violations = items.flatMap((item) => checkText(item));

for (const violation of violations) {
  process.stderr.write(
    `${violation.source}:${violation.line} ${violation.rule} ${violation.message}\n`
  );
}
if (violations.length > 0) {
  process.stderr.write(
    `\n${violations.length} public-text problems. The rules are in scripts/public-text/checkPublicText.ts.\n`
  );
  process.exit(1);
}
process.stdout.write(`Public text is clean (${items.length} checked).\n`);
