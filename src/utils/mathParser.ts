// Safe recursive-descent math expression parser and evaluator (no eval, no new Function)

export type EvalResult =
  | { ok: true; value: number }
  | { ok: false; error: string };

type Token =
  | { type: 'num'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' }
  | { type: 'bar' };

function preprocessExpression(raw: string): string {
  // Normalize Unicode minus / multiplication / division / superscripts
  let s = raw
    .trim()
    .replace(/−/g, '-')
    .replace(/–/g, '-')
    .replace(/×/g, '*')
    .replace(/·/g, '*')
    .replace(/÷/g, '/')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3');

  // Convert decimal commas in numbers (e.g. 0,015 or 1,5) while preserving argument commas inside logb(..., ...) and root(..., ...)
  // Strategy: walk string tracking function calls; inside logb/root at depth 1, a comma with space or a single comma separating two non-empty parts is an arg comma.
  // Simpler & exact: replace (\d),(\d) with $1.$2 EXCEPT if it's the sole comma inside logb(...) or root(...) at top arg depth with no other arg separator.
  // Better yet: scan character by character.
  let out = '';
  const stack: Array<{ fn: string; commaCount: number; parensDepth: number }> = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '(') {
      // Check identifier right before '('
      let j = i - 1;
      while (j >= 0 && /[a-zA-Z0-9_]/.test(s[j])) j--;
      const fnName = s.slice(j + 1, i).toLowerCase();
      if (fnName === 'logb' || fnName === 'root') {
        stack.push({ fn: fnName, commaCount: 0, parensDepth: 1 });
      } else if (stack.length > 0) {
        stack[stack.length - 1].parensDepth++;
      }
      out += ch;
    } else if (ch === ')') {
      if (stack.length > 0) {
        stack[stack.length - 1].parensDepth--;
        if (stack[stack.length - 1].parensDepth === 0) {
          stack.pop();
        }
      }
      out += ch;
    } else if (ch === ',') {
      const prevIsDigit = i > 0 && /\d/.test(s[i - 1]);
      const nextIsDigit = i + 1 < s.length && /\d/.test(s[i + 1]);
      const nextIsSpace = i + 1 < s.length && /\s/.test(s[i + 1]);
      const top = stack[stack.length - 1];
      if (top && top.parensDepth === 1) {
        // Inside logb(a, M) or root(n, x)
        if (nextIsSpace || !prevIsDigit || !nextIsDigit) {
          out += ',';
          top.commaCount++;
        } else {
          // Both sides are digits without space, e.g., logb(2,8) vs logb(0,5, 8)
          // Look ahead at depth 1 until matching ')' to see if there's another comma
          let hasLaterComma = false;
          let d = 1;
          for (let k = i + 1; k < s.length && d > 0; k++) {
            if (s[k] === '(') d++;
            else if (s[k] === ')') d--;
            else if (s[k] === ',' && d === 1) {
              hasLaterComma = true;
              break;
            }
          }
          if (top.commaCount === 0 && !hasLaterComma) {
            out += ',';
            top.commaCount++;
          } else {
            out += '.';
          }
        }
      } else if (prevIsDigit && nextIsDigit) {
        out += '.';
      } else {
        out += ch;
      }
    } else {
      out += ch;
    }
  }
  return out;
}

function tokenize(expr: string): Token[] {
  const s = preprocessExpression(expr);
  const rawTokens: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/\d/.test(ch) || (ch === '.' && i + 1 < s.length && /\d/.test(s[i + 1]))) {
      let end = i;
      let hasDot = false;
      while (end < s.length && (/\d/.test(s[end]) || (s[end] === '.' && !hasDot))) {
        if (s[end] === '.') hasDot = true;
        end++;
      }
      // Scientific notation e.g. 1e-3 (only if followed by digits or +/- digits and not 'e' constant like 2e^x? Wait: in math 2e^x is 2 * e ^ x!)
      const num = Number(s.slice(i, end));
      if (!Number.isFinite(num)) {
        throw new Error('Invalid number');
      }
      rawTokens.push({ type: 'num', value: num });
      i = end;
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let end = i;
      while (end < s.length && /[a-zA-Z0-9_]/.test(s[end])) end++;
      rawTokens.push({ type: 'ident', value: s.slice(i, end) });
      i = end;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      rawTokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(') {
      rawTokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      rawTokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    if (ch === ',') {
      rawTokens.push({ type: 'comma' });
      i++;
      continue;
    }
    if (ch === '|') {
      rawTokens.push({ type: 'bar' });
      i++;
      continue;
    }
    throw new Error(`Unexpected character "${ch}"`);
  }

  // Split multi-letter identifiers that are not known functions/constants into implicit products (e.g. "rt" -> r * t, "2x" -> 2 * x, "0.015t" -> 0.015 * t)
  const KNOWN_NAMES = new Set([
    'e',
    'pi',
    'sqrt',
    'root',
    'abs',
    'exp',
    'log',
    'lg',
    'ln',
    'logb',
    'sin',
    'cos',
    'tan',
  ]);
  const expanded: Token[] = [];
  for (let idx = 0; idx < rawTokens.length; idx++) {
    const tok = rawTokens[idx];
    if (tok.type === 'ident') {
      const lower = tok.value.toLowerCase();
      const next = rawTokens[idx + 1];
      if (KNOWN_NAMES.has(lower) || (lower.length === 1)) {
        expanded.push({ type: 'ident', value: lower === 'pi' ? 'pi' : tok.value });
      } else if (next?.type === 'lparen' && KNOWN_NAMES.has(lower)) {
        expanded.push({ type: 'ident', value: lower });
      } else {
        // Check if starts with known prefix or split by characters (e.g., "xt" -> x * t)
        for (let k = 0; k < tok.value.length; k++) {
          if (k > 0) expanded.push({ type: 'op', value: '*' });
          expanded.push({ type: 'ident', value: tok.value[k] });
        }
      }
    } else {
      expanded.push(tok);
    }
  }

  // Insert implicit '*' between:
  // num | rparen | ident(var/const)  AND  num | lparen | ident
  const FUNCTION_NAMES = new Set(['sqrt', 'root', 'abs', 'exp', 'log', 'lg', 'ln', 'logb']);
  const tokens: Token[] = [];
  let inBar = false;
  for (let idx = 0; idx < expanded.length; idx++) {
    const curr = expanded[idx];
    const prev = tokens[tokens.length - 1];
    if (prev) {
      const prevIsValue =
        prev.type === 'num' ||
        prev.type === 'rparen' ||
        (prev.type === 'ident' && !FUNCTION_NAMES.has(prev.value.toLowerCase())) ||
        (prev.type === 'bar' && !inBar); // closing bar
      const currStartsValue =
        curr.type === 'num' ||
        curr.type === 'lparen' ||
        curr.type === 'ident' ||
        (curr.type === 'bar' && !inBar);

      if (prevIsValue && currStartsValue) {
        // Exception: don't insert '*' if prev is ident and curr is lparen AND prev is a function name (already handled above)
        tokens.push({ type: 'op', value: '*' });
      }
    }
    if (curr.type === 'bar') {
      inBar = !inBar;
    }
    tokens.push(curr);
  }

  return tokens;
}

class Parser {
  private pos = 0;
  private tokens: Token[];
  private vars: Record<string, number>;

  constructor(tokens: Token[], vars: Record<string, number>) {
    this.tokens = tokens;
    this.vars = vars;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token {
    return this.tokens[this.pos++];
  }

  parseExpression(): number {
    let left = this.parseTerm();
    while (true) {
      const tok = this.peek();
      if (tok?.type === 'op' && (tok.value === '+' || tok.value === '-')) {
        this.consume();
        const right = this.parseTerm();
        left = tok.value === '+' ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  private parseTerm(): number {
    let left = this.parseUnary();
    while (true) {
      const tok = this.peek();
      if (tok?.type === 'op' && (tok.value === '*' || tok.value === '/')) {
        this.consume();
        const right = this.parseUnary();
        if (tok.value === '*') {
          left = left * right;
        } else {
          if (Math.abs(right) < 1e-15) return NaN;
          left = left / right;
        }
      } else {
        break;
      }
    }
    return left;
  }

  // Unary minus has LOWER precedence than power (so -x^2 === -(x^2))
  private parseUnary(): number {
    const tok = this.peek();
    if (tok?.type === 'op' && (tok.value === '+' || tok.value === '-')) {
      this.consume();
      const val = this.parseUnary();
      return tok.value === '-' ? -val : val;
    }
    return this.parsePower();
  }

  // Right-associative power: base ^ exponent (exponent allows unary, e.g., 2^-x)
  private parsePower(): number {
    const base = this.parsePrimary();
    const tok = this.peek();
    if (tok?.type === 'op' && tok.value === '^') {
      this.consume();
      const exp = this.parseUnary();
      return safePow(base, exp);
    }
    return base;
  }

  private parsePrimary(): number {
    const tok = this.peek();
    if (!tok) throw new Error('Unexpected end of expression');

    if (tok.type === 'num') {
      this.consume();
      return tok.value;
    }

    if (tok.type === 'lparen') {
      this.consume();
      const val = this.parseExpression();
      const next = this.peek();
      if (next?.type !== 'rparen') throw new Error('Missing closing parenthesis');
      this.consume();
      return val;
    }

    if (tok.type === 'bar') {
      this.consume();
      const val = this.parseExpression();
      const next = this.peek();
      if (next?.type !== 'bar') throw new Error('Missing closing |');
      this.consume();
      return Math.abs(val);
    }

    if (tok.type === 'ident') {
      this.consume();
      const name = tok.value.toLowerCase();
      const next = this.peek();
      if (next?.type === 'lparen') {
        this.consume();
        const args: number[] = [];
        if (this.peek()?.type !== 'rparen') {
          args.push(this.parseExpression());
          while (this.peek()?.type === 'comma') {
            this.consume();
            args.push(this.parseExpression());
          }
        }
        if (this.peek()?.type !== 'rparen') throw new Error(`Missing closing parenthesis for ${name}`);
        this.consume();
        return evalFunction(name, args);
      }

      if (name === 'e') return Math.E;
      if (name === 'pi') return Math.PI;
      if (Object.prototype.hasOwnProperty.call(this.vars, tok.value)) {
        return this.vars[tok.value];
      }
      if (Object.prototype.hasOwnProperty.call(this.vars, name)) {
        return this.vars[name];
      }
      throw new Error(`Unknown variable or constant "${tok.value}"`);
    }

    throw new Error('Unexpected token');
  }

  isAtEnd(): boolean {
    return this.pos >= this.tokens.length;
  }
}

function safePow(base: number, exp: number): number {
  if (!Number.isFinite(base) || !Number.isFinite(exp)) return NaN;
  if (Math.abs(base) < 1e-15) {
    if (exp <= 0) return NaN;
    return 0;
  }
  if (base < 0) {
    const rounded = Math.round(exp);
    if (Math.abs(exp - rounded) > 1e-9) return NaN;
    return Math.pow(base, rounded);
  }
  return Math.pow(base, exp);
}

function evalFunction(name: string, args: number[]): number {
  switch (name) {
    case 'sqrt': {
      if (args.length !== 1) throw new Error('sqrt takes 1 argument');
      const v = args[0];
      return v < 0 || !Number.isFinite(v) ? NaN : Math.sqrt(v);
    }
    case 'root': {
      if (args.length !== 2) throw new Error('root(n, x) takes 2 arguments');
      const [nRaw, x] = args;
      const n = Math.round(nRaw);
      if (!Number.isFinite(nRaw) || Math.abs(nRaw - n) > 1e-9 || n < 1 || !Number.isFinite(x)) {
        return NaN;
      }
      if (x < 0) {
        if (n % 2 === 0) return NaN;
        return -Math.pow(-x, 1 / n);
      }
      if (x === 0) return 0;
      return Math.pow(x, 1 / n);
    }
    case 'abs': {
      if (args.length !== 1) throw new Error('abs takes 1 argument');
      return Number.isFinite(args[0]) ? Math.abs(args[0]) : NaN;
    }
    case 'exp': {
      if (args.length !== 1) throw new Error('exp takes 1 argument');
      return Number.isFinite(args[0]) ? Math.exp(args[0]) : NaN;
    }
    case 'log':
    case 'lg': {
      if (args.length !== 1) throw new Error(`${name} takes 1 argument`);
      const v = args[0];
      return !Number.isFinite(v) || v <= 0 ? NaN : Math.log10(v);
    }
    case 'ln': {
      if (args.length !== 1) throw new Error('ln takes 1 argument');
      const v = args[0];
      return !Number.isFinite(v) || v <= 0 ? NaN : Math.log(v);
    }
    case 'logb': {
      if (args.length !== 2) throw new Error('logb(a, M) takes 2 arguments');
      const [base, m] = args;
      if (!Number.isFinite(base) || !Number.isFinite(m)) return NaN;
      if (base <= 0 || Math.abs(base - 1) < 1e-12 || m <= 0) return NaN;
      return Math.log(m) / Math.log(base);
    }
    default:
      throw new Error(`Unsupported function "${name}"`);
  }
}

export function compileExpression(expr: string): ((vars?: Record<string, number>) => EvalResult) | { error: string } {
  try {
    const tokens = tokenize(expr);
    if (tokens.length === 0) return { error: 'Empty expression' };
    // Syntax dry run with dummy vars
    const dryVars = { x: 1.23, y: 1.23, t: 1.23, a: 2 };
    const dryParser = new Parser(tokens, dryVars);
    dryParser.parseExpression();
    if (!dryParser.isAtEnd()) return { error: 'Invalid syntax' };

    return (vars: Record<string, number> = {}) => {
      try {
        const p = new Parser(tokens, vars);
        const val = p.parseExpression();
        if (!Number.isFinite(val)) {
          return { ok: false, error: 'Undefined' };
        }
        return { ok: true, value: val };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Error' };
      }
    };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Syntax error' };
  }
}

export function evaluateExpression(expr: string, vars: Record<string, number> = {}): EvalResult {
  const compiled = compileExpression(expr);
  if (typeof compiled !== 'function') {
    return { ok: false, error: compiled.error };
  }
  return compiled(vars);
}

export function formatNiceNumber(val: number, maxDecimals = 2): string {
  if (!Number.isFinite(val)) return '—';
  // Check common clean fractions
  const fractions: Array<[number, string]> = [
    [1 / 8, '1/8'],
    [1 / 4, '1/4'],
    [1 / 2, '1/2'],
    [1 / 3, '1/3'],
    [2 / 3, '2/3'],
    [3 / 2, '3/2'],
    [9 / 4, '9/4'],
    [27 / 8, '27/8'],
    [1 / 9, '1/9'],
    [4 / 9, '4/9'],
    [8 / 27, '8/27'],
    [1 / 10, '1/10'],
  ];
  for (const [f, label] of fractions) {
    if (Math.abs(val - f) < 1e-4) return label;
    if (Math.abs(val + f) < 1e-4) return `-${label}`;
  }
  if (Math.abs(val - Math.round(val)) < 1e-6) return String(Math.round(val));
  return Number(val.toFixed(maxDecimals)).toString();
}
