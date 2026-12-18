import React, { useMemo, useState } from 'react';
import { RotateCcw, Check, X } from 'lucide-react';
import { MathFormula, RichText } from './MathText';
import { DomainFinder } from './DomainFinder';
import { formatNiceNumber } from '../utils/mathParser';
import { SGK_ITEMS } from '../data/lessonData';

const r = String.raw;

interface CanvasProps {
  lang: 'vi' | 'en';
}

function fmtNum(val: number, decimals: number, lang: 'vi' | 'en'): string {
  const s = val.toFixed(decimals);
  return lang === 'vi' ? s.replace('.', '{,}') : s;
}

function fmtPlain(val: number, decimals: number, lang: 'vi' | 'en'): string {
  const s = val.toFixed(decimals);
  return lang === 'vi' ? s.replace('.', ',') : s;
}

// ---------------------------------------------------------------------------
// 1. GROWTH CANVAS (Mở đầu – Tăng trưởng mũ, tr.16)
// ---------------------------------------------------------------------------
export const GrowthCanvas: React.FC<CanvasProps & { compact?: boolean }> = ({ lang, compact = false }) => {
  const [P, setP] = useState(97.34);
  const [rPct, setRPct] = useState(0.91);
  const [t, setT] = useState(30);

  const r = rPct / 100;
  const A = P * Math.exp(r * t);
  const year = 2020 + t;
  const isDecay = r < 0;

  const w = 360;
  const h = 210;
  const padL = 44;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const iw = w - padL - padR;
  const ih = h - padT - padB;

  const { minY, maxY, pathD, selX, selY } = useMemo(() => {
    const vals: number[] = [];
    for (let k = 0; k <= 60; k++) {
      vals.push(P * Math.exp(r * k));
    }
    const lo = Math.min(...vals, P * 0.5, 0);
    const hi = Math.max(...vals, P * 1.2, 10);
    const span = Math.max(1, hi - lo);
    const toX = (tk: number) => padL + (tk / 60) * iw;
    const toY = (v: number) => padT + ((hi - v) / span) * ih;

    const d = vals
      .map((v, k) => `${k === 0 ? 'M' : 'L'}${toX(k).toFixed(1)},${toY(v).toFixed(1)}`)
      .join(' ');
    return {
      minY: lo,
      maxY: hi,
      pathD: d,
      selX: toX(t),
      selY: toY(A),
    };
  }, [P, r, t, A, iw, ih]);

  const handleReset = () => {
    setP(97.34);
    setRPct(0.91);
    setT(30);
  };

  const handleSvgSelect = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.buttons === 0 && e.type === 'pointermove') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * w;
    const clamped = Math.max(padL, Math.min(w - padR, sx));
    const nextT = Math.round(((clamped - padL) / iw) * 60);
    setT(Math.max(0, Math.min(60, nextT)));
  };

  const latexSubs = `A = ${fmtNum(P, 2, lang)} \\cdot e^{${fmtNum(r, 4, lang)} \\cdot ${t}} \\approx ${fmtNum(A, 2, lang)}`;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 p-3 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          {isDecay
            ? lang === 'vi'
              ? 'Mô hình phân rã (r < 0)'
              : 'Decay model (r < 0)'
            : lang === 'vi'
            ? 'Mô phỏng tăng trưởng dân số (2020–2080)'
            : 'Population growth simulator (2020–2080)'}
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'vi' ? 'Đặt lại' : 'Reset'}</span>
        </button>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-600 dark:text-slate-300 font-medium">
              {lang === 'vi' ? 'Mốc P (triệu)' : 'Base P (M)'}
            </span>
            <input
              type="number"
              step="0.01"
              min="1"
              max="500"
              value={P}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (Number.isFinite(v) && v > 0) setP(Math.min(500, v));
              }}
              aria-label="Base value P"
              className="w-20 px-2 py-1 text-right text-xs font-mono-tabular rounded border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900"
            />
          </div>
          <input
            type="range"
            min={10}
            max={200}
            step={0.5}
            value={P}
            onChange={(e) => setP(parseFloat(e.target.value))}
            className="w-full accent-sky-600"
          />
        </div>

        <div className="rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-600 dark:text-slate-300 font-medium">
              {lang === 'vi' ? 'Tỉ lệ r (%)' : 'Rate r (%)'}
            </span>
            <span className={`font-mono-tabular font-semibold ${isDecay ? 'text-amber-600 dark:text-amber-400' : 'text-sky-700 dark:text-sky-400'}`}>
              {fmtPlain(rPct, 2, lang)}%
            </span>
          </div>
          <input
            type="range"
            min={-3}
            max={3}
            step={0.01}
            value={rPct}
            onChange={(e) => setRPct(parseFloat(e.target.value))}
            className="w-full accent-sky-600"
          />
        </div>

        <div className="rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-600 dark:text-slate-300 font-medium">
              {lang === 'vi' ? 'Số năm t' : 'Years t'}
            </span>
            <span className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-100">
              {t} ({lang === 'vi' ? `năm ${year}` : `year ${year}`})
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={60}
            step={1}
            value={t}
            onChange={(e) => setT(parseInt(e.target.value, 10))}
            className="w-full accent-sky-600"
          />
        </div>
      </div>

      {/* KaTeX readout */}
      <div className="rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm">
        <MathFormula tex={latexSubs} display />
        <div className="text-xs text-center text-slate-600 dark:text-slate-300">
          {lang === 'vi'
            ? `Năm ${year}: khoảng ${fmtPlain(A, 2, lang)} triệu người`
            : `Year ${year}: about ${fmtPlain(A, 2, lang)} million people`}
          {isDecay && (
            <span className="ml-2 font-semibold text-amber-700 dark:text-amber-400">
              · {lang === 'vi' ? 'Đang phân rã' : 'Decaying'}
            </span>
          )}
        </div>
      </div>

      {/* Line chart */}
      <div className="w-full max-w-[440px] mx-auto">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          onPointerDown={handleSvgSelect}
          onPointerMove={handleSvgSelect}
          className="w-full h-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 touch-none cursor-pointer"
        >
          {/* Horizontal guides */}
          {[0, 0.25, 0.5, 0.75, 1].map((f) => {
            const yPos = padT + f * ih;
            const v = maxY - f * (maxY - minY);
            return (
              <g key={f}>
                <line x1={padL} y1={yPos} x2={w - padR} y2={yPos} stroke="currentColor" className="text-slate-100 dark:text-slate-800" strokeWidth="1" />
                <text x={padL - 6} y={yPos + 3} textAnchor="end" fontSize="9.5" className="fill-slate-400 font-mono-tabular">
                  {Math.round(v)}
                </text>
              </g>
            );
          })}
          {/* Year ticks */}
          {[0, 15, 30, 45, 60].map((tk) => {
            const xPos = padL + (tk / 60) * iw;
            return (
              <g key={tk}>
                <line x1={xPos} y1={padT} x2={xPos} y2={h - padB} stroke="currentColor" className="text-slate-100 dark:text-slate-800" strokeWidth="1" />
                <text x={xPos} y={h - 10} textAnchor="middle" fontSize="9.5" className="fill-slate-500 dark:fill-slate-400 font-mono-tabular">
                  {2020 + tk}
                </text>
              </g>
            );
          })}
          {/* Curve */}
          <path
            d={pathD}
            fill="none"
            stroke={isDecay ? '#d97706' : '#0284c7'}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Selected point */}
          <line x1={selX} y1={selY} x2={selX} y2={h - padB} stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1" />
          <circle cx={selX} cy={selY} r="5" fill={isDecay ? '#d97706' : '#0284c7'} stroke="#ffffff" strokeWidth="1.5" />
          <text
            x={Math.min(w - 58, Math.max(padL + 4, selX - 24))}
            y={Math.max(padT + 12, selY - 10)}
            fontSize="10"
            fontWeight="600"
            className="fill-slate-800 dark:fill-slate-100 font-mono-tabular"
          >
            {fmtPlain(A, 2, lang)}
          </text>
        </svg>
      </div>

      {!compact && (
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {lang === 'vi'
            ? 'Kéo các thanh trượt hoặc chạm lên đường biểu diễn để thay đổi năm mốc, tỉ lệ r và số năm t. Khi r < 0, đường cong đi xuống (mô hình phân rã).'
            : 'Drag the sliders or tap the curve to vary base P, rate r, and years t. When r < 0, the curve goes down (decay model).'}
        </p>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 2. EXPONENTIAL FUNCTION CANVAS (Mục 1 – Hàm số mũ, tr.16–17)
// ---------------------------------------------------------------------------
const EXP_DRILL_ITEMS = [
  { tex: r`y = (\sqrt{2})^x`, isExp: true, baseOptions: [r`\sqrt{2}`, r`2`, r`x`], correctBaseIdx: 0, sgkKey: 'a' },
  { tex: r`y = 2^{-x}`, isExp: true, baseOptions: [r`\dfrac{1}{2}`, r`2`, r`-2`], correctBaseIdx: 0, sgkKey: 'b' },
  { tex: r`y = 8^{\frac{x}{3}}`, isExp: true, baseOptions: [r`2`, r`8`, r`\dfrac{1}{3}`], correctBaseIdx: 0, sgkKey: 'c' },
  { tex: r`y = x^{-2}`, isExp: false, baseOptions: [], correctBaseIdx: -1, sgkKey: 'd' },
  { tex: r`y = 3^x`, isExp: true, baseOptions: [r`3`, r`\dfrac{1}{3}`, r`x`], correctBaseIdx: 0, sgkKey: 'extra1' },
  { tex: r`y = \left(\dfrac{1}{3}\right)^x`, isExp: true, baseOptions: [r`\dfrac{1}{3}`, r`3`, r`-3`], correctBaseIdx: 0, sgkKey: 'extra2' },
  { tex: r`y = x^2`, isExp: false, baseOptions: [], correctBaseIdx: -1, sgkKey: 'extra3' },
];

export const ExpFnCanvas: React.FC<CanvasProps> = ({ lang }) => {
  const [a, setA] = useState(2);
  const [compareInv, setCompareInv] = useState(false);

  // Drill state
  const [drillIdx, setDrillIdx] = useState(0);
  const [chosenType, setChosenType] = useState<boolean | null>(null);
  const [chosenBase, setChosenBase] = useState<number | null>(null);

  const handleBaseSlider = (rawVal: number) => {
    let next = Math.round(rawVal * 10) / 10;
    if (Math.abs(next - 1) < 0.05) {
      next = next >= a ? 1.1 : 0.9;
    }
    setA(Math.max(0.1, Math.min(5, next)));
  };

  const size = 320;
  const pad = 32;
  const iw = size - pad * 2;
  const ih = size - pad * 2;
  const xMin = -4;
  const xMax = 4;
  const yMin = -2;
  const yMax = 8;

  const toX = (x: number) => pad + ((x - xMin) / (xMax - xMin)) * iw;
  const toY = (y: number) => pad + ((yMax - y) / (yMax - yMin)) * ih;

  const buildCurvePath = (baseVal: number) => {
    const pts: string[] = [];
    for (let i = 0; i <= 200; i++) {
      const x = xMin + (i / 200) * (xMax - xMin);
      const y = Math.pow(baseVal, x);
      if (y > yMax + 0.5) continue;
      const sy = toY(Math.min(yMax, y));
      pts.push(`${pts.length === 0 ? 'M' : 'L'}${toX(x).toFixed(1)},${sy.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  const mainPath = useMemo(() => buildCurvePath(a), [a]);
  const invPath = useMemo(() => (compareInv ? buildCurvePath(1 / a) : ''), [a, compareInv]);

  const xValues = [-3, -2, -1, 0, 1, 2, 3];
  const ch1Item = SGK_ITEMS.find((it) => it.id === 'ch1');
  const currentDrill = EXP_DRILL_ITEMS[drillIdx];

  const getDrillFeedback = () => {
    if (chosenType === null) return null;
    const isCorrectType = chosenType === currentDrill.isExp;
    if (!isCorrectType) {
      return {
        ok: false,
        msg:
          lang === 'vi'
            ? 'Chưa đúng! Kiểm tra xem biến x có nằm ở SỐ MŨ và cơ số có phải hằng số dương khác 1 không.'
            : 'Not quite! Check if the variable x is in the EXPONENT and the base is a positive constant ≠ 1.',
      };
    }
    if (currentDrill.isExp && chosenBase === null) {
      return {
        ok: null,
        msg: lang === 'vi' ? 'Đúng rồi! Hãy chọn tiếp cơ số a:' : 'Correct! Now pick the base a:',
      };
    }
    if (currentDrill.isExp && chosenBase !== currentDrill.correctBaseIdx) {
      return {
        ok: false,
        msg:
          lang === 'vi'
            ? 'Đúng là hàm số mũ, nhưng cơ số chưa chính xác. Thử biến đổi về dạng a^x!'
            : 'Yes it is exponential, but the base is not right yet. Rewrite it in the form a^x!',
      };
    }
    // Correct! Show short explanation from ch1 if applicable
    let extraNote = '';
    if (ch1Item) {
      const lines = ch1Item.solution[lang].split('\n');
      const matchedLine = lines.find((l) => l.startsWith(`${currentDrill.sgkKey})`));
      if (matchedLine) extraNote = matchedLine;
    }
    if (!extraNote) {
      extraNote = currentDrill.isExp
        ? lang === 'vi'
          ? `Chính xác! Đây là hàm số mũ cơ số ${currentDrill.baseOptions[0]}.`
          : `Correct! This is an exponential function with base ${currentDrill.baseOptions[0]}.`
        : lang === 'vi'
        ? 'Chính xác! Đây là hàm số luỹ thừa (biến x ở cơ số), không phải hàm số mũ.'
        : 'Correct! This is a power function (x is in the base), not exponential.';
    }
    return { ok: true, msg: extraNote };
  };

  const feedback = getDrillFeedback();
  const yAxisX = toX(0);
  const xAxisY = toY(0);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 p-3 sm:p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          {lang === 'vi' ? 'Khám phá đồ thị hàm số mũ y = a^x' : 'Explore the exponential graph y = a^x'}
        </div>
        <button
          type="button"
          onClick={() => {
            setA(2);
            setCompareInv(false);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'vi' ? 'Đặt lại' : 'Reset'}</span>
        </button>
      </div>

      {/* Base slider & compare toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-3">
        <div className="flex-1 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {lang === 'vi' ? 'Cơ số a (0 < a ≠ 1)' : 'Base a (0 < a ≠ 1)'}
            </span>
            <span className="font-mono-tabular font-bold text-sky-700 dark:text-sky-400">
              a = {fmtPlain(a, 1, lang)}
            </span>
          </div>
          <input
            type="range"
            min={0.1}
            max={5}
            step={0.1}
            value={a}
            onChange={(e) => handleBaseSlider(parseFloat(e.target.value))}
            aria-label="Base a"
            className="w-full accent-sky-600"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
          <input
            type="checkbox"
            checked={compareInv}
            onChange={(e) => setCompareInv(e.target.checked)}
            className="w-4 h-4 accent-amber-600"
          />
          <span>
            {lang === 'vi' ? 'So sánh với y = (1/a)^x' : 'Compare with y = (1/a)^x'}
          </span>
        </label>
      </div>

      {/* Graph + Conclusion split */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
        <div className="w-full max-w-[340px] mx-auto">
          <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-auto aspect-square rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
            {/* Shaded half-plane below x-axis */}
            <rect
              x={pad}
              y={xAxisY}
              width={iw}
              height={size - pad - xAxisY}
              fill="rgba(148, 163, 184, 0.14)"
            />
            <text
              x={pad + 8}
              y={size - pad - 8}
              fontSize="9"
              className="fill-slate-400 dark:fill-slate-500"
            >
              {lang === 'vi' ? 'y ≤ 0 (đồ thị không đi vào)' : 'y ≤ 0 (graph stays above)'}
            </text>

            {/* Grid */}
            {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((x) => (
              <line key={`gx-${x}`} x1={toX(x)} y1={pad} x2={toX(x)} y2={size - pad} stroke="currentColor" className="text-slate-100 dark:text-slate-800" strokeWidth="1" />
            ))}
            {[-2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8].map((y) => (
              <line key={`gy-${y}`} x1={pad} y1={toY(y)} x2={size - pad} y2={toY(y)} stroke="currentColor" className="text-slate-100 dark:text-slate-800" strokeWidth="1" />
            ))}

            {/* Axes */}
            <line x1={pad} y1={xAxisY} x2={size - pad + 6} y2={xAxisY} stroke="currentColor" className="text-slate-500" strokeWidth="1.5" />
            <line x1={yAxisX} y1={size - pad} x2={yAxisX} y2={pad - 6} stroke="currentColor" className="text-slate-500" strokeWidth="1.5" />
            <text x={size - pad + 8} y={xAxisY + 4} fontSize="10" fontStyle="italic" className="fill-slate-600 dark:fill-slate-300">x</text>
            <text x={yAxisX + 5} y={pad - 4} fontSize="10" fontStyle="italic" className="fill-slate-600 dark:fill-slate-300">y</text>

            {/* Tick numbers */}
            {[-3, -2, -1, 1, 2, 3].map((x) => (
              <text key={`tx-${x}`} x={toX(x)} y={xAxisY + 12} textAnchor="middle" fontSize="9" className="fill-slate-500 font-mono-tabular">{x}</text>
            ))}
            {[1, 2, 4, 6, 8].map((y) => (
              <text key={`ty-${y}`} x={yAxisX - 6} y={toY(y) + 3} textAnchor="end" fontSize="9" className="fill-slate-500 font-mono-tabular">{y}</text>
            ))}

            {/* Inv curve */}
            {compareInv && invPath && (
              <path d={invPath} fill="none" stroke="#d97706" strokeWidth="2" strokeDasharray="5 4" />
            )}

            {/* Main curve */}
            <path d={mainPath} fill="none" stroke="#0284c7" strokeWidth="2.5" strokeLinecap="round" />

            {/* Points (0; 1) and (1; a) */}
            <circle cx={toX(0)} cy={toY(1)} r="4" fill="#0284c7" stroke="#fff" strokeWidth="1.5" />
            <text x={toX(0) + 6} y={toY(1) - 5} fontSize="9.5" fontWeight="600" className="fill-slate-800 dark:fill-slate-100 font-mono-tabular">
              (0; 1)
            </text>

            {a <= yMax && (
              <g>
                <line x1={toX(1)} y1={toY(a)} x2={toX(1)} y2={xAxisY} stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1" />
                <line x1={toX(1)} y1={toY(a)} x2={yAxisX} y2={toY(a)} stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1" />
                <circle cx={toX(1)} cy={toY(a)} r="4" fill="#059669" stroke="#fff" strokeWidth="1.5" />
                <text x={toX(1) + 6} y={toY(a) - 4} fontSize="9.5" fontWeight="600" className="fill-emerald-700 dark:fill-emerald-400 font-mono-tabular">
                  (1; {fmtPlain(a, 1, lang)})
                </text>
              </g>
            )}
          </svg>
        </div>

        {/* Conclusion + Value Cards */}
        <div className="space-y-3">
          <div className="rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 space-y-1.5 text-sm leading-[1.8]">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {lang === 'vi' ? 'Kết luận tính chất' : 'Properties summary'}
            </div>
            <div>
              <MathFormula
                tex={`y = (${fmtNum(a, 1, lang)})^x`}
              />
              <span className="mx-1.5 text-slate-400">·</span>
              <span className={`font-semibold ${a > 1 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                {a > 1
                  ? lang === 'vi'
                    ? 'Đồng biến trên ℝ'
                    : 'Increasing on ℝ'
                  : lang === 'vi'
                  ? 'Nghịch biến trên ℝ'
                  : 'Decreasing on ℝ'}
              </span>
            </div>
            <div>
              {lang === 'vi' ? 'Tập xác định: ' : 'Domain: '}
              <MathFormula tex={r`D = \mathbb{R}`} />
              <span className="mx-2 text-slate-300 dark:text-slate-600">|</span>
              {lang === 'vi' ? 'Tập giá trị: ' : 'Range: '}
              <MathFormula tex={r`(0; +\infty)`} />
            </div>
            {compareInv && (
              <div className="text-xs text-amber-700 dark:text-amber-400">
                {lang === 'vi'
                  ? 'Đường nét đứt y = (1/a)^x đối xứng với y = a^x qua trục tung Oy.'
                  : 'Dashed y = (1/a)^x is symmetric to y = a^x across the y-axis.'}
              </div>
            )}
          </div>

          {/* Value cards (NO table!) */}
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {lang === 'vi' ? 'Danh sách thẻ giá trị:' : 'Value cards:'}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {xValues.map((xv) => {
                const yv = Math.pow(a, xv);
                return (
                  <div
                    key={xv}
                    className="rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-mono-tabular flex items-center justify-between gap-1"
                  >
                    <span className="text-slate-500 dark:text-slate-400">x={xv}</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {yv >= 100 ? yv.toFixed(0) : yv < 0.01 ? yv.toFixed(3) : Number(yv.toFixed(2))}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Recognition mini-quiz ("Đây có phải hàm số mũ?") */}
      <div className="rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            {lang === 'vi' ? 'Đây có phải hàm số mũ?' : 'Is this an exponential function?'} ({drillIdx + 1}/{EXP_DRILL_ITEMS.length})
          </span>
          <div className="flex gap-1.5">
            {EXP_DRILL_ITEMS.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setDrillIdx(idx);
                  setChosenType(null);
                  setChosenBase(null);
                }}
                className={`w-7 h-7 rounded-md text-xs font-mono-tabular border ${
                  idx === drillIdx
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>
        </div>

        <div className="py-1 text-base leading-[1.8]">
          <MathFormula tex={currentDrill.tex} />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setChosenType(true);
              setChosenBase(null);
            }}
            className={`px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium border transition-colors ${
              chosenType === true
                ? 'bg-sky-600 text-white border-sky-600'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            {lang === 'vi' ? 'Là hàm số mũ' : 'Exponential function'}
          </button>
          <button
            type="button"
            onClick={() => {
              setChosenType(false);
              setChosenBase(null);
            }}
            className={`px-3 py-2 min-h-[40px] rounded-lg text-xs font-medium border transition-colors ${
              chosenType === false
                ? 'bg-sky-600 text-white border-sky-600'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            {lang === 'vi' ? 'Không phải' : 'Not exponential'}
          </button>
        </div>

        {chosenType === true && currentDrill.isExp && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs text-slate-600 dark:text-slate-300">
              {lang === 'vi' ? 'Chọn cơ số:' : 'Select base:'}
            </span>
            {currentDrill.baseOptions.map((bTex, bIdx) => (
              <button
                key={bIdx}
                type="button"
                onClick={() => setChosenBase(bIdx)}
                className={`px-3 py-1.5 min-h-[38px] rounded-lg border text-sm ${
                  chosenBase === bIdx
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                }`}
              >
                <MathFormula tex={bTex} />
              </button>
            ))}
          </div>
        )}

        {feedback && (
          <div
            className={`flex items-start gap-2 rounded-lg px-3 py-2 text-xs leading-[1.7] ${
              feedback.ok === true
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                : feedback.ok === false
                ? 'bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-800'
                : 'bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-800'
            }`}
          >
            {feedback.ok === true && <Check className="w-4 h-4 shrink-0 mt-0.5" />}
            {feedback.ok === false && <X className="w-4 h-4 shrink-0 mt-0.5" />}
            <RichText text={feedback.msg} />
          </div>
        )}
      </div>

      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
        {lang === 'vi'
          ? 'Thử trượt cơ số a qua lại giữa khoảng (0; 1) và (1; +∞) để quan sát sự đổi chiều đồng biến/nghịch biến; đồ thị luôn nằm phía trên trục hoành.'
          : 'Slide base a between (0; 1) and (1; +∞) to see monotonicity flip; the graph always stays above the x-axis.'}
      </p>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. LOGARITHMIC FUNCTION CANVAS (Mục 2 – Hàm số lôgarit, tr.18–19)
// ---------------------------------------------------------------------------
const LOG_DRILL_ITEMS = [
  { tex: r`y = \log_{\sqrt{3}} x`, isLog: true, baseOptions: [r`\sqrt{3}`, r`3`, r`x`], correctBaseIdx: 0, sgkKey: 'a' },
  { tex: r`y = \log_{2^{-2}} x`, isLog: true, baseOptions: [r`\dfrac{1}{4}`, r`-4`, r`2`], correctBaseIdx: 0, sgkKey: 'b' },
  { tex: r`y = \log_x 2`, isLog: false, baseOptions: [], correctBaseIdx: -1, sgkKey: 'c' },
  { tex: r`y = \log_{\frac{1}{x}} 5`, isLog: false, baseOptions: [], correctBaseIdx: -1, sgkKey: 'd' },
];

export const LogFnCanvas: React.FC<CanvasProps> = ({ lang }) => {
  const [a, setA] = useState(2);
  const [showReflection, setShowReflection] = useState(false);

  const [drillIdx, setDrillIdx] = useState(0);
  const [chosenType, setChosenType] = useState<boolean | null>(null);
  const [chosenBase, setChosenBase] = useState<number | null>(null);

  const handleBaseSlider = (rawVal: number) => {
    let next = Math.round(rawVal * 10) / 10;
    if (Math.abs(next - 1) < 0.05) {
      next = next >= a ? 1.1 : 0.9;
    }
    setA(Math.max(0.1, Math.min(5, next)));
  };

  const size = 320;
  const pad = 32;
  const iw = size - pad * 2;
  const ih = size - pad * 2;
  const xMin = -3;
  const xMax = 10;
  const yMin = -4;
  const yMax = 5;

  const toX = (x: number) => pad + ((x - xMin) / (xMax - xMin)) * iw;
  const toY = (y: number) => pad + ((yMax - y) / (yMax - yMin)) * ih;

  const logPath = useMemo(() => {
    const pts: string[] = [];
    const lnA = Math.log(a);
    for (let i = 0; i <= 260; i++) {
      const x = 0.01 + (i / 260) * (xMax - 0.01);
      const y = Math.log(x) / lnA;
      if (y < yMin - 0.2 || y > yMax + 0.2) continue;
      pts.push(`${pts.length === 0 ? 'M' : 'L'}${toX(x).toFixed(1)},${toY(Math.max(yMin, Math.min(yMax, y))).toFixed(1)}`);
    }
    return pts.join(' ');
  }, [a]);

  const expPath = useMemo(() => {
    if (!showReflection) return '';
    const pts: string[] = [];
    for (let i = 0; i <= 200; i++) {
      const x = xMin + (i / 200) * (xMax - xMin);
      const y = Math.pow(a, x);
      if (y < yMin - 0.2 || y > yMax + 0.2) continue;
      pts.push(`${pts.length === 0 ? 'M' : 'L'}${toX(x).toFixed(1)},${toY(Math.min(yMax, y)).toFixed(1)}`);
    }
    return pts.join(' ');
  }, [a, showReflection]);

  const ch2Item = SGK_ITEMS.find((it) => it.id === 'ch2');
  const currentDrill = LOG_DRILL_ITEMS[drillIdx];

  const getDrillFeedback = () => {
    if (chosenType === null) return null;
    if (chosenType !== currentDrill.isLog) {
      return {
        ok: false,
        msg:
          lang === 'vi'
            ? 'Chưa đúng! Hàm số lôgarit có cơ số là hằng số dương khác 1 và biến x nằm bên trong dấu lôgarit.'
            : 'Not quite! A logarithmic function has a positive constant base ≠ 1 and variable x inside the log.',
      };
    }
    if (currentDrill.isLog && chosenBase === null) {
      return {
        ok: null,
        msg: lang === 'vi' ? 'Đúng rồi! Chọn tiếp cơ số a:' : 'Correct! Select base a:',
      };
    }
    if (currentDrill.isLog && chosenBase !== currentDrill.correctBaseIdx) {
      return {
        ok: false,
        msg: lang === 'vi' ? 'Cơ số chưa đúng, hãy tính lại giá trị cơ số.' : 'Base is not right yet, recalculate the base.',
      };
    }
    const line = ch2Item?.solution[lang].split('\n').find((l) => l.startsWith(`${currentDrill.sgkKey})`));
    return { ok: true, msg: line || (lang === 'vi' ? 'Chính xác!' : 'Correct!') };
  };

  const feedback = getDrillFeedback();
  const yAxisX = toX(0);
  const xAxisY = toY(0);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 p-3 sm:p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          {lang === 'vi' ? 'Khám phá đồ thị hàm số lôgarit y = log_a x' : 'Explore the logarithmic graph y = log_a x'}
        </div>
        <button
          type="button"
          onClick={() => {
            setA(2);
            setShowReflection(false);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{lang === 'vi' ? 'Đặt lại' : 'Reset'}</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-3">
        <div className="flex-1 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {lang === 'vi' ? 'Cơ số a (0 < a ≠ 1)' : 'Base a (0 < a ≠ 1)'}
            </span>
            <span className="font-mono-tabular font-bold text-sky-700 dark:text-sky-400">
              a = {fmtPlain(a, 1, lang)}
            </span>
          </div>
          <input
            type="range"
            min={0.1}
            max={5}
            step={0.1}
            value={a}
            onChange={(e) => handleBaseSlider(parseFloat(e.target.value))}
            aria-label="Log base a"
            className="w-full accent-sky-600"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
          <input
            type="checkbox"
            checked={showReflection}
            onChange={(e) => setShowReflection(e.target.checked)}
            className="w-4 h-4 accent-emerald-600"
          />
          <span>
            {lang === 'vi'
              ? 'Mở rộng: Vẽ cùng y = a^x và y = x'
              : 'Extension: Plot y = a^x & y = x'}
          </span>
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
        <div className="w-full max-w-[340px] mx-auto">
          <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-auto aspect-square rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
            {/* Shaded half-plane left of y-axis */}
            <rect
              x={pad}
              y={pad}
              width={yAxisX - pad}
              height={ih}
              fill="rgba(148, 163, 184, 0.14)"
            />
            <text
              x={pad + 5}
              y={pad + 14}
              fontSize="8.5"
              className="fill-slate-400 dark:fill-slate-500"
            >
              x ≤ 0
            </text>

            {/* Grid */}
            {[-2, 0, 2, 4, 6, 8, 10].map((x) => (
              <line key={`gx-${x}`} x1={toX(x)} y1={pad} x2={toX(x)} y2={size - pad} stroke="currentColor" className="text-slate-100 dark:text-slate-800" strokeWidth="1" />
            ))}
            {[-4, -2, 0, 2, 4].map((y) => (
              <line key={`gy-${y}`} x1={pad} y1={toY(y)} x2={size - pad} y2={toY(y)} stroke="currentColor" className="text-slate-100 dark:text-slate-800" strokeWidth="1" />
            ))}

            {/* Axes */}
            <line x1={pad} y1={xAxisY} x2={size - pad + 6} y2={xAxisY} stroke="currentColor" className="text-slate-500" strokeWidth="1.5" />
            <line x1={yAxisX} y1={size - pad} x2={yAxisX} y2={pad - 6} stroke="currentColor" className="text-slate-500" strokeWidth="1.5" />
            <text x={size - pad + 8} y={xAxisY + 4} fontSize="10" fontStyle="italic" className="fill-slate-600 dark:fill-slate-300">x</text>
            <text x={yAxisX + 5} y={pad - 4} fontSize="10" fontStyle="italic" className="fill-slate-600 dark:fill-slate-300">y</text>

            {[1, 2, 4, 6, 8, 10].map((x) => (
              <text key={`tx-${x}`} x={toX(x)} y={xAxisY + 12} textAnchor="middle" fontSize="9" className="fill-slate-500 font-mono-tabular">{x}</text>
            ))}
            {[-3, -2, -1, 1, 2, 3, 4].map((y) => (
              <text key={`ty-${y}`} x={yAxisX - 6} y={toY(y) + 3} textAnchor="end" fontSize="9" className="fill-slate-500 font-mono-tabular">{y}</text>
            ))}

            {/* Symmetry line y = x & exp curve */}
            {showReflection && (
              <g>
                <line
                  x1={toX(-3)}
                  y1={toY(-3)}
                  x2={toX(5)}
                  y2={toY(5)}
                  stroke="#94a3b8"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                <path d={expPath} fill="none" stroke="#059669" strokeWidth="2" />
              </g>
            )}

            {/* Main log curve */}
            <path d={logPath} fill="none" stroke="#0284c7" strokeWidth="2.5" strokeLinecap="round" />

            {/* Points (1; 0) and (a; 1) */}
            <circle cx={toX(1)} cy={toY(0)} r="4" fill="#0284c7" stroke="#fff" strokeWidth="1.5" />
            <text x={toX(1) + 4} y={toY(0) - 6} fontSize="9.5" fontWeight="600" className="fill-slate-800 dark:fill-slate-100 font-mono-tabular">
              (1; 0)
            </text>

            <line x1={toX(a)} y1={toY(1)} x2={toX(a)} y2={xAxisY} stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1" />
            <line x1={toX(a)} y1={toY(1)} x2={yAxisX} y2={toY(1)} stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1" />
            <circle cx={toX(a)} cy={toY(1)} r="4" fill="#d97706" stroke="#fff" strokeWidth="1.5" />
            <text x={toX(a) + 5} y={toY(1) - 5} fontSize="9.5" fontWeight="600" className="fill-amber-700 dark:fill-amber-400 font-mono-tabular">
              ({fmtPlain(a, 1, lang)}; 1)
            </text>
          </svg>
        </div>

        <div className="space-y-3">
          <div className="rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 space-y-1.5 text-sm leading-[1.8]">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {lang === 'vi' ? 'Kết luận tính chất' : 'Properties summary'}
            </div>
            <div>
              <MathFormula tex={`y = \\log_{${fmtNum(a, 1, lang)}} x`} />
              <span className="mx-1.5 text-slate-400">·</span>
              <span className={`font-semibold ${a > 1 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                {a > 1
                  ? lang === 'vi'
                    ? 'Đồng biến trên (0; +∞)'
                    : 'Increasing on (0; +∞)'
                  : lang === 'vi'
                  ? 'Nghịch biến trên (0; +∞)'
                  : 'Decreasing on (0; +∞)'}
              </span>
            </div>
            <div>
              {lang === 'vi' ? 'Tập xác định: ' : 'Domain: '}
              <MathFormula tex={r`(0; +\infty)`} />
              <span className="mx-2 text-slate-300 dark:text-slate-600">|</span>
              {lang === 'vi' ? 'Tập giá trị: ' : 'Range: '}
              <MathFormula tex={r`\mathbb{R}`} />
            </div>
            {showReflection && (
              <div className="text-xs text-emerald-700 dark:text-emerald-400">
                {lang === 'vi'
                  ? 'Đồ thị y = log_a x và y = a^x đối xứng nhau qua đường phân giác y = x.'
                  : 'The graphs of y = log_a x and y = a^x are symmetric across the line y = x.'}
              </div>
            )}
          </div>

          {/* Recognition drill */}
          <div className="rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {lang === 'vi' ? 'Đây có phải hàm số lôgarit?' : 'Is this a logarithmic function?'} ({drillIdx + 1}/{LOG_DRILL_ITEMS.length})
              </span>
              <div className="flex gap-1">
                {LOG_DRILL_ITEMS.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setDrillIdx(idx);
                      setChosenType(null);
                      setChosenBase(null);
                    }}
                    className={`w-7 h-7 rounded-md text-xs font-mono-tabular border ${
                      idx === drillIdx
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <div className="py-1 text-base leading-[1.8]">
              <MathFormula tex={currentDrill.tex} />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setChosenType(true);
                  setChosenBase(null);
                }}
                className={`px-3 py-1.5 min-h-[38px] rounded-lg text-xs font-medium border ${
                  chosenType === true
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                }`}
              >
                {lang === 'vi' ? 'Là hàm số lôgarit' : 'Logarithmic function'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setChosenType(false);
                  setChosenBase(null);
                }}
                className={`px-3 py-1.5 min-h-[38px] rounded-lg text-xs font-medium border ${
                  chosenType === false
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                }`}
              >
                {lang === 'vi' ? 'Không phải' : 'Not logarithmic'}
              </button>
            </div>

            {chosenType === true && currentDrill.isLog && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs text-slate-600 dark:text-slate-300">
                  {lang === 'vi' ? 'Chọn cơ số:' : 'Select base:'}
                </span>
                {currentDrill.baseOptions.map((bTex, bIdx) => (
                  <button
                    key={bIdx}
                    type="button"
                    onClick={() => setChosenBase(bIdx)}
                    className={`px-3 py-1.5 min-h-[36px] rounded-lg border text-sm ${
                      chosenBase === bIdx
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <MathFormula tex={bTex} />
                  </button>
                ))}
              </div>
            )}

            {feedback && (
              <div
                className={`flex items-start gap-2 rounded-lg px-2.5 py-2 text-xs leading-[1.7] ${
                  feedback.ok === true
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                    : feedback.ok === false
                    ? 'bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-800'
                    : 'bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-800'
                }`}
              >
                {feedback.ok === true && <Check className="w-4 h-4 shrink-0 mt-0.5" />}
                {feedback.ok === false && <X className="w-4 h-4 shrink-0 mt-0.5" />}
                <RichText text={feedback.msg} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Domain finder block for y = log f(x) */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          {lang === 'vi'
            ? 'Tìm tập xác định của y = log f(x) (cần f(x) > 0):'
            : 'Find the domain of y = log f(x) (needs f(x) > 0):'}
        </div>
        <DomainFinder lang={lang} defaultExpr="|x+3|" />
      </div>

      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
        {lang === 'vi'
          ? 'Đồ thị y = log_a x luôn nằm hoàn toàn bên phải trục tung và đi qua (1; 0). Bật mục Mở rộng để thấy tính đối xứng với hàm số mũ qua đường y = x.'
          : 'The graph of y = log_a x always lies to the right of the y-axis and passes through (1; 0). Toggle Extension to see symmetry with y = a^x across y = x.'}
      </p>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 4. MODELS CANVAS (Ứng dụng, tr.19) – 3 sub-tabs
// ---------------------------------------------------------------------------
export const ModelsCanvas: React.FC<CanvasProps> = ({ lang }) => {
  const [subTab, setSubTab] = useState<'growth' | 'decay' | 'memory'>('growth');
  const [decayT, setDecayT] = useState(45);
  const [memT, setMemT] = useState(6);

  const decayM = 13 * Math.exp(-0.015 * decayT);
  const halfLife = Math.log(2) / 0.015;
  const memM = 75 - 20 * Math.log(memT + 1);

  const w = 360;
  const h = 190;
  const padL = 40;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const iw = w - padL - padR;
  const ih = h - padT - padB;

  const renderDecayChart = () => {
    const toX = (t: number) => padL + (t / 200) * iw;
    const toY = (m: number) => padT + ((14 - m) / 14) * ih;
    const pts: string[] = [];
    for (let t = 0; t <= 200; t += 2) {
      pts.push(`${t === 0 ? 'M' : 'L'}${toX(t).toFixed(1)},${toY(13 * Math.exp(-0.015 * t)).toFixed(1)}`);
    }
    return (
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full max-w-[440px] mx-auto h-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
        {[0, 3.25, 6.5, 9.75, 13].map((v) => (
          <g key={v}>
            <line x1={padL} y1={toY(v)} x2={w - padR} y2={toY(v)} stroke="currentColor" className="text-slate-100 dark:text-slate-800" />
            <text x={padL - 5} y={toY(v) + 3} textAnchor="end" fontSize="9" className="fill-slate-400 font-mono-tabular">
              {formatNiceNumber(v, 1)}
            </text>
          </g>
        ))}
        {[0, 50, 100, 150, 200].map((t) => (
          <text key={t} x={toX(t)} y={h - 10} textAnchor="middle" fontSize="9" className="fill-slate-500 font-mono-tabular">{t}</text>
        ))}
        <path d={pts.join(' ')} fill="none" stroke="#d97706" strokeWidth="2.5" />
        {/* Half-life marker */}
        <line x1={toX(halfLife)} y1={toY(6.5)} x2={toX(halfLife)} y2={h - padB} stroke="#059669" strokeDasharray="3 3" strokeWidth="1.2" />
        <circle cx={toX(halfLife)} cy={toY(6.5)} r="3.5" fill="#059669" />
        <text x={toX(halfLife) + 5} y={toY(6.5) - 4} fontSize="9" className="fill-emerald-700 dark:fill-emerald-400 font-mono-tabular">
          t½ ≈ 46.2
        </text>
        {/* Selected point */}
        <circle cx={toX(decayT)} cy={toY(decayM)} r="5" fill="#d97706" stroke="#fff" strokeWidth="1.5" />
      </svg>
    );
  };

  const renderMemoryChart = () => {
    const toX = (t: number) => padL + (t / 12) * iw;
    const toY = (m: number) => padT + ((80 - m) / 70) * ih;
    const pts: string[] = [];
    for (let i = 0; i <= 120; i++) {
      const t = (i / 120) * 12;
      const m = 75 - 20 * Math.log(t + 1);
      pts.push(`${i === 0 ? 'M' : 'L'}${toX(t).toFixed(1)},${toY(m).toFixed(1)}`);
    }
    return (
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full max-w-[440px] mx-auto h-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
        {[20, 40, 60, 75].map((v) => (
          <g key={v}>
            <line x1={padL} y1={toY(v)} x2={w - padR} y2={toY(v)} stroke="currentColor" className="text-slate-100 dark:text-slate-800" />
            <text x={padL - 5} y={toY(v) + 3} textAnchor="end" fontSize="9" className="fill-slate-400 font-mono-tabular">
              {v}%
            </text>
          </g>
        ))}
        {[0, 3, 6, 9, 12].map((t) => (
          <text key={t} x={toX(t)} y={h - 10} textAnchor="middle" fontSize="9" className="fill-slate-500 font-mono-tabular">{t}</text>
        ))}
        <path d={pts.join(' ')} fill="none" stroke="#0284c7" strokeWidth="2.5" />
        <circle cx={toX(memT)} cy={toY(memM)} r="5" fill="#0284c7" stroke="#fff" strokeWidth="1.5" />
        <text x={Math.min(w - 55, toX(memT) + 6)} y={toY(memM) - 6} fontSize="9.5" fontWeight="600" className="fill-slate-800 dark:fill-slate-100 font-mono-tabular">
          {fmtPlain(memM, 2, lang)}%
        </text>
      </svg>
    );
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 p-3 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
          {(
            [
              { id: 'growth', vi: 'Tăng trưởng', en: 'Growth' },
              { id: 'decay', vi: 'Phân rã', en: 'Decay' },
              { id: 'memory', vi: 'Khả năng nhớ', en: 'Memory' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-3 py-1.5 min-h-[38px] rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                subTab === tab.id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab[lang]}
            </button>
          ))}
        </div>
        {subTab !== 'growth' && (
          <button
            type="button"
            onClick={() => {
              setDecayT(45);
              setMemT(6);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'vi' ? 'Đặt lại' : 'Reset'}</span>
          </button>
        )}
      </div>

      {subTab === 'growth' && <GrowthCanvas lang={lang} compact />}

      {subTab === 'decay' && (
        <div className="space-y-3">
          <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {lang === 'vi' ? 'Thời gian t (ngày):' : 'Time t (days):'}
              </span>
              <span className="font-mono-tabular font-bold text-amber-700 dark:text-amber-400">
                t = {decayT} {lang === 'vi' ? 'ngày' : 'days'}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={200}
              step={1}
              value={decayT}
              onChange={(e) => setDecayT(parseInt(e.target.value, 10))}
              className="w-full accent-amber-600"
            />
            <div className="text-sm pt-1">
              <MathFormula tex={`m(${decayT}) = 13e^{-${fmtNum(0.015, 3, lang)} \\cdot ${decayT}} \\approx ${fmtNum(decayM, 2, lang)}\\text{ kg}`} display />
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-300">
              <span>
                {lang === 'vi' ? 'Tại t = 45 ngày: ≈ 6,62 kg' : 'At t = 45 days: ≈ 6.62 kg'}
              </span>
              <span>·</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                {lang === 'vi'
                  ? `Còn một nửa (6,5 kg): t = ln2 / 0,015 ≈ ${fmtPlain(halfLife, 1, lang)} ngày`
                  : `Half-life (6.5 kg): t = ln2 / 0.015 ≈ ${fmtPlain(halfLife, 1, lang)} days`}
              </span>
            </div>
          </div>
          {renderDecayChart()}
        </div>
      )}

      {subTab === 'memory' && (
        <div className="space-y-3">
          <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {lang === 'vi' ? 'Thời gian t (tháng):' : 'Time t (months):'}
              </span>
              <span className="font-mono-tabular font-bold text-sky-700 dark:text-sky-400">
                t = {memT} {lang === 'vi' ? 'tháng' : 'months'}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={12}
              step={1}
              value={memT}
              onChange={(e) => setMemT(parseInt(e.target.value, 10))}
              className="w-full accent-sky-600"
            />
            <div className="text-sm pt-1">
              <MathFormula tex={`M(${memT}) = 75 - 20\\ln(${memT} + 1) \\approx ${fmtNum(memM, 2, lang)}\\%`} display />
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300">
              {lang === 'vi'
                ? 'Tại t = 6 tháng: M(6) ≈ 36,08% (giảm nhanh ở các tháng đầu rồi chậm dần).'
                : 'At t = 6 months: M(6) ≈ 36.08% (drops quickly at first, then more slowly).'}
            </div>
          </div>
          {renderMemoryChart()}
        </div>
      )}

      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
        {lang === 'vi'
          ? 'Chuyển giữa ba mô hình thực tế (tăng trưởng dân số, phân rã phóng xạ, khả năng nhớ) và kéo thanh trượt thời gian t để xem sự biến đổi.'
          : 'Switch among the three real-world models (population growth, radioactive decay, recall memory) and drag time t to observe the change.'}
      </p>
    </div>
  );
};
