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
    expect(checkCodeStyle('src/example.ts', 'const A = 1;\nconst b = c ?? d;')).toEqual([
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

    expect(checkCodeStyle('src/types/a.ts', sourceText).map((violation) => violation.rule)).toEqual(
      ['letDeclaration', 'typeofGuard', 'derivedType', 'readName']
    );
  });

  it('rejects xxxOf names and conditional spreads', () => {
    const sourceText = [
      'const stateOf = (index: number) => index;',
      'const ROW = { ...(isShown === true ? { label } : {}) };',
      'const LINES = [...(notes.length > 0 ? notes : [])];'
    ].join('\n');

    expect(findRules(sourceText)).toEqual(['ofName', 'conditionalSpread', 'conditionalSpread']);
  });

  it('rejects reading a field off dependencies instead of destructuring it', () => {
    const sourceText = [
      'const { store } = dependencies;',
      'const page = await dependencies.client.getMentions(request);'
    ].join('\n');

    expect(findRules(sourceText)).toEqual(['dependencyAccess']);
  });

  it('names module-level values in SCREAMING_SNAKE_CASE, but not functions, schemas or calls', () => {
    const sourceText = [
      'const pageSize = 20;',
      'const PAGE_SIZE = 20;',
      "const labels = ['a'];",
      'const zodRow = z.string();',
      'const getRow = () => 1;',
      "const models = defineModel('m', {});",
      'function run() { const pageSize = 20; return pageSize; }'
    ].join('\n');

    expect(findRules(sourceText)).toEqual(['constantName', 'constantName']);
  });

  it('leaves the exports Next.js reads by name in a route file', () => {
    expect(checkCodeStyle('src/app/page.tsx', 'export const dynamic = "force-dynamic";')).toEqual(
      []
    );
  });

  it('rejects a result type named Outcome', () => {
    const sourceText = [
      "type SearchOutcome = { outcome: 'found' };",
      "type SearchResult = { outcome: 'found' };"
    ].join('\n');

    expect(
      checkCodeStyle('src/types/search.ts', sourceText).map((violation) => violation.rule)
    ).toEqual(['outcomeName']);
  });

  it('keeps types in the types layer and schemas in validators.ts', () => {
    const typeText = 'type Row = { id: string };';
    const schemaText = "import { z } from 'zod';\nconst zodRow = z.object({ id: z.string() });";

    expect(checkCodeStyle('src/lib/rows.ts', typeText).map((violation) => violation.rule)).toEqual([
      'typeOutsideTypes'
    ]);
    expect(checkCodeStyle('src/types/rows.ts', typeText)).toEqual([]);
    expect(checkCodeStyle('src/lib/rows.types.ts', typeText)).toEqual([]);
    expect(checkCodeStyle('src/product/Row/Row.tsx', 'type RowProps = { id: string };')).toEqual(
      []
    );
    expect(checkCodeStyle('src/product/Row/Row.tsx', typeText)).toHaveLength(1);
    expect(
      checkCodeStyle('src/lib/rows.ts', schemaText).map((violation) => violation.rule)
    ).toEqual(['schemaOutsideValidators']);
    expect(checkCodeStyle('src/lib/validators.ts', schemaText)).toEqual([]);
  });
});
