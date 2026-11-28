import { describe, expect, it } from 'vitest';
import { checkCodeStyle } from './checkCodeStyle';

function findRules(sourceText: string): string[] {
  return checkCodeStyle('src/example.ts', sourceText).map((violation) => violation.rule);
}

describe('checkCodeStyle', () => {
  it('flags optional chaining and nullish coalescing', () => {
    expect(findRules('const city = company?.city ?? fallback;')).toEqual([
      'nullishCoalescing',
      'optionalChaining'
    ]);
  });

  it('flags negation and non-null assertions', () => {
    expect(findRules('const isHidden = !isShown; const name = person!.name;')).toEqual([
      'negation',
      'nonNullAssertion'
    ]);
  });

  it('flags conditions that rely on truthiness', () => {
    expect(findRules('if (value) run();')).toEqual(['implicitCondition']);
    expect(findRules('const label = isSaved ? "Saved" : "Save";')).toEqual(['implicitCondition']);
    expect(findRules('const fallback = name || "Unknown";')).toEqual(['implicitCondition']);
  });

  it('checks every operand of a combined condition', () => {
    expect(findRules('if (value !== undefined && isReady) run();')).toEqual(['implicitCondition']);
  });

  it('accepts explicit comparisons', () => {
    expect(
      findRules(
        [
          'if (value !== undefined && items.length > 0) run();',
          'const label = isSaved === true ? "Saved" : "Save";',
          'const element = isOpen === true && render();',
          'if (error instanceof Error) report(error);'
        ].join('\n')
      )
    ).toEqual([]);
  });

  it('reports the line of each violation', () => {
    expect(checkCodeStyle('src/example.ts', 'const a = 1;\nconst b = c ?? d;')).toEqual([
      expect.objectContaining({ fileName: 'src/example.ts', line: 2, rule: 'nullishCoalescing' })
    ]);
  });
});
