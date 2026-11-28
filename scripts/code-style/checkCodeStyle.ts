import ts from 'typescript';

type CodeStyleViolation = {
  fileName: string;
  line: number;
  rule: string;
  message: string;
};

const explicitOperators = [
  ts.SyntaxKind.EqualsEqualsEqualsToken,
  ts.SyntaxKind.ExclamationEqualsEqualsToken,
  ts.SyntaxKind.LessThanToken,
  ts.SyntaxKind.LessThanEqualsToken,
  ts.SyntaxKind.GreaterThanToken,
  ts.SyntaxKind.GreaterThanEqualsToken,
  ts.SyntaxKind.InstanceOfKeyword,
  ts.SyntaxKind.InKeyword
];

const rules = {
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
  readName: 'Name a function that returns a value getXxx or parseXxx, never readXxx.'
};

export function checkCodeStyle(fileName: string, sourceText: string): CodeStyleViolation[] {
  const sourceFile = ts.createSourceFile(
    fileName,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    fileName.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  );
  const violations: CodeStyleViolation[] = [];

  const report = (node: ts.Node, rule: keyof typeof rules) => {
    const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
    violations.push({ fileName, line: line + 1, rule, message: rules[rule] });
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
    return explicitOperators.includes(expression.operatorToken.kind);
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
