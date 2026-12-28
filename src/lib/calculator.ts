/**
 * Pure arithmetic expression evaluator for Quick Entry calculator.
 * Uses shunting-yard parsing (no eval / Function).
 */

export function hasMathOperator(raw: string): boolean {
  const cleaned = raw.trim();
  if (!cleaned) return false;
  // Ignore leading minus sign; detect binary operators anywhere after first char
  return /[\d\s][+\-*×÷/]/.test(cleaned);
}

function normalizeNumberToken(token: string): string {
  const hasComma = token.includes(',');
  const hasDot = token.includes('.');
  if (hasComma && hasDot) {
    // Whichever appears last is the decimal separator (e.g. 1.234,56 vs 1,234.56)
    if (token.lastIndexOf(',') > token.lastIndexOf('.')) {
      return token.replace(/\./g, '').replace(',', '.');
    }
    return token.replace(/,/g, '');
  }
  if (hasComma) {
    return token.replace(',', '.');
  }
  return token;
}

export function evaluateAmountExpression(raw: string): number | null {
  const normalized = raw
    .trim()
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/\s+/g, '');

  if (!normalized) return null;

  // Tokenize numbers and operators (+, -, *, /, parentheses)
  const tokens: string[] = [];
  let i = 0;
  while (i < normalized.length) {
    const ch = normalized[i];
    if (/[0-9.,]/.test(ch)) {
      let numStr = '';
      while (i < normalized.length && /[0-9.,]/.test(normalized[i])) {
        numStr += normalized[i];
        i += 1;
      }
      tokens.push(normalizeNumberToken(numStr));
      continue;
    }
    if ('+-*/()'.includes(ch)) {
      // Handle unary minus at start or right after operator / '('
      const prev = tokens[tokens.length - 1];
      if (ch === '-' && (!prev || '+-*/('.includes(prev))) {
        tokens.push('0');
      }
      tokens.push(ch);
      i += 1;
      continue;
    }
    // Reject unexpected characters
    return null;
  }

  if (tokens.length === 0) return null;

  const precedence: Record<string, number> = {
    '+': 1,
    '-': 1,
    '*': 2,
    '/': 2,
  };

  const output: (number | string)[] = [];
  const ops: string[] = [];

  for (const tok of tokens) {
    if (tok in precedence) {
      while (
        ops.length > 0 &&
        ops[ops.length - 1] in precedence &&
        precedence[ops[ops.length - 1]] >= precedence[tok]
      ) {
        output.push(ops.pop()!);
      }
      ops.push(tok);
    } else if (tok === '(') {
      ops.push(tok);
    } else if (tok === ')') {
      while (ops.length > 0 && ops[ops.length - 1] !== '(') {
        output.push(ops.pop()!);
      }
      if (ops.length === 0) return null;
      ops.pop();
    } else {
      const val = Number(tok);
      if (!Number.isFinite(val)) return null;
      output.push(val);
    }
  }

  while (ops.length > 0) {
    const op = ops.pop()!;
    if (op === '(' || op === ')') return null;
    output.push(op);
  }

  const stack: number[] = [];
  for (const item of output) {
    if (typeof item === 'number') {
      stack.push(item);
      continue;
    }
    if (stack.length < 2) return null;
    const b = stack.pop()!;
    const a = stack.pop()!;
    let res = 0;
    if (item === '+') res = a + b;
    else if (item === '-') res = a - b;
    else if (item === '*') res = a * b;
    else if (item === '/') {
      if (b === 0) return null;
      res = a / b;
    } else {
      return null;
    }
    if (!Number.isFinite(res)) return null;
    stack.push(res);
  }

  if (stack.length !== 1) return null;
  const finalVal = Math.round(stack[0] * 100) / 100;
  if (!Number.isFinite(finalVal) || finalVal <= 0) return null;
  return finalVal;
}
