import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkSource, checkStylesheet, readKitColorNames } from './checkUiKit';

const kitColorNames = readKitColorNames(
  readFileSync(
    join(import.meta.dirname, '../../node_modules/@cargo-ai/ui/build/styles.css'),
    'utf8'
  )
);

function findRules(sourceText: string, fileName = 'src/components/Example.tsx') {
  return checkSource(fileName, sourceText, kitColorNames).map((violation) => violation.rule);
}

describe('class names', () => {
  it('accepts kit tokens, the Tailwind scale and kit primitives', () => {
    const sourceText = `
      import { Button } from '@cargo-ai/ui/primitives/button';
      export const Example = () => (
        <div className="flex gap-4 p-6 text-sm text-muted-foreground bg-brand-subtle border-b hover:bg-accent/50 md:px-6 ring-2 stroke-faint fill-brand rounded-xl shadow-sm">
          <Button variant="brand">Add</Button>
        </div>
      );`;

    expect(findRules(sourceText)).toEqual([]);
  });

  it('rejects arbitrary values and arbitrary variants', () => {
    const sourceText = `export const classes = ['text-[13px]', 'max-w-[820px]', 'bg-(--brand)', '[&_td]:px-4', 'md:grid-cols-[1fr_320px]'];`;

    expect(findRules(sourceText)).toEqual([
      'arbitrary-value',
      'arbitrary-value',
      'arbitrary-value',
      'arbitrary-value',
      'arbitrary-value'
    ]);
  });

  it('rejects Tailwind palette colors and colors the kit does not define', () => {
    const sourceText = `export const classes = 'bg-emerald-500 text-white hover:bg-surface text-primary-text border-t-gray-200/50';`;

    expect(findRules(sourceText)).toEqual([
      'palette-color',
      'palette-color',
      'unknown-color',
      'unknown-color',
      'palette-color'
    ]);
  });

  it('reads the color tokens from the installed kit', () => {
    expect(kitColorNames.has('brand-text')).toBe(true);
    expect(kitColorNames.has('surface')).toBe(false);
  });
});

describe('raw values', () => {
  it('rejects hex, color functions and CSS variables in code', () => {
    const sourceText = `
      export const Example = () => (
        <svg><circle fill="#10b981" /><path stroke="var(--color-faint)" /><rect fill="oklch(0.6 0.1 158)" /></svg>
      );`;

    expect(findRules(sourceText)).toEqual(['raw-color', 'raw-color', 'raw-color']);
  });

  it('ignores copy that only looks like a color', () => {
    expect(findRules(`export const channel = 'Posted in #sales at 8:00';`)).toEqual([]);
  });

  it('rejects inline styles for type, color and spacing but keeps positioning', () => {
    const sourceText = `
      export const Example = () => (
        <span style={{ left: 4, top: 2, fontSize: 13, padding: 8, color: 'red' }} />
      );`;

    expect(findRules(sourceText)).toEqual(['inline-style', 'inline-style', 'inline-style']);
  });
});

describe('elements', () => {
  it('rejects hand-built controls that the kit already has', () => {
    const sourceText = `
      export const Example = () => (
        <div>
          <button type="button">Save</button>
          <input />
          <table><tbody><tr><td>1</td></tr></tbody></table>
        </div>
      );`;

    expect(findRules(sourceText)).toEqual([
      'raw-element',
      'raw-element',
      'raw-element',
      'raw-element',
      'raw-element',
      'raw-element'
    ]);
  });

  it('allows a raw element passed into a kit primitive through asChild', () => {
    const sourceText = `
      export const Example = () => (
        <Item asChild size="sm">
          <button type="button">Open</button>
        </Item>
      );`;

    expect(findRules(sourceText)).toEqual([]);
  });

  it('rejects local primitives in src/components/ui', () => {
    expect(findRules('export const Card = 1;', 'src/components/ui/Card.tsx')).toEqual([
      'local-primitives'
    ]);
  });
});

describe('stylesheets', () => {
  it('rejects anything in app stylesheets beyond imports and the brand override', () => {
    const stylesheetText = [
      '@import "@fontsource/inter/400.css";',
      '@import "tailwindcss";',
      '@import "@cargo-ai/ui/styles.css";',
      '',
      '@theme {',
      '  --color-surface: #f7f7f7;',
      '}'
    ].join('\n');

    expect(checkStylesheet('src/app/globals.css', stylesheetText).map(({ line }) => line)).toEqual([
      5, 6
    ]);
  });

  it('allows pointing primary at the brand color and nothing else', () => {
    const stylesheetText = [
      '@import "@cargo-ai/ui/styles.css";',
      '@layer base {',
      '  :root,',
      '  .light,',
      '  .dark {',
      '    --primary: var(--brand);',
      '    --primary-foreground: var(--brand-foreground);',
      '    --sidebar-primary: var(--brand);',
      '    --primary: #111113;',
      '    --background: var(--brand);',
      '  }',
      '}'
    ].join('\n');

    expect(checkStylesheet('src/app/globals.css', stylesheetText).map(({ line }) => line)).toEqual([
      9, 10
    ]);
  });

  it('allows recolouring the brand with a hex value, as Olna does', () => {
    const stylesheetText = [
      '@layer base {',
      '  :root {',
      '    --brand: #111113;',
      '    --brand-foreground: #fafafa;',
      '    --brand-text: #111113;',
      '    --brand-subtle: var(--muted);',
      '  }',
      '}'
    ].join('\n');

    expect(checkStylesheet('src/app/globals.css', stylesheetText).map(({ line }) => line)).toEqual([
      6
    ]);
  });

  it('allows the buyer and avatar tokens, and nothing else of the app', () => {
    const stylesheetText = [
      '@theme inline {',
      '  --color-buyer: var(--buyer);',
      '  --color-avatar-1: var(--avatar-1);',
      '  --shadow-buyer-glow: 0 0 10px var(--buyer-glow);',
      '  --color-surface: var(--surface);',
      '}',
      '@layer base {',
      '  :root {',
      '    /* pink means buyers */',
      '    --buyer: #ff5ca8;',
      '    --buyer-glow: #ff5ca880;',
      '    --surface: #ffffff;',
      '  }',
      '}'
    ].join('\n');

    expect(checkStylesheet('src/app/globals.css', stylesheetText).map(({ line }) => line)).toEqual([
      5, 12
    ]);
  });

  it('allows hard window shadows in the window shadow colour or buyer pink, and no blurred or other-colored one', () => {
    const stylesheetText = [
      '@theme inline {',
      '  --shadow-window: 3px 3px 0 var(--window-shadow);',
      '  --shadow-window-buyer: 4px 4px 0 var(--buyer);',
      '  --shadow-window-focus: 4px 4px 0 var(--buyer-text);',
      '  --shadow-window-soft: 3px 3px 8px var(--foreground);',
      '  --shadow-window-blue: 3px 3px 0 var(--chart-1);',
      '}'
    ].join('\n');

    expect(checkStylesheet('src/app/globals.css', stylesheetText).map(({ line }) => line)).toEqual([
      5, 6
    ]);
  });

  it('allows the window chrome tokens and nothing named otherwise', () => {
    const stylesheetText = [
      ':root {',
      '  --window-edge: #111113;',
      '  --color-window-edge: var(--window-edge);',
      '  --frame-edge: #111113;',
      '}'
    ].join('\n');
    expect(checkStylesheet('src/app/globals.css', stylesheetText).map(({ line }) => line)).toEqual([
      4
    ]);
  });

  it('lets classes use the color tokens the app declares', () => {
    const names = readKitColorNames('', '@theme inline {\n  --color-buyer: var(--buyer);\n}');
    expect(names.has('buyer')).toBe(true);
    expect(names.has('surface')).toBe(false);
  });
});
