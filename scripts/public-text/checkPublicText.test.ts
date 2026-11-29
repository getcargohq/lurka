import { describe, expect, it } from 'vitest';
import { checkText } from './checkPublicText';
import type { TextKind } from './checkPublicText.types';

function findRules(text: string, kind: TextKind = 'pull-request') {
  return checkText({ source: 'pull request #1', kind, text }).map((violation) => violation.rule);
}

describe('fixed rules', () => {
  it('flags attribution lines', () => {
    expect(findRules('<!-- claude-projects-attribution: {"github_login":"someone"} -->')).toEqual([
      'attribution'
    ]);
  });

  it('flags a personal email address in PR text and commits but not in files', () => {
    expect(findRules('Tested as someone.real@gmail.com')).toEqual(['personal-email']);
    expect(findRules('Tested as someone.real@gmail.com', 'commit')).toEqual(['personal-email']);
    expect(findRules("email: 'stray@gmail.com'", 'file')).toEqual([]);
  });

  it('flags setup and to-do sections in a PR description only', () => {
    expect(findRules('## Setup the maintainer does later')).toEqual(['setup-section']);
    expect(findRules('### Before adding credentials')).toEqual(['setup-section']);
    expect(findRules('## Setup', 'file')).toEqual([]);
    expect(findRules('## What changed\n## Tests')).toEqual([]);
  });

  it('reports the line of each problem', () => {
    const violations = checkText({
      source: 'commit abc1234',
      kind: 'commit',
      text: 'Fix sign-in\n\nRequested by a teammate'
    });

    expect(violations).toEqual([
      {
        source: 'commit abc1234',
        line: 3,
        rule: 'attribution',
        message:
          'Delete attribution lines ("Requested by", the claude-projects-attribution comment) from the PR description or commit.'
      }
    ]);
  });
});
