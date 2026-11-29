/**
 * 受限中缀表达式 AST 解析器与量纲/数值双轨安全求值器。
 * 特性：
 * - 严格限制表达式长度、AST 深度与节点数，防止恶意输入。
 * - 仅开放白名单变量/常量与白名单数学函数。
 * - 支持 SI 量纲校验、角度语义检查、除零/负数开方/非法数值诊断。
 */
import type { DimensionVector, SemanticCategory } from '../../contracts/src/models.ts';
import { SEMANTIC_CATEGORY } from '../../contracts/src/models.ts';
import {
  ZERO_DIMENSION,
  canAddOrSubtract,
  dimensionEquals,
  divideDimensions,
  formatDimension,
  inferProductSemantic,
  isDimensionless,
  multiplyDimensions,
  powerDimension,
} from './units.ts';

export const EVALUATOR_LIMITS = {
  MAX_LENGTH: 256,
  MAX_DEPTH: 24,
  MAX_NODES: 128,
} as const;

const ALLOWED_FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sqrt',
  'abs',
  'ln',
  'log10',
  'exp',
]);

export interface BoundQuantityValue {
  value: number;
  dimension: DimensionVector;
  semanticCategory: SemanticCategory;
}

export type AstNode =
  | { kind: 'number'; value: number }
  | { kind: 'ident'; name: string }
  | { kind: 'unary'; op: '+' | '-'; arg: AstNode }
  | { kind: 'binary'; op: '+' | '-' | '*' | '/' | '^'; left: AstNode; right: AstNode }
  | { kind: 'call'; fn: string; arg: AstNode };

interface Token {
  type: 'number' | 'ident' | 'op' | 'lparen' | 'rparen' | 'eof';
  value: string;
  pos: number;
}

export type EvalOutcome =
  | {
      ok: true;
      value: number;
      dimension: DimensionVector;
      semanticCategory: SemanticCategory;
      nodeCount: number;
    }
  | {
      ok: false;
      code:
        | 'EXPRESSION_TOO_LONG'
        | 'AST_TOO_DEEP'
        | 'AST_TOO_MANY_NODES'
        | 'SYNTAX_ERROR'
        | 'UNREGISTERED_SYMBOL'
        | 'UNREGISTERED_FUNCTION'
        | 'DIMENSION_MISMATCH'
        | 'SEMANTIC_MISMATCH'
        | 'DIVISION_BY_ZERO'
        | 'OUT_OF_DOMAIN'
        | 'NON_FINITE_RESULT';
      message: string;
    };

class ParseFail extends Error {
  readonly code: Extract<
    EvalOutcome,
    { ok: false }
  >['code'];

  constructor(
    code: Extract<EvalOutcome, { ok: false }>['code'],
    message: string,
  ) {
    super(message);
    this.code = code;
  }
}

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i]!;
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      const slice = expr.slice(i);
      const match = slice.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
      if (!match) {
        throw new ParseFail('SYNTAX_ERROR', `位置 ${i} 处数字格式错误`);
      }
      tokens.push({ type: 'number', value: match[0], pos: i });
      i += match[0].length;
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      const slice = expr.slice(i);
      const match = slice.match(/^[a-zA-Z_][a-zA-Z0-9_]*/);
      const ident = match![0];
      tokens.push({ type: 'ident', value: ident, pos: i });
      i += ident.length;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch, pos: i });
      i += 1;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen', value: ch, pos: i });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen', value: ch, pos: i });
      i += 1;
      continue;
    }
    throw new ParseFail('SYNTAX_ERROR', `表达式包含不允许的字符“${ch}”（位置 ${i}）`);
  }
  tokens.push({ type: 'eof', value: '', pos: expr.length });
  return tokens;
}

/** 将受限中缀表达式解析为 AST，同时校验长度、深度与节点数上限 */
export function parseRestrictedAst(expr: string): { ast: AstNode; nodeCount: number } {
  const trimmed = expr.trim();
  if (!trimmed) {
    throw new ParseFail('SYNTAX_ERROR', '计算表达式不能为空');
  }
  if (trimmed.length > EVALUATOR_LIMITS.MAX_LENGTH) {
    throw new ParseFail(
      'EXPRESSION_TOO_LONG',
      `表达式长度 ${trimmed.length} 超过上限 ${EVALUATOR_LIMITS.MAX_LENGTH}`,
    );
  }

  const tokens = tokenize(trimmed);
  let cursor = 0;
  let nodeCount = 0;

  const peek = (): Token => tokens[cursor]!;
  const consume = (): Token => {
    const t = tokens[cursor]!;
    cursor += 1;
    return t;
  };

  const countNode = (depth: number): void => {
    if (depth > EVALUATOR_LIMITS.MAX_DEPTH) {
      throw new ParseFail(
        'AST_TOO_DEEP',
        `表达式嵌套深度超过上限 ${EVALUATOR_LIMITS.MAX_DEPTH}`,
      );
    }
    nodeCount += 1;
    if (nodeCount > EVALUATOR_LIMITS.MAX_NODES) {
      throw new ParseFail(
        'AST_TOO_MANY_NODES',
        `表达式 AST 节点数超过上限 ${EVALUATOR_LIMITS.MAX_NODES}`,
      );
    }
  };

  function parseAddSub(depth: number): AstNode {
    let left = parseMulDiv(depth + 1);
    while (peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value as '+' | '-';
      const right = parseMulDiv(depth + 1);
      countNode(depth);
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  function parseMulDiv(depth: number): AstNode {
    let left = parsePower(depth + 1);
    while (peek().type === 'op' && (peek().value === '*' || peek().value === '/')) {
      const op = consume().value as '*' | '/';
      const right = parsePower(depth + 1);
      countNode(depth);
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  function parsePower(depth: number): AstNode {
    const left = parseUnary(depth + 1);
    if (peek().type === 'op' && peek().value === '^') {
      consume();
      const right = parsePower(depth + 1);
      countNode(depth);
      return { kind: 'binary', op: '^', left, right };
    }
    return left;
  }

  function parseUnary(depth: number): AstNode {
    if (peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value as '+' | '-';
      const arg = parseUnary(depth + 1);
      countNode(depth);
      return { kind: 'unary', op, arg };
    }
    return parsePrimary(depth + 1);
  }

  function parsePrimary(depth: number): AstNode {
    const t = peek();
    if (t.type === 'number') {
      consume();
      const num = Number(t.value);
      if (!Number.isFinite(num)) {
        throw new ParseFail('SYNTAX_ERROR', `无效数字字面量：${t.value}`);
      }
      countNode(depth);
      return { kind: 'number', value: num };
    }
    if (t.type === 'ident') {
      consume();
      if (peek().type === 'lparen') {
        if (!ALLOWED_FUNCTIONS.has(t.value)) {
          throw new ParseFail(
            'UNREGISTERED_FUNCTION',
            `未登记或禁止的函数“${t.value}”`,
          );
        }
        consume(); // (
        const arg = parseAddSub(depth + 1);
        if (peek().type !== 'rparen') {
          throw new ParseFail('SYNTAX_ERROR', `函数 ${t.value}(...) 缺少右括号`);
        }
        consume();
        countNode(depth);
        return { kind: 'call', fn: t.value, arg };
      }
      countNode(depth);
      return { kind: 'ident', value: undefined as never, name: t.value } as AstNode;
    }
    if (t.type === 'lparen') {
      consume();
      const inner = parseAddSub(depth + 1);
      if (peek().type !== 'rparen') {
        throw new ParseFail('SYNTAX_ERROR', '括号未闭合，缺少“)”');
      }
      consume();
      return inner;
    }
    throw new ParseFail('SYNTAX_ERROR', `位置 ${t.pos} 处出现意外符号“${t.value || 'EOF'}”`);
  }

  const ast = parseAddSub(1);
  if (peek().type !== 'eof') {
    const rest = peek();
    throw new ParseFail('SYNTAX_ERROR', `位置 ${rest.pos} 存在多余符号“${rest.value}”`);
  }
  return { ast, nodeCount };
}

function evaluateNode(
  node: AstNode,
  env: ReadonlyMap<string, BoundQuantityValue>,
): BoundQuantityValue {
  switch (node.kind) {
    case 'number':
      return {
        value: node.value,
        dimension: { ...ZERO_DIMENSION },
        semanticCategory: SEMANTIC_CATEGORY.PLAIN,
      };

    case 'ident': {
      const bound = env.get(node.name);
      if (!bound) {
        throw new ParseFail(
          'UNREGISTERED_SYMBOL',
          `未登记或未绑定的符号“${node.name}”`,
        );
      }
      return bound;
    }

    case 'unary': {
      const inner = evaluateNode(node.arg, env);
      return {
        ...inner,
        value: node.op === '-' ? -inner.value : inner.value,
      };
    }

    case 'call': {
      const arg = evaluateNode(node.arg, env);
      if (node.fn === 'sin' || node.fn === 'cos' || node.fn === 'tan') {
        if (!isDimensionless(arg.dimension)) {
          throw new ParseFail(
            'DIMENSION_MISMATCH',
            `三角函数 ${node.fn}() 参数必须无量纲（角度），当前量纲为 ${formatDimension(arg.dimension)}`,
          );
        }
        if (arg.semanticCategory !== SEMANTIC_CATEGORY.ANGLE) {
          throw new ParseFail(
            'SEMANTIC_MISMATCH',
            `三角函数 ${node.fn}() 要求角度量（rad 或 °），不能直接传入普通无量纲数`,
          );
        }
        if (node.fn === 'tan' && Math.abs(Math.cos(arg.value)) < 1e-12) {
          throw new ParseFail('OUT_OF_DOMAIN', 'tan() 在 π/2 奇数倍处无定义（趋于无穷）');
        }
        const raw =
          node.fn === 'sin'
            ? Math.sin(arg.value)
            : node.fn === 'cos'
              ? Math.cos(arg.value)
              : Math.tan(arg.value);
        return {
          value: Math.abs(raw) < 1e-15 ? 0 : raw,
          dimension: { ...ZERO_DIMENSION },
          semanticCategory: SEMANTIC_CATEGORY.PLAIN,
        };
      }
      if (node.fn === 'sqrt') {
        if (arg.value < 0) {
          throw new ParseFail('OUT_OF_DOMAIN', `sqrt() 出现负数参数（${arg.value}），无实根`);
        }
        for (const exp of Object.values(arg.dimension) as number[]) {
          if (exp % 2 !== 0) {
            throw new ParseFail(
              'DIMENSION_MISMATCH',
              `sqrt() 量纲指数无法开平方：${formatDimension(arg.dimension)}`,
            );
          }
        }
        return {
          value: Math.sqrt(arg.value),
          dimension: powerDimension(arg.dimension, 0.5),
          semanticCategory: SEMANTIC_CATEGORY.PLAIN,
        };
      }
      if (node.fn === 'abs') {
        return {
          ...arg,
          value: Math.abs(arg.value),
        };
      }
      if (node.fn === 'ln' || node.fn === 'log10' || node.fn === 'exp') {
        if (!isDimensionless(arg.dimension) || arg.semanticCategory !== SEMANTIC_CATEGORY.PLAIN) {
          throw new ParseFail(
            'DIMENSION_MISMATCH',
            `${node.fn === 'exp' ? '指数函数' : '对数函数'} ${node.fn}() 参数必须为普通无量纲量`,
          );
        }
        if ((node.fn === 'ln' || node.fn === 'log10') && arg.value <= 0) {
          throw new ParseFail(
            'OUT_OF_DOMAIN',
            `${node.fn}() 参数必须大于 0，当前值为 ${arg.value}`,
          );
        }
        const resVal =
          node.fn === 'ln'
            ? Math.log(arg.value)
            : node.fn === 'log10'
              ? Math.log10(arg.value)
              : Math.exp(arg.value);
        return {
          value: resVal,
          dimension: { ...ZERO_DIMENSION },
          semanticCategory: SEMANTIC_CATEGORY.PLAIN,
        };
      }
      if (node.fn === 'asin' || node.fn === 'acos' || node.fn === 'atan') {
        if (!isDimensionless(arg.dimension) || arg.semanticCategory !== SEMANTIC_CATEGORY.PLAIN) {
          throw new ParseFail(
            'DIMENSION_MISMATCH',
            `反三角函数 ${node.fn}() 参数必须为普通无量纲量`,
          );
        }
        if ((node.fn === 'asin' || node.fn === 'acos') && (arg.value < -1 || arg.value > 1)) {
          throw new ParseFail(
            'OUT_OF_DOMAIN',
            `${node.fn}() 参数必须位于 [-1, 1] 区间，当前值为 ${arg.value}`,
          );
        }
        const resVal =
          node.fn === 'asin'
            ? Math.asin(arg.value)
            : node.fn === 'acos'
              ? Math.acos(arg.value)
              : Math.atan(arg.value);
        return {
          value: resVal,
          dimension: { ...ZERO_DIMENSION },
          semanticCategory: SEMANTIC_CATEGORY.ANGLE,
        };
      }
      throw new ParseFail('UNREGISTERED_FUNCTION', `未支持的函数：${node.fn}`);
    }

    case 'binary': {
      const left = evaluateNode(node.left, env);
      const right = evaluateNode(node.right, env);

      if (node.op === '+' || node.op === '-') {
        if (!canAddOrSubtract(left.dimension, left.semanticCategory, right.dimension, right.semanticCategory)) {
          throw new ParseFail(
            'DIMENSION_MISMATCH',
            `加减法两侧量纲或语义不匹配：${formatDimension(left.dimension)}(${left.semanticCategory}) 与 ${formatDimension(right.dimension)}(${right.semanticCategory})`,
          );
        }
        const value = node.op === '+' ? left.value + right.value : left.value - right.value;
        return {
          value,
          dimension: left.dimension,
          semanticCategory: left.semanticCategory,
        };
      }

      if (node.op === '*') {
        const prodDim = multiplyDimensions(left.dimension, right.dimension);
        const rawSem = inferProductSemantic(left.semanticCategory, right.semanticCategory);
        const prodSem =
          !isDimensionless(prodDim) && rawSem === SEMANTIC_CATEGORY.ANGLE
            ? SEMANTIC_CATEGORY.PLAIN
            : rawSem;
        return {
          value: left.value * right.value,
          dimension: prodDim,
          semanticCategory: prodSem,
        };
      }

      if (node.op === '/') {
        if (right.value === 0) {
          throw new ParseFail('DIVISION_BY_ZERO', '除数为 0，无法计算（零分母诊断）');
        }
        const divDim = divideDimensions(left.dimension, right.dimension);
        const rawSem = dimensionEquals(left.dimension, right.dimension)
          ? SEMANTIC_CATEGORY.PLAIN
          : inferProductSemantic(left.semanticCategory, right.semanticCategory);
        const divSem =
          !isDimensionless(divDim) && rawSem === SEMANTIC_CATEGORY.ANGLE
            ? SEMANTIC_CATEGORY.PLAIN
            : rawSem;
        return {
          value: left.value / right.value,
          dimension: divDim,
          semanticCategory: divSem,
        };
      }

      if (node.op === '^') {
        if (!isDimensionless(right.dimension)) {
          throw new ParseFail(
            'DIMENSION_MISMATCH',
            `指数必须无量纲，当前指数维度为 ${formatDimension(right.dimension)}`,
          );
        }
        if (left.value === 0 && right.value < 0) {
          throw new ParseFail('DIVISION_BY_ZERO', '0 的负次幂导致除以 0');
        }
        const val = Math.pow(left.value, right.value);
        if (!Number.isFinite(val)) {
          throw new ParseFail('OUT_OF_DOMAIN', '幂运算结果非有限实数（可能出现复数根或溢出）');
        }
        return {
          value: val,
          dimension: powerDimension(left.dimension, right.value),
          semanticCategory: SEMANTIC_CATEGORY.PLAIN,
        };
      }

      throw new ParseFail('SYNTAX_ERROR', `不支持的二元运算符：${String(node.op)}`);
    }
  }
}

/** 安全解析并求值表达式，返回带量纲诊断的结果 */
export function evaluateRestrictedExpression(
  expr: string,
  env: ReadonlyMap<string, BoundQuantityValue>,
  expectedOutputDimension?: DimensionVector,
): EvalOutcome {
  try {
    const { ast, nodeCount } = parseRestrictedAst(expr);
    const out = evaluateNode(ast, env);
    if (!Number.isFinite(out.value)) {
      return {
        ok: false,
        code: 'NON_FINITE_RESULT',
        message: '计算结果为 NaN 或无穷大，请检查输入数据。',
      };
    }
    if (expectedOutputDimension && !dimensionEquals(out.dimension, expectedOutputDimension)) {
      return {
        ok: false,
        code: 'DIMENSION_MISMATCH',
        message: `输出量纲不匹配：表达式得到 ${formatDimension(out.dimension)}，期望 ${formatDimension(expectedOutputDimension)}`,
      };
    }
    return {
      ok: true,
      value: out.value,
      dimension: out.dimension,
      semanticCategory: out.semanticCategory,
      nodeCount,
    };
  } catch (err) {
    if (err instanceof ParseFail) {
      return {
        ok: false,
        code: err.code,
        message: err.message,
      };
    }
    return {
      ok: false,
      code: 'SYNTAX_ERROR',
      message: err instanceof Error ? err.message : String(err),
    };
  }
}

/** 格式化有效数字（大数或小数采用易读的科学计数法，如 5.996 × 10^14） */
export function formatSignificant(value: number, sigDigits = 4): string {
  if (!Number.isFinite(value)) {
    return String(value);
  }
  if (value === 0) {
    return '0';
  }
  const absVal = Math.abs(value);
  if (absVal >= 1e5 || absVal < 1e-3) {
    const expStr = value.toExponential(Math.max(sigDigits - 1, 0));
    const [mantissa, expPart] = expStr.split('e');
    const expNum = Number(expPart);
    return `${mantissa} × 10^${expNum}`;
  }
  return Number(value.toPrecision(sigDigits)).toString();
}
