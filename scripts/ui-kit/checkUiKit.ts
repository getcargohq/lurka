import ts from 'typescript';
import type { RuleName, Violation } from './checkUiKit.types';

const PALETTE_NAMES =
  'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose';
const PALETTE_PATTERN = new RegExp(`^((${PALETTE_NAMES})-\\d{2,3}|white|black)$`);
const COLOR_UTILITY_PATTERN =
  /^(bg|text|border-[xytrblse]|border|divide|ring-offset|ring|outline|fill|stroke|from|via|to|decoration|accent|caret|placeholder|shadow)-(.+)$/;
const ARBITRARY_UTILITY_PATTERN = /^-?[a-z][\w-]*-[[(]/;
const ARBITRARY_VARIANT_PATTERN = /^\[[^\]]*\]:/;
const RAW_COLOR_PATTERN =
  /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$|\b(rgba?|hsla?|oklch|oklab|lab|lch|color-mix)\(|var\(--/i;
const BANNED_STYLE_KEY_PATTERN =
  /^(color|background\w*|font\w*|lineHeight|letterSpacing|textTransform|padding\w*|margin\w*|gap|rowGap|columnGap|border\w*|boxShadow|opacity)$/;
const KEYWORD_SIZES = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', 'none', 'inner'];
const WIDTH_PATTERN = /^\d+(px)?$/;

const NON_COLOR_SUFFIXES: Record<string, (suffix: string) => boolean> = {
  bg: (suffix) =>
    /^(none|fixed|local|scroll|cover|contain|auto|center|top|bottom|left|right|repeat.*|no-repeat|clip-.*|origin-.*|blend-.*|linear-.*|radial.*|conic.*|gradient-to-.*|(left|right)-(top|bottom))$/.test(
      suffix
    ),
  text: (suffix) =>
    /^(xs|sm|base|lg|[2-9]?xl|left|center|right|justify|start|end|wrap|nowrap|balance|pretty|ellipsis|clip|shadow-.*)$/.test(
      suffix
    ),
  border: (suffix) =>
    WIDTH_PATTERN.test(suffix) ||
    /^([xytrblse]|solid|dashed|dotted|double|hidden|none|collapse|separate|spacing-.*)$/.test(
      suffix
    ),
  divide: (suffix) =>
    WIDTH_PATTERN.test(suffix) ||
    /^([xy](-\d+|-reverse)?|solid|dashed|dotted|double|none)$/.test(suffix),
  ring: (suffix) => WIDTH_PATTERN.test(suffix) || suffix === 'inset',
  'ring-offset': (suffix) => WIDTH_PATTERN.test(suffix),
  outline: (suffix) =>
    WIDTH_PATTERN.test(suffix) ||
    /^(none|hidden|solid|dashed|dotted|double|offset-.*)$/.test(suffix),
  fill: (suffix) => suffix === 'none',
  stroke: (suffix) => suffix === 'none' || WIDTH_PATTERN.test(suffix),
  decoration: (suffix) =>
    WIDTH_PATTERN.test(suffix) ||
    /^(solid|double|dotted|dashed|wavy|from-font|auto|clone|slice)$/.test(suffix),
  shadow: (suffix) => KEYWORD_SIZES.includes(suffix),
  from: (suffix) => /^\d+%$/.test(suffix),
  via: (suffix) => /^\d+%$/.test(suffix),
  to: (suffix) => /^\d+%$/.test(suffix),
  accent: (suffix) => suffix === 'auto',
  caret: () => false,
  placeholder: () => false
};

const RAW_ELEMENT_NAMES = new Set([
  'button',
  'input',
  'select',
  'textarea',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'dialog',
  'progress',
  'hr'
]);

/**
 * The color names a class may use: the kit's, plus the app's own product tokens, which
 * `checkStylesheet` limits to the buyer and avatar namespaces.
 */
export function readKitColorNames(kitStylesheet: string, appStylesheet = ''): Set<string> {
  const names = [kitStylesheet, appStylesheet].flatMap((stylesheet) => {
    const themeBlock = stylesheet.match(/@theme inline \{([\s\S]*?)\n\}/)?.[1] ?? '';
    // A shadow the app declares, such as the window's, is a token like a color.
    return [...themeBlock.matchAll(/--(?:color|shadow)-([a-z0-9-]+):/g)].map(
      (match) => match[1] ?? ''
    );
  });
  return new Set([...names, 'transparent', 'current', 'inherit']);
}

function splitVariants(token: string): string {
  let depth = 0;
  let start = 0;
  for (let index = 0; index < token.length; index += 1) {
    const character = token[index];
    if (character === '[' || character === '(') depth += 1;
    if (character === ']' || character === ')') depth -= 1;
    if (character === ':' && depth === 0) start = index + 1;
  }
  return token.slice(start).replace(/^!/, '').replace(/!$/, '');
}

function checkClassToken(
  token: string,
  kitColorNames: Set<string>
): Omit<Violation, 'fileName' | 'line'> | null {
  if (ARBITRARY_VARIANT_PATTERN.test(token)) {
    return { rule: 'arbitrary-value', message: `"${token}" styles through an arbitrary variant` };
  }
  const utility = splitVariants(token);
  if (ARBITRARY_UTILITY_PATTERN.test(utility)) {
    return { rule: 'arbitrary-value', message: `"${token}" uses an arbitrary value` };
  }
  const match = utility.match(COLOR_UTILITY_PATTERN);
  if (!match) return null;
  const prefix = (match[1] ?? '').startsWith('border-') ? 'border' : (match[1] ?? '');
  const suffix = (match[2] ?? '').replace(/\/\d+$/, '');
  if (PALETTE_PATTERN.test(suffix)) {
    return { rule: 'palette-color', message: `"${token}" uses a Tailwind palette color` };
  }
  if (kitColorNames.has(suffix) || NON_COLOR_SUFFIXES[prefix]?.(suffix)) return null;
  return { rule: 'unknown-color', message: `"${token}" is not a kit color token` };
}

function readLine(sourceFile: ts.SourceFile, node: ts.Node): number {
  return sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;
}

function isModuleSpecifier(node: ts.Node): boolean {
  return ts.isImportDeclaration(node.parent) || ts.isExportDeclaration(node.parent);
}

function hasAsChildParent(node: ts.JsxOpeningLikeElement): boolean {
  const element = ts.isJsxSelfClosingElement(node) ? node : node.parent;
  const parent = element.parent;
  if (!ts.isJsxElement(parent)) return false;
  return parent.openingElement.attributes.properties.some(
    (property) => ts.isJsxAttribute(property) && property.name.getText() === 'asChild'
  );
}

export function checkSource(
  fileName: string,
  sourceText: string,
  kitColorNames: Set<string>
): Violation[] {
  const sourceFile = ts.createSourceFile(fileName, sourceText, ts.ScriptTarget.Latest, true);
  const violations: Violation[] = [];
  const report = (node: ts.Node, rule: RuleName, message: string) =>
    violations.push({ fileName, line: readLine(sourceFile, node), rule, message });

  const checkText = (node: ts.Node, text: string) => {
    for (const token of text.split(/\s+/).filter(Boolean)) {
      if (RAW_COLOR_PATTERN.test(token))
        report(node, 'raw-color', `"${token}" is a raw color value`);
      const violation = checkClassToken(token, kitColorNames);
      if (violation) report(node, violation.rule, violation.message);
    }
  };

  const visit = (node: ts.Node) => {
    if (
      (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) &&
      !isModuleSpecifier(node)
    ) {
      checkText(node, node.text);
    }
    if (ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
      checkText(node, node.text);
    }
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tagName = node.tagName.getText(sourceFile);
      if (RAW_ELEMENT_NAMES.has(tagName) && !hasAsChildParent(node)) {
        report(node, 'raw-element', `<${tagName}> has a kit primitive; use it instead`);
      }
    }
    if (
      ts.isJsxAttribute(node) &&
      node.name.getText(sourceFile) === 'style' &&
      node.initializer &&
      ts.isJsxExpression(node.initializer) &&
      node.initializer.expression &&
      ts.isObjectLiteralExpression(node.initializer.expression)
    ) {
      for (const property of node.initializer.expression.properties) {
        const name = property.name?.getText(sourceFile) ?? '';
        if (BANNED_STYLE_KEY_PATTERN.test(name)) {
          report(property, 'inline-style', `style.${name} bypasses the kit's tokens`);
        }
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(sourceFile);
  if (/(^|\/)src\/components\/ui\//.test(fileName)) {
    violations.push({
      fileName,
      line: 1,
      rule: 'local-primitives',
      message: 'local primitives belong in @cargo-ai/ui, not src/components/ui'
    });
  }
  return violations;
}

const ALLOWED_STYLESHEET_LINE_PATTERNS = [
  /^$/,
  /^@import\s+"[^"]+";$/,
  /^@layer base \{$/,
  /^(:root|\.light|\.dark)(,| \{)$/,
  /^--(sidebar-)?primary(-foreground)?: var\(--brand(-foreground)?\);$/,
  // An app may recolor the kit's brand, as Olna turns it black and white.
  /^--brand(-foreground|-text)?: #[0-9a-f]{6};$/,
  // Product tokens with one meaning each: pink is buyers, avatars carry white initials.
  /^@theme inline \{$/,
  /^--(buyer|avatar)[a-z0-9-]*: #([0-9a-f]{6}|[0-9a-f]{8});$/,
  /^--color-(buyer|avatar)[a-z0-9-]*: var\(--(buyer|avatar)[a-z0-9-]*\);$/,
  // The window look (TypeSafe's): a hard offset shadow in the window's shadow color or buyer
  // pink, never a blur, and its chrome colors, which dark mode sets apart from the ink.
  /^--shadow-window(-[a-z]+)?: \d+px \d+px 0 var\(--(window-shadow|buyer|buyer-text)\);$/,
  /^--window-[a-z-]+: #[0-9a-f]{6};$/,
  /^--color-window-[a-z-]+: var\(--window-[a-z-]+\);$/,
  /^\/\*.*\*\/$/,
  /^\}$/
];

export function checkStylesheet(fileName: string, stylesheetText: string): Violation[] {
  return stylesheetText.split('\n').flatMap((lineText, index) => {
    const trimmed = lineText.trim();
    if (ALLOWED_STYLESHEET_LINE_PATTERNS.some((pattern) => pattern.test(trimmed))) return [];
    return [
      {
        fileName,
        line: index + 1,
        rule: 'app-stylesheet' as const,
        message:
          'app stylesheets only import Tailwind, the kit and fonts, set the brand color, and point primary at it'
      }
    ];
  });
}
