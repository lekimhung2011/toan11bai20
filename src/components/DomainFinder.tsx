import React, { useMemo, useState } from 'react';
import { Copy, Check, RotateCcw } from 'lucide-react';
import { compileExpression } from '../utils/mathParser';
import { MathFormula } from './MathText';

export type DomainFormKind = 'log' | 'ln' | 'exp' | 'sqrt';

interface DomainFinderProps {
  lang: 'vi' | 'en';
  allowFormSelector?: boolean;
  defaultExpr?: string;
}

interface IntervalSeg {
  start: number;
  end: number;
  openStart: boolean;
  openEnd: boolean;
}

function fmtBound(v: number): string {
  if (Math.abs(v - Math.round(v)) < 0.05) return String(Math.round(v));
  return Number(v.toFixed(2)).toString();
}

function analyzeDomain(
  exprStr: string,
  formKind: DomainFormKind
): {
  valid: boolean;
  error?: string;
  intervals: IntervalSeg[];
  excludedPoints: number[];
  latexDomain: string;
  latexCondition: string;
  sampleStatus: boolean[];
} {
  const compiled = compileExpression(exprStr);
  if (typeof compiled !== 'function') {
    return {
      valid: false,
      error: compiled.error,
      intervals: [],
      excludedPoints: [],
      latexDomain: '',
      latexCondition: '',
      sampleStatus: [],
    };
  }

  const checkOk = (x: number): boolean => {
    const res = compiled({ x });
    if (!res.ok) return false;
    if (formKind === 'log' || formKind === 'ln') return res.value > 1e-9;
    if (formKind === 'sqrt') return res.value >= -1e-9;
    return true; // exp: defined wherever f(x) is defined
  };

  // Sample densely across [-10, 10]
  const N = 2000;
  const minX = -10;
  const maxX = 10;
  const dx = (maxX - minX) / N;
  const pts: Array<{ x: number; ok: boolean }> = [];
  for (let i = 0; i <= N; i++) {
    const x = Number((minX + i * dx).toFixed(6));
    pts.push({ x, ok: checkOk(x) });
  }

  // Also check integer / half-integer points carefully for isolated zeros (e.g., |x+3| at x = -3)
  const excludedPoints: number[] = [];
  const rawIntervals: IntervalSeg[] = [];
  let inSeg = false;
  let segStart = minX;

  const refineBoundary = (a: number, b: number, aOk: boolean): number => {
    let lo = a;
    let hi = b;
    for (let iter = 0; iter < 24; iter++) {
      const mid = 0.5 * (lo + hi);
      if (checkOk(mid) === aOk) lo = mid;
      else hi = mid;
    }
    const val = 0.5 * (lo + hi);
    const nearestHalf = Math.round(val * 2) / 2;
    return Math.abs(val - nearestHalf) < 0.02 ? nearestHalf : Number(val.toFixed(2));
  };

  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.ok && !inSeg) {
      inSeg = true;
      segStart = i === 0 ? minX : refineBoundary(pts[i - 1].x, p.x, false);
    } else if (!p.ok && inSeg) {
      // Check if next sample is ok (isolated single-point hole like |x+3|=0 at x=-3)
      if (i + 1 < pts.length && pts[i + 1].ok) {
        const hole = p.x;
        const nearestInt = Math.round(hole * 2) / 2;
        excludedPoints.push(Math.abs(hole - nearestInt) < 0.02 ? nearestInt : Number(hole.toFixed(2)));
        continue;
      }
      inSeg = false;
      const segEnd = refineBoundary(pts[i - 1].x, p.x, true);
      rawIntervals.push({
        start: segStart,
        end: segEnd,
        openStart: segStart > minX && (formKind === 'log' || formKind === 'ln'),
        openEnd: segEnd < maxX && (formKind === 'log' || formKind === 'ln'),
      });
    }
  }
  if (inSeg) {
    rawIntervals.push({
      start: segStart,
      end: maxX,
      openStart: segStart > minX && (formKind === 'log' || formKind === 'ln'),
      openEnd: false,
    });
  }

  // Also detect exact integer holes if step jumped over a zero (like x = -3 in |x+3|)
  for (let k = -10; k <= 10; k += 0.5) {
    if (!checkOk(k) && checkOk(k - 0.05) && checkOk(k + 0.05)) {
      if (!excludedPoints.some((e) => Math.abs(e - k) < 0.02)) {
        excludedPoints.push(k);
      }
    }
  }
  excludedPoints.sort((a, b) => a - b);

  // Build LaTeX domain conclusion
  let latexDomain = '\\varnothing';
  if (rawIntervals.length === 1 && rawIntervals[0].start <= -9.9 && rawIntervals[0].end >= 9.9) {
    if (excludedPoints.length === 0) {
      latexDomain = 'D = \\mathbb{R}';
    } else {
      latexDomain = `D = \\mathbb{R} \\setminus \\{${excludedPoints.map(fmtBound).join('; ')}\\}`;
    }
  } else if (rawIntervals.length > 0) {
    const parts = rawIntervals.map((seg) => {
      const leftInf = seg.start <= -9.9;
      const rightInf = seg.end >= 9.9;
      const leftBr = leftInf ? '(' : seg.openStart ? '(' : '[';
      const rightBr = rightInf ? ')' : seg.openEnd ? ')' : ']';
      const leftTxt = leftInf ? '-\\infty' : fmtBound(seg.start);
      const rightTxt = rightInf ? '+\\infty' : fmtBound(seg.end);
      return `${leftBr}${leftTxt}; ${rightTxt}${rightBr}`;
    });
    latexDomain = `D = ${parts.join(' \\cup ')}`;
    if (excludedPoints.length > 0) {
      latexDomain += ` \\setminus \\{${excludedPoints.map(fmtBound).join('; ')}\\}`;
    }
  }

  const latexCondition =
    formKind === 'log' || formKind === 'ln'
      ? `f(x) > 0`
      : formKind === 'sqrt'
      ? `f(x) \\ge 0`
      : `f(x) \\in \\mathbb{R}`;

  // Coarse 41 samples for number line rendering
  const sampleStatus: boolean[] = [];
  for (let x = -10; x <= 10; x += 0.5) {
    sampleStatus.push(checkOk(x));
  }

  return {
    valid: true,
    intervals: rawIntervals,
    excludedPoints,
    latexDomain,
    latexCondition,
    sampleStatus,
  };
}

export const DomainFinder: React.FC<DomainFinderProps> = ({
  lang,
  allowFormSelector = false,
  defaultExpr = '|x+3|',
}) => {
  const [expr, setExpr] = useState(defaultExpr);
  const [formKind, setFormKind] = useState<DomainFormKind>('log');
  const [copied, setCopied] = useState(false);

  const analysis = useMemo(() => analyzeDomain(expr, formKind), [expr, formKind]);

  const handleCopy = () => {
    if (!analysis.latexDomain) return;
    navigator.clipboard?.writeText(analysis.latexDomain);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const toPct = (x: number) => ((x + 10) / 20) * 100;

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 p-3 sm:p-4">
      {allowFormSelector && (
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'log', label: 'y = log f(x)' },
              { id: 'ln', label: 'y = ln f(x)' },
              { id: 'exp', label: 'y = a^{f(x)}' },
              { id: 'sqrt', label: 'y = √f(x)' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFormKind(opt.id)}
              className={`px-3 py-1.5 min-h-[40px] rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                formKind === opt.id
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
        <label className="text-xs font-medium text-slate-600 dark:text-slate-300 shrink-0">
          f(x) =
        </label>
        <input
          type="text"
          value={expr}
          onChange={(e) => setExpr(e.target.value)}
          placeholder="|x+3|, 4-x^2, x-1"
          aria-label={lang === 'vi' ? 'Nhập biểu thức f(x)' : 'Enter expression f(x)'}
          className="flex-1 min-w-0 px-3 py-2 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm font-mono-tabular text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
        />
        <button
          type="button"
          onClick={() => {
            setExpr(defaultExpr);
            setFormKind('log');
          }}
          aria-label={lang === 'vi' ? 'Đặt lại' : 'Reset'}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'vi' ? 'Đặt lại' : 'Reset'}</span>
        </button>
      </div>

      {/* Sample preset buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {lang === 'vi' ? 'Mẫu nhanh:' : 'Presets:'}
        </span>
        <button
          type="button"
          onClick={() => {
            setFormKind('log');
            setExpr('|x+3|');
          }}
          className="px-2.5 py-1.5 min-h-[36px] rounded-md text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40"
        >
          {lang === 'vi' ? 'Bài 6.17a: |x+3|' : 'Ex 6.17a: |x+3|'}
        </button>
        <button
          type="button"
          onClick={() => {
            setFormKind('ln');
            setExpr('4-x^2');
          }}
          className="px-2.5 py-1.5 min-h-[36px] rounded-md text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40"
        >
          {lang === 'vi' ? 'Bài 6.17b: 4−x²' : 'Ex 6.17b: 4−x²'}
        </button>
        <button
          type="button"
          onClick={() => {
            setFormKind('ln');
            setExpr('x-1');
          }}
          className="px-2.5 py-1.5 min-h-[36px] rounded-md text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40"
        >
          x − 1
        </button>
      </div>

      {!analysis.valid ? (
        <div className="text-xs text-red-600 dark:text-red-400 font-medium">
          {lang === 'vi' ? 'Biểu thức chưa hợp lệ: ' : 'Invalid expression: '}
          {analysis.error}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Number line [-10; 10] */}
          <div className="pt-2 pb-1">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">
              {lang === 'vi'
                ? 'Trục số quét trên [−10; 10] (xanh: xác định · rỗng/✗: loại):'
                : 'Number line scan on [−10; 10] (green: defined · hollow/✗: excluded):'}
            </div>
            <div className="relative h-10 select-none px-2">
              <svg viewBox="0 0 420 44" className="w-full h-10 overflow-visible">
                {/* Base axis */}
                <line x1="10" y1="18" x2="410" y2="18" stroke="currentColor" className="text-slate-300 dark:text-slate-600" strokeWidth="2" />
                {/* Valid intervals */}
                {analysis.intervals.map((seg, idx) => {
                  const x1 = 10 + (toPct(seg.start) / 100) * 400;
                  const x2 = 10 + (toPct(seg.end) / 100) * 400;
                  return (
                    <g key={idx}>
                      <line x1={x1} y1="18" x2={x2} y2="18" stroke="#059669" strokeWidth="5" strokeLinecap="round" />
                      {seg.start > -9.9 && (
                        <circle
                          cx={x1}
                          cy="18"
                          r="4.5"
                          fill={seg.openStart ? '#ffffff' : '#059669'}
                          stroke="#059669"
                          strokeWidth="2"
                        />
                      )}
                      {seg.end < 9.9 && (
                        <circle
                          cx={x2}
                          cy="18"
                          r="4.5"
                          fill={seg.openEnd ? '#ffffff' : '#059669'}
                          stroke="#059669"
                          strokeWidth="2"
                        />
                      )}
                    </g>
                  );
                })}
                {/* Excluded holes */}
                {analysis.excludedPoints.map((pt, idx) => {
                  const cx = 10 + (toPct(pt) / 100) * 400;
                  return (
                    <g key={`ex-${idx}`}>
                      <circle cx={cx} cy="18" r="5" fill="#ffffff" stroke="#dc2626" strokeWidth="2" />
                      <text x={cx} y="10" textAnchor="middle" fontSize="9" fill="#dc2626" fontWeight="bold">
                        ×
                      </text>
                    </g>
                  );
                })}
                {/* Tick marks */}
                {[-10, -5, -3, -2, 0, 1, 2, 5, 10].map((tick) => {
                  const tx = 10 + (toPct(tick) / 100) * 400;
                  return (
                    <g key={tick}>
                      <line x1={tx} y1="14" x2={tx} y2="22" stroke="currentColor" className="text-slate-400 dark:text-slate-500" strokeWidth="1" />
                      <text
                        x={tx}
                        y="36"
                        textAnchor="middle"
                        fontSize="10"
                        className="fill-slate-500 dark:fill-slate-400 font-mono-tabular"
                      >
                        {tick}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2.5">
            <div className="text-sm leading-[1.8]">
              <span className="text-xs text-slate-500 dark:text-slate-400 mr-2">
                {lang === 'vi' ? 'Điều kiện:' : 'Condition:'}{' '}
                <MathFormula tex={analysis.latexCondition} />
              </span>
              <span className="mx-1 text-slate-300 dark:text-slate-600">·</span>
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                <MathFormula tex={analysis.latexDomain} />
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-md border border-slate-200 dark:border-slate-600 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? (lang === 'vi' ? 'Đã chép' : 'Copied') : (lang === 'vi' ? 'Chép công thức' : 'Copy LaTeX')}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
