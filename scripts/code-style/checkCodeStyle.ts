import ts from 'typescript';
import type { CodeStyleViolation } from './checkCodeStyle.types';

const EXPLICIT_OPERATORS = [
  ts.SyntaxKind.EqualsEqualsEqualsToken,
  ts.SyntaxKind.ExclamationEqualsEqualsToken,
  ts.SyntaxKind.LessThanToken,
  ts.SyntaxKind.LessThanEqualsToken,
  ts.SyntaxKind.GreaterThanToken,
  ts.SyntaxKind.GreaterThanEqualsToken,
  ts.SyntaxKind.InstanceOfKeyword,
  ts.SyntaxKind.InKeyword
];

const RULES = {
  optionalChaining: 'Write the undefined check instead of ?.',
  nullishCoalescing: 'Write a ternary with an explicit check instead of ??.',
  nonNullAssertion: 'Narrow with an explicit check instead of a non-null assertion.',
  negation: 'Compare explicitly (=== false, === undefined, === null) instead of negating with !.',
  implicitCondition:
    'Compare explicitly (=== true, !== undefined, .length > 0) instead of relying on truthiness.',
  letDeclaration:
    'Use const: a value that changes is computed by a function or held in one object.',
  typeofGuard: 'Validate unknown data with a zod schema instead of a typeof guard.',
  derivedType: 'Name the type instead of carving it out of another with Pick or Omit.',
  readName: 'Name a function that returns a value getXxx or parseXxx, never readXxx.',
  ofName: 'Name a function that returns a value getXxx, never xxxOf.',
  conditionalSpread:
    'Write the field with a ternary, or push with an if, instead of spreading a conditional.',
  typeOutsideTypes:
    'Declare types in src/types or a *.types.ts file; a component file declares only its Props.',
  schemaOutsideValidators: 'Declare zod schemas in src/lib/validators.ts.',
  constantName:
    'Name a module-level constant in SCREAMING_SNAKE_CASE (PAGE_SIZE, BOT_CONFIG); zod schemas stay zod<Thing>.',
  outcomeName:
    'Name the type of what an operation returns <Thing>Result, never <Thing>Outcome; its outcome field names the case.',
  dependencyAccess:
    'Destructure what a function uses from dependencies (const { store } = dependencies) instead of reading dependencies.store.'
};

const SCHEMA_BUILDERS = ['object', 'union', 'discriminatedUnion', 'enum', 'record'];

export function checkCodeStyle(fileName: string, sourceText: string): CodeStyleViolation[] {
  const sourceFile = ts.createSourceFile(
    fileName,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    fileName.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  );
  const violations: CodeStyleViolation[] = [];

  const report = (node: ts.Node, rule: keyof typeof RULES) => {
    const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
    violations.push({ fileName, line: line + 1, rule, message: RULES[rule] });
  };

  const checkCondition = (condition: ts.Expression) => {
    const expression = unwrapParentheses(condition);
    if (ts.isBinaryExpression(expression) && isLogicalOperator(expression.operatorToken.kind)) {
      checkCondition(expression.left);
      checkCondition(expression.right);
      return;
    }
    if (ts.isPrefixUnaryExpression(expression)) return;
    if (isExplicit(expression) === false) report(expression, 'implicitCondition');
  };

  const visit = (node: ts.Node) => {
    if (
      (ts.isPropertyAccessExpression(node) ||
        ts.isElementAccessExpression(node) ||
        ts.isCallExpression(node)) &&
      node.questionDotToken !== undefined
    ) {
      report(node, 'optionalChaining');
    }
    if (
      ts.isBinaryExpression(node) &&
      (node.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken ||
        node.operatorToken.kind === ts.SyntaxKind.QuestionQuestionEqualsToken)
    ) {
      report(node, 'nullishCoalescing');
    }
    if (ts.isNonNullExpression(node)) report(node, 'nonNullAssertion');
    if (ts.isVariableDeclarationList(node) && (node.flags & ts.NodeFlags.Let) !== 0) {
      report(node, 'letDeclaration');
    }
    if (ts.isTypeOfExpression(node)) report(node, 'typeofGuard');
    if (
      ts.isTypeReferenceNode(node) &&
      ts.isIdentifier(node.typeName) &&
      (node.typeName.text === 'Pick' || node.typeName.text === 'Omit')
    ) {
      report(node, 'derivedType');
    }
    if (
      (ts.isFunctionDeclaration(node) || ts.isVariableDeclaration(node)) &&
      node.name !== undefined &&
      ts.isIdentifier(node.name) &&
      /^read[A-Z]/.test(node.name.text)
    ) {
      report(node, 'readName');
    }
    if (
      (ts.isFunctionDeclaration(node) || ts.isVariableDeclaration(node)) &&
      node.name !== undefined &&
      ts.isIdentifier(node.name) &&
      /^[a-z]\w*Of$/.test(node.name.text)
    ) {
      report(node, 'ofName');
    }
    if (
      (ts.isSpreadElement(node) || ts.isSpreadAssignment(node)) &&
      ts.isConditionalExpression(unwrapParentheses(node.expression))
    ) {
      report(node, 'conditionalSpread');
    }
    if (
      (ts.isTypeAliasDeclaration(node) ||
        ts.isInterfaceDeclaration(node) ||
        ts.isEnumDeclaration(node)) &&
      isTypesFile(fileName) === false &&
      (fileName.endsWith('.tsx') === false || node.name.text.endsWith('Props') === false)
    ) {
      report(node, 'typeOutsideTypes');
    }
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      ts.isIdentifier(node.expression.expression) &&
      node.expression.expression.text === 'z' &&
      SCHEMA_BUILDERS.includes(node.expression.name.text) === true &&
      isSchemaFile(fileName) === false
    ) {
      report(node, 'schemaOutsideValidators');
    }
    if (
      ts.isVariableStatement(node) &&
      node.parent === sourceFile &&
      (node.declarationList.flags & ts.NodeFlags.Const) !== 0
    ) {
      for (const declaration of node.declarationList.declarations) {
        if (isLowercaseConstant(declaration, fileName) === true)
          report(declaration, 'constantName');
      }
    }
    if (ts.isTypeAliasDeclaration(node) && /Outcome$/.test(node.name.text)) {
      report(node, 'outcomeName');
    }
    if (
      ts.isPropertyAccessExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'dependencies'
    ) {
      report(node, 'dependencyAccess');
    }
    if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.ExclamationToken) {
      report(node, 'negation');
    }
    if (ts.isIfStatement(node) || ts.isWhileStatement(node) || ts.isDoStatement(node)) {
      checkCondition(node.expression);
    }
    if (ts.isConditionalExpression(node)) checkCondition(node.condition);
    if (
      ts.isBinaryExpression(node) &&
      isLogicalOperator(node.operatorToken.kind) &&
      isInConditionPosition(node) === false
    ) {
      checkCondition(node.left);
    }
    ts.forEachChild(node, visit);
  };

  visit(sourceFile);
  return violations;
}

function unwrapParentheses(expression: ts.Expression): ts.Expression {
  return ts.isParenthesizedExpression(expression)
    ? unwrapParentheses(expression.expression)
    : expression;
}

function isLogicalOperator(kind: ts.SyntaxKind): boolean {
  return kind === ts.SyntaxKind.AmpersandAmpersandToken || kind === ts.SyntaxKind.BarBarToken;
}

function isExplicit(expression: ts.Expression): boolean {
  if (ts.isBinaryExpression(expression)) {
    return EXPLICIT_OPERATORS.includes(expression.operatorToken.kind);
  }
  return (
    expression.kind === ts.SyntaxKind.TrueKeyword || expression.kind === ts.SyntaxKind.FalseKeyword
  );
}

function isInConditionPosition(node: ts.Node): boolean {
  let child: ts.Node = node;
  let parent = node.parent;
  while (ts.isParenthesizedExpression(parent)) {
    child = parent;
    parent = parent.parent;
  }
  if (ts.isBinaryExpression(parent) && isLogicalOperator(parent.operatorToken.kind)) return true;
  if (ts.isIfStatement(parent) || ts.isWhileStatement(parent) || ts.isDoStatement(parent)) {
    return parent.expression === child;
  }
  if (ts.isConditionalExpression(parent)) return parent.condition === child;
  return false;
}

function isTypesFile(fileName: string): boolean {
  return fileName.startsWith('src/types/') === true || fileName.endsWith('.types.ts') === true;
}

/** Test doubles parse what their fakes are sent, so they keep their own schemas. */
function isSchemaFile(fileName: string): boolean {
  const baseName = fileName.slice(fileName.lastIndexOf('/') + 1);
  return fileName === 'src/lib/validators.ts' || baseName.startsWith('fake') === true;
}

/** Next.js reads these exports from a route file by their own names. */
const NEXT_EXPORT_NAMES = [
  'config',
  'size',
  'contentType',
  'alt',
  'dynamic',
  'metadata',
  'viewport',
  'maxDuration',
  'runtime',
  'revalidate'
];

/**
 * A module-level value written in place (a string, number, regex, array or object) under a
 * camelCase name. What a call builds is left to judgment: resources, caches, program state.
 */
function isLowercaseConstant(declaration: ts.VariableDeclaration, fileName: string): boolean {
  if (ts.isIdentifier(declaration.name) === false) return false;
  const name = declaration.name.text;
  if (/^[a-z]/.test(name) === false || name.startsWith('zod') === true) return false;
  if (/^src\/(app|proxy)/.test(fileName) === true && NEXT_EXPORT_NAMES.includes(name) === true) {
    return false;
  }
  const value =
    declaration.initializer !== undefined ? unwrapValue(declaration.initializer) : undefined;
  if (value === undefined) return false;
  return (
    ts.isStringLiteral(value) ||
    ts.isNoSubstitutionTemplateLiteral(value) ||
    ts.isTemplateExpression(value) ||
    ts.isNumericLiteral(value) ||
    ts.isRegularExpressionLiteral(value) ||
    ts.isArrayLiteralExpression(value) ||
    ts.isObjectLiteralExpression(value) ||
    (ts.isBinaryExpression(value) && ts.isNumericLiteral(unwrapValue(value.left)))
  );
}

function unwrapValue(expression: ts.Expression): ts.Expression {
  if (
    ts.isAsExpression(expression) ||
    ts.isSatisfiesExpression(expression) ||
    ts.isParenthesizedExpression(expression)
  ) {
    return unwrapValue(expression.expression);
  }
  return expression;
}
