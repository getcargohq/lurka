import type { LineRule, TextKind, TextToCheck, TextViolation } from './checkPublicText.types';

const EVERY_KIND: TextKind[] = ['pull-request', 'commit', 'file'];

const FIXED_RULES: LineRule[] = [
  {
    rule: 'attribution',
    message:
      'Delete attribution lines ("Requested by", the claude-projects-attribution comment) from the PR description or commit.',
    kinds: EVERY_KIND,
    pattern: /claude-projects-attribution|(?<![a-z])requested by\b/i
  },
  {
    rule: 'personal-email',
    message: 'Use an example.com address instead of a real personal one.',
    kinds: ['pull-request', 'commit'],
    pattern:
      /[\w.+-]+@(gmail|googlemail|yahoo|hotmail|outlook|icloud|proton|protonmail)\.(com|me)\b/i
  },
  {
    rule: 'setup-section',
    message: 'Describe the change and how the code behaves, not setup steps or to-dos.',
    kinds: ['pull-request'],
    pattern:
      /^#{1,6}\s.*\b(setup|set up|before (adding|deploying|merging)|credentials|to-?do|later)\b/i
  }
];

export function checkText(item: TextToCheck): TextViolation[] {
  const rules = FIXED_RULES.filter((rule) => rule.kinds.includes(item.kind));
  return item.text.split('\n').flatMap((lineText, index) =>
    rules
      .filter((rule) => rule.pattern.test(lineText))
      .map((rule) => ({
        source: item.source,
        line: index + 1,
        rule: rule.rule,
        message: rule.message
      }))
  );
}
