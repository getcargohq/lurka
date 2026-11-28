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

  it('rejects let, typeof guards, Pick and Omit, and read names', () => {
    const sourceText = [
      'let count = 0;',
      "const isText = typeof value === 'string';",
      'type Small = Pick<Big, "a">;',
      'function readUser() { return 1; }',
      'type Parsed = z.infer<typeof schema>;'
    ].join('\n');

    expect(checkCodeStyle('a.ts', sourceText).map((violation) => violation.rule)).toEqual([
      'letDeclaration',
      'typeofGuard',
      'derivedType',
      'readName'
    ]);
  });
});
