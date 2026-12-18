// Utilities for IPA normalization, LaTeX-to-English speech conversion, TTS, and SpeechRecognition

export function normalizeIpa(s: string): string {
  return s
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ɚ/g, 'ər')
    .replace(/ɝ/g, 'ɜr');
}

const ONES = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

function integerToWords(n: number): string {
  if (!Number.isFinite(n) || !Number.isInteger(n)) return String(n);
  if (n < 0) return 'negative ' + integerToWords(-n);
  if (n < 20) return ONES[n];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const o = n % 10;
    return o === 0 ? TENS[t] : `${TENS[t]}-${ONES[o]}`;
  }
  if (n < 1000) {
    const h = Math.floor(n / 100);
    const rem = n % 100;
    return rem === 0 ? `${ONES[h]} hundred` : `${ONES[h]} hundred ${integerToWords(rem)}`;
  }
  if (n < 1000000) {
    const th = Math.floor(n / 1000);
    const rem = n % 1000;
    return rem === 0 ? `${integerToWords(th)} thousand` : `${integerToWords(th)} thousand ${integerToWords(rem)}`;
  }
  return String(n);
}

function numberStringToWords(numStr: string): string {
  const cleaned = numStr.replace(/\{,\}/g, '.').replace(/,/g, '.').trim();
  if (cleaned.startsWith('-')) {
    return 'negative ' + numberStringToWords(cleaned.slice(1));
  }
  if (cleaned.includes('.')) {
    const [intPart, decPart] = cleaned.split('.');
    const intWords = intPart ? integerToWords(parseInt(intPart, 10)) : 'zero';
    const decDigits = decPart
      .split('')
      .map((d) => ONES[parseInt(d, 10)] ?? d)
      .join(' ');
    return `${intWords} point ${decDigits}`;
  }
  const n = parseInt(cleaned, 10);
  if (Number.isNaN(n)) return numStr;
  return integerToWords(n);
}

function extractBraceArg(str: string, startIndex: number): { content: string; endIndex: number } {
  let i = startIndex;
  while (i < str.length && /\s/.test(str[i])) i++;
  if (str[i] === '{') {
    let depth = 1;
    let j = i + 1;
    while (j < str.length && depth > 0) {
      if (str[j] === '{') depth++;
      else if (str[j] === '}') depth--;
      j++;
    }
    return { content: str.slice(i + 1, j - 1), endIndex: j };
  }
  // Single token (letter, digit, or escaped char)
  if (str[i] === '\\') {
    const match = str.slice(i).match(/^\\[a-zA-Z]+/);
    if (match) {
      return { content: match[0], endIndex: i + match[0].length };
    }
  }
  return { content: str[i] ?? '', endIndex: i + 1 };
}

function convertFractionToSpeech(numRaw: string, denRaw: string): string {
  const num = numRaw.trim();
  const den = denRaw.trim();
  if (num === '1' && den === '2') return 'one half';
  if (num === '1' && den === '3') return 'one third';
  if (num === '1' && den === '4') return 'one quarter';
  if (num === '1' && den === '8') return 'one eighth';
  if (num === '1' && den === '16') return 'one sixteenth';
  if (num === '1' && den === '10') return 'one tenth';
  return `${texFormulaToSpeech(num)} over ${texFormulaToSpeech(den)}`;
}

export function texFormulaToSpeech(rawTex: string, surroundingBefore = ''): string {
  let s = rawTex.trim();
  if (!s) return '';

  // Normalize decimal commas like 0{,}015 -> 0.015
  s = s.replace(/(\d)\{,\}(\d)/g, '$1.$2');
  s = s.replace(/\\limits/g, '');
  s = s.replace(/\\quad|\\;|\\,|\\:|\\!/g, ' ');
  s = s.replace(/\\text\{([^}]*)\}/g, ' $1 ');

  // Handle piecewise cases
  if (s.includes('\\begin{cases}') || s.includes('\\cases')) {
    s = s.replace(/\\begin\{cases\}|\\end\{cases\}|\\cases/g, '');
    const parts = s
      .split('\\\\')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [val, cond] = line.split('&').map((p) => p?.trim() ?? '');
        return cond ? `${texFormulaToSpeech(val)}, if ${texFormulaToSpeech(cond)}` : texFormulaToSpeech(val);
      });
    return 'defined piecewise: ' + parts.join('; ');
  }

  // Handle \left(\dfrac{...}{...}\right)^exp cleanly
  s = s.replace(
    /\\left\(\\d?frac\{([^{}]+)\}\{([^{}]+)\}\\right\)\^(\{[^}]+\}|[a-zA-Z0-9-]+)/g,
    (_, n, d, exp) => {
      const expClean = exp.startsWith('{') ? exp.slice(1, -1) : exp;
      return ` ${convertFractionToSpeech(n, d)}, all to the power ${texFormulaToSpeech(expClean)} `;
    }
  );

  // Strip \left and \right
  s = s.replace(/\\left\b|\\right\b/g, '');

  // Handle \dfrac and \frac recursively
  while (/\\d?frac/.test(s)) {
    const idx = s.search(/\\d?frac/);
    const cmdLen = s.slice(idx).startsWith('\\dfrac') ? 6 : 5;
    const arg1 = extractBraceArg(s, idx + cmdLen);
    const arg2 = extractBraceArg(s, arg1.endIndex);
    const rep = convertFractionToSpeech(arg1.content, arg2.content);
    s = s.slice(0, idx) + ' ' + rep + ' ' + s.slice(arg2.endIndex);
  }

  // Handle \sqrt
  while (/\\sqrt/.test(s)) {
    const idx = s.indexOf('\\sqrt');
    const arg = extractBraceArg(s, idx + 5);
    s = s.slice(0, idx) + ` the square root of ${texFormulaToSpeech(arg.content)} ` + s.slice(arg.endIndex);
  }

  // Domain shorthand: D = \mathbb{R} or D = ...
  s = s.replace(/\bD\s*=\s*\\mathbb\{R\}\s*\\setminus\s*\\\{([^}]+)\\\}/g, (_, ex) => {
    return ` the domain D is the set of real numbers except ${texFormulaToSpeech(ex)} `;
  });
  s = s.replace(/\bD\s*=\s*\\mathbb\{R\}/g, ' the domain D is the set of real numbers ');
  s = s.replace(/\bD\s*=/g, ' the domain D is ');

  // Real numbers except set
  s = s.replace(/\\mathbb\{R\}\s*\\setminus\s*\\\{([^}]+)\\\}/g, (_, ex) => {
    return ` the set of real numbers except ${texFormulaToSpeech(ex)} `;
  });
  s = s.replace(/\\mathbb\{R\}/g, ' the set of real numbers ');
  s = s.replace(/\\setminus/g, ' excluding ');

  // Set notation \{...\}
  s = s.replace(/\\\{([^}]+)\\\}/g, (_, inner) => {
    const cleaned = inner.replace(/;/g, ' and ');
    return ` the set containing ${texFormulaToSpeech(cleaned)} `;
  });

  // Natural log & base-10 log & custom base log
  // \log_{...} or \log_a
  while (/\\log_/.test(s)) {
    const idx = s.indexOf('\\log_');
    const baseArg = extractBraceArg(s, idx + 5);
    const afterBase = s.slice(baseArg.endIndex).trimStart();
    let targetStr = '';
    let restStart = baseArg.endIndex;
    if (afterBase.startsWith('(')) {
      const close = afterBase.indexOf(')');
      if (close !== -1) {
        targetStr = afterBase.slice(1, close);
        const offset = s.slice(baseArg.endIndex).indexOf(')');
        restStart = baseArg.endIndex + offset + 1;
      }
    } else {
      const argMatch = s.slice(baseArg.endIndex).match(/^\s*(\([^)]+\)|[a-zA-Z0-9]+(?:\^\{[^}]+\}|\^[a-zA-Z0-9-]+)?|the\s+[a-z\s]+?of\s+\S+)/);
      if (argMatch) {
        targetStr = argMatch[1];
        restStart = baseArg.endIndex + argMatch[0].length;
      } else {
        const tok = extractBraceArg(s, baseArg.endIndex);
        targetStr = tok.content;
        restStart = tok.endIndex;
      }
    }
    const baseSpeech = texFormulaToSpeech(baseArg.content);
    const targetSpeech = targetStr ? texFormulaToSpeech(targetStr) : '';
    s = s.slice(0, idx) + ` log base ${baseSpeech} of ${targetSpeech} ` + s.slice(restStart);
  }

  s = s.replace(/\\ln\s*\(([^)]+)\)/g, (_, inner) => ` natural log of, ${texFormulaToSpeech(inner)} `);
  s = s.replace(/\\ln\s+([a-zA-Z0-9]+)/g, (_, inner) => ` natural log of ${texFormulaToSpeech(inner)} `);
  s = s.replace(/\\ln\b/g, ' natural log ');
  s = s.replace(/\\log\s*\(([^)]+)\)/g, (_, inner) => ` log of, ${texFormulaToSpeech(inner)} `);
  s = s.replace(/\\log\s+([a-zA-Z0-9]+)/g, (_, inner) => ` log of ${texFormulaToSpeech(inner)} `);
  s = s.replace(/\\log\b/g, ' log ');

  // Absolute value |...|
  s = s.replace(/\|([^|]+)\|/g, (_, inner) => ` the absolute value of ${texFormulaToSpeech(inner)} `);

  // Infinity
  s = s.replace(/\+\\infty/g, ' plus infinity ');
  s = s.replace(/-\\infty/g, ' minus infinity ');
  s = s.replace(/\\infty/g, ' infinity ');

  // Intervals & points containing ';'
  // Check bracketed pairs: [a; b], (a; b), [a; b), (a; b]
  const isPointContext = /\b(point|points|through|at)\s*$/i.test(surroundingBefore);
  s = s.replace(/([(\[])\s*([^;()\[\]]+?)\s*;\s*([^;()\[\]]+?)\s*([)\]])/g, (full, openB, aRaw, bRaw, closeB, offset) => {
    const a = aRaw.trim();
    const b = bRaw.trim();
    const hasInfinity = a.includes('infinity') || b.includes('infinity');
    const beforeInTex = s.slice(0, offset);
    const isIntervalContext =
      openB === '[' ||
      closeB === ']' ||
      hasInfinity ||
      /(?:domain|range|interval|on|in|is|=|\\in)\s*$/i.test(beforeInTex) ||
      (!isPointContext && (a === '-2' && b === '2'));

    if (openB === '(' && closeB === ')' && !isIntervalContext) {
      return ` the point ${texFormulaToSpeech(a)} comma ${texFormulaToSpeech(b)} `;
    }
    if (openB === '[' && closeB === ']') {
      return ` the closed interval from ${texFormulaToSpeech(a)} to ${texFormulaToSpeech(b)} `;
    }
    if (openB === '(' && closeB === ')') {
      return ` the open interval from ${texFormulaToSpeech(a)} to ${texFormulaToSpeech(b)} `;
    }
    if (openB === '[' && closeB === ')') {
      return ` the interval from ${texFormulaToSpeech(a)}, included, to ${texFormulaToSpeech(b)}, excluded `;
    }
    if (openB === '(' && closeB === ']') {
      return ` the interval from ${texFormulaToSpeech(a)}, excluded, to ${texFormulaToSpeech(b)}, included `;
    }
    return full;
  });

  // Powers ^{...} and ^x
  while (/\^/.test(s)) {
    const idx = s.indexOf('^');
    const expArg = extractBraceArg(s, idx + 1);
    const expStr = expArg.content.trim();
    let replacement = '';
    if (expStr === '2') {
      replacement = ' squared ';
    } else if (expStr === '3') {
      replacement = ' cubed ';
    } else {
      // Handle leading negative inside exponent e.g. -x or -0.015t
      const expProcessed = expStr.replace(/^-/, 'negative ');
      replacement = ` to the power ${texFormulaToSpeech(expProcessed)} `;
    }
    s = s.slice(0, idx) + replacement + s.slice(expArg.endIndex);
  }

  // Subscripts _{...} and _x
  while (/_/.test(s)) {
    const idx = s.indexOf('_');
    const subArg = extractBraceArg(s, idx + 1);
    s = s.slice(0, idx) + ` sub ${texFormulaToSpeech(subArg.content)} ` + s.slice(subArg.endIndex);
  }

  // Function calls like f(x), m(t), M(t), g(x), S(x), T(x)
  s = s.replace(/\b([a-zA-Z])\(([^()]+)\)/g, (_, fn, arg) => {
    return ` ${fn} of ${texFormulaToSpeech(arg)} `;
  });

  // Units
  s = s.replace(/\\mu\s*m\^3|micrograms per cubic meter/g, ' micrograms per cubic meter ');
  s = s.replace(/\bkWh\b/g, ' kilowatt hours ');

  // Operators and relations
  s = s.replace(/\\ne\b|\\neq\b/g, ' is not equal to ');
  s = s.replace(/\\le\b|\\leq\b/g, ' is less than or equal to ');
  s = s.replace(/\\ge\b|\\geq\b/g, ' is greater than or equal to ');
  s = s.replace(/\\approx\b/g, ' is approximately ');
  s = s.replace(/\\iff\b/g, ' if and only if ');
  s = s.replace(/\\Rightarrow\b/g, ' implies ');
  s = s.replace(/\\to\b|\\rightarrow\b/g, ' goes to ');
  s = s.replace(/\\notin\b/g, ' does not belong to ');
  s = s.replace(/\\in\b/g, ' belongs to ');
  s = s.replace(/\\forall\b/g, ' for all ');
  s = s.replace(/\\exists\b/g, ' there exists ');
  s = s.replace(/\\cdot\b|\\times\b/g, ' times ');
  s = s.replace(/\\pm\b/g, ' plus or minus ');
  s = s.replace(/\\blacksquare/g, ' box ');
  s = s.replace(/=/g, ' equals ');
  s = s.replace(/</g, ' is less than ');
  s = s.replace(/>/g, ' is greater than ');
  s = s.replace(/\+/g, ' plus ');
  // Minus: unary at start, after opening delimiters, or after operator/relation keywords -> negative; otherwise minus
  s = s.replace(
    /(^|[(\[,;]|\b(?:equals|of,|of|from|to|comma|excluding|except|and|plus|minus|times|is less than or equal to|is greater than or equal to|is less than|is greater than|is not equal to|is approximately|implies|if and only if|goes to|sub|power|base|is))\s*-(\s*[a-zA-Z0-9])/g,
    '$1 negative $2'
  );
  s = s.replace(/-/g, ' minus ');

  // Implicit multiplication like Pe -> P times e, rt -> r t, 13e -> 13 times e, 20 natural -> 20 times natural, 0.015t -> 0.015 t
  s = s.replace(/(\d+(?:\.\d+)?)\s*(e\b|natural log|log\b)/g, '$1 times $2');
  s = s.replace(/(\d+(?:\.\d+)?)([a-zA-Z])\b/g, '$1 $2');
  s = s.replace(/\bPe\b/g, 'P times e');
  s = s.replace(/\brt\b/g, 'r t');

  // Remove any remaining unknown LaTeX commands silently (never say "backslash")
  s = s.replace(/\\[a-zA-Z]+/g, ' ');
  s = s.replace(/[{}]/g, ' ');

  // Convert numbers to words
  s = s.replace(/\b\d+(?:\.\d+)?\b/g, (m) => numberStringToWords(m));

  return s.replace(/\s+/g, ' ').trim();
}

export function latexToSpeech(input: string): string {
  if (!input) return '';
  let text = input
    .replace(/✓/g, ' correct ')
    .replace(/✗/g, ' incorrect ')
    .replace(/•/g, '. ')
    .replace(/→/g, ', gives ');

  // Handle markdown tables line-by-line
  const lines = text.split('\n');
  const outLines: string[] = [];
  let i = 0;
  while (i < lines.length) {
    if (lines[i].trim().startsWith('|')) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const raw = lines[i].trim().replace(/^\|/, '').replace(/\|$/, '');
        const cells = raw.split('|').map((c) => c.trim());
        rows.push(cells);
        i++;
      }
      if (rows.length >= 2) {
        const headers = rows[0];
        const dataRows = rows.slice(1).filter((r) => !r.every((c) => /^:?-+:?$/.test(c)));
        for (const r of dataRows) {
          const pairs = r.map((val, idx) => {
            const h = headers[idx] ? latexToSpeech(headers[idx]) : `column ${idx + 1}`;
            const v = latexToSpeech(val);
            return `${h}: ${v}`;
          });
          outLines.push(pairs.join(', '));
        }
      }
      continue;
    }

    // Replace $$...$$ and $...$ segments
    let line = lines[i];
    // Handle escaped \$
    line = line.replace(/\\\$/g, ' dollars ');
    line = line.replace(/\$\$([\s\S]*?)\$\$/g, (m, tex, offset) => {
      const before = line.slice(Math.max(0, offset - 30), offset);
      return ' ' + texFormulaToSpeech(tex, before) + ' ';
    });
    line = line.replace(/\$([^$]+?)\$/g, (m, tex, offset) => {
      const before = line.slice(Math.max(0, offset - 30), offset);
      return ' ' + texFormulaToSpeech(tex, before) + ' ';
    });

    // If bare LaTeX or formula passed directly without $...$
    if (
      !lines[i].includes('$') &&
      (/\\|[\^_]|\\mathbb/.test(line) ||
        /\|[^|]+\|/.test(line) ||
        /[(\[]\s*[^;()\[\]]+\s*;\s*[^;()\[\]]+\s*[)\]]/.test(line))
    ) {
      line = texFormulaToSpeech(line);
    } else {
      // Convert standalone decimals in prose like 97.34 or 0.91%
      line = line.replace(/(\d+)\.(\d+)/g, (m) => numberStringToWords(m));
    }

    outLines.push(line.replace(/\s+/g, ' ').trim());
    i++;
  }

  return outLines.filter(Boolean).join('. ');
}

// Run self-tests in console (10 exponential/log tests + 8 general tests) without UI display
let testsExecuted = false;
export function runLatexToSpeechTestsInConsole(): void {
  if (testsExecuted) return;
  testsExecuted = true;
  const tests: Array<[string, string]> = [
    [String.raw`y = 2^{-x}`, 'power negative x'],
    [String.raw`y = \left(\dfrac{1}{2}\right)^x`, 'one half'],
    [String.raw`y = 8^{\frac{x}{3}}`, 'x over three'],
    [String.raw`y = \log_{\frac{1}{2}} x`, 'log base one half'],
    [String.raw`D = (0; +\infty)`, 'open interval from zero to plus infinity'],
    [String.raw`\mathbb{R} \setminus \{-3\}`, 'except negative three'],
    [String.raw`A = Pe^{rt}`, 'e to the power'],
    [String.raw`m(t) = 13e^{-0.015t}`, 'zero point zero one five'],
    [String.raw`M(t) = 75 - 20\ln(t + 1)`, 'natural log'],
    [String.raw`y = \ln(4 - x^2)`, 'x squared'],
    [String.raw`f(x) = \sqrt{x + 1}`, 'square root'],
    [String.raw`x \ge 2 \iff x - 2 \ge 0`, 'if and only if'],
    [String.raw`[1; 5)`, 'included'],
    [String.raw`\{-1; 0; 1\}`, 'set containing'],
    [String.raw`57.9`, 'fifty-seven point nine'],
    [String.raw`x_1 \ne x_2`, 'is not equal to'],
    [String.raw`\forall x \in \mathbb{R}`, 'for all'],
    [String.raw`y = |x + 3|`, 'absolute value'],
  ];

  let passed = 0;
  for (const [tex, expectedSub] of tests) {
    const out = latexToSpeech(tex);
    const ok = out.toLowerCase().includes(expectedSub.toLowerCase());
    if (ok) passed++;
    else console.warn(`[latexToSpeech test] Expected "${expectedSub}" in "${out}" for input: ${tex}`);
  }
  console.debug(`[latexToSpeech] ${passed}/${tests.length} tests passed.`);
}

// Browser TTS helper
export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function getEnUsVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang === 'en-US') ??
    voices.find((v) => v.lang.startsWith('en')) ??
    null
  );
}

export function speakEnglish(
  text: string,
  rate = 1.0,
  onEnd?: () => void
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'en-US';
  utter.rate = rate;
  const voice = getEnUsVoice();
  if (voice) utter.voice = voice;
  utter.onend = () => onEnd?.();
  utter.onerror = () => onEnd?.();
  window.speechSynthesis.speak(utter);
}

export interface PronunciationDiffWord {
  word: string;
  matched: boolean;
}

export interface PronunciationResult {
  transcript: string;
  score: number;
  words: PronunciationDiffWord[];
}

export function evaluatePronunciation(target: string, spoken: string): PronunciationResult {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[.,!?;:'"()\-–—/]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const targetWords = norm(target).split(' ').filter(Boolean);
  const spokenWords = norm(spoken).split(' ').filter(Boolean);

  // LCS / DP alignment on words so missing or extra words are handled fairly
  const m = targetWords.length;
  const n = spokenWords.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (targetWords[i - 1] === spokenWords[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const matchedFlags = Array(m).fill(false);
  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    if (targetWords[i - 1] === spokenWords[j - 1]) {
      matchedFlags[i - 1] = true;
      i--;
      j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }

  const matchedCount = matchedFlags.filter(Boolean).length;
  const score = m === 0 ? 0 : Math.round((matchedCount / m) * 100);
  const words = targetWords.map((w, idx) => ({ word: w, matched: matchedFlags[idx] }));
  return { transcript: spoken, score, words };
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function recognizeOnce(
  onResult: (transcript: string) => void,
  onError: (errCode: string) => void
): () => void {
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) {
    onError('unsupported');
    return () => {};
  }
  const rec = new Ctor();
  rec.lang = 'en-US';
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  let done = false;
  rec.onresult = (ev) => {
    done = true;
    const text = ev.results?.[0]?.[0]?.transcript ?? '';
    onResult(text);
  };
  rec.onerror = (ev) => {
    done = true;
    onError(ev.error || 'error');
  };
  rec.onend = () => {
    if (!done) onError('no-speech');
  };
  try {
    rec.start();
  } catch {
    onError('start-failed');
  }
  return () => {
    try {
      rec.abort();
    } catch {
      // ignore
    }
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
}
