import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, ZoomIn, ZoomOut, RotateCcw, Copy, Check, Plus, Trash2 } from 'lucide-react';
import { compileExpression, evaluateExpression, formatNiceNumber } from '../utils/mathParser';
import { MathFormula } from './MathText';
import { DomainFinder } from './DomainFinder';

export type LabToolId = 'plotter' | 'domain' | 'monotonicity' | 'growth' | 'extension';

interface LabTabProps {
  lang: 'vi' | 'en';
  focusTool?: LabToolId | null;
}

const COLORS = ['#0284c7', '#059669', '#d97706'];

function exprToLatex(expr: string): string {
  return expr
    .trim()
    .replace(/logb\(([^,]+),\s*([^)]+)\)/g, '\\log_{$1}($2)')
    .replace(/sqrt\(([^)]+)\)/g, '\\sqrt{$1}')
    .replace(/abs\(([^)]+)\)/g, '|$1|');
}

export const LabTab: React.FC<LabTabProps> = ({ lang, focusTool }) => {
  const [openTools, setOpenTools] = useState<Record<LabToolId, boolean>>({
    plotter: true,
    domain: false,
    monotonicity: false,
    growth: false,
    extension: false,
  });

  useEffect(() => {
    if (focusTool) {
      setOpenTools((prev) => ({ ...prev, [focusTool]: true }));
    }
  }, [focusTool]);

  const toggleTool = (id: LabToolId) => {
    setOpenTools((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // ---------------- (a) FUNCTION PLOTTER STATE ----------------
  const [funcs, setFuncs] = useState<string[]>(['2^x', '(1/2)^x', 'logb(2, x)']);
  const [center, setCenter] = useState<{ x: number; y: number }>({ x: 1, y: 1 });
  const [scale, setScale] = useState<number>(34); // pixels per unit
  const [hoverInfo, setHoverInfo] = useState<{ x: number; y: number; expr: string; color: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({ active: false, lastX: 0, lastY: 0 });
  const pinchRef = useRef<{ dist: number | null }>({ dist: null });

  const copyText = (key: string, txt: string) => {
    navigator.clipboard?.writeText(txt);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const w = 360;
  const h = 320;
  const toSvgX = (x: number) => w / 2 + (x - center.x) * scale;
  const toSvgY = (y: number) => h / 2 - (y - center.y) * scale;
  const fromSvgX = (sx: number) => center.x + (sx - w / 2) / scale;
  const fromSvgY = (sy: number) => center.y - (sy - h / 2) / scale;

  const xMin = fromSvgX(0);
  const xMax = fromSvgX(w);
  const yMin = fromSvgY(h);
  const yMax = fromSvgY(0);

  const compiledFuncs = useMemo(() => {
    return funcs.map((expr, idx) => {
      const trimmed = expr.trim();
      if (!trimmed) return { expr, color: COLORS[idx], fn: null, error: null };
      const res = compileExpression(trimmed);
      if (typeof res !== 'function') {
        return { expr, color: COLORS[idx], fn: null, error: res.error };
      }
      return { expr, color: COLORS[idx], fn: res, error: null };
    });
  }, [funcs]);

  const plottedPaths = useMemo(() => {
    return compiledFuncs.map((cf) => {
      if (!cf.fn) return { ...cf, paths: [] as string[] };
      const steps = 420;
      const segments: Array<Array<{ sx: number; sy: number }>> = [];
      let seg: Array<{ sx: number; sy: number }> = [];
      const yPad = (yMax - yMin) * 0.2;

      for (let i = 0; i <= steps; i++) {
        const x = xMin + (i / steps) * (xMax - xMin);
        const res = cf.fn({ x });
        if (!res.ok || res.value < yMin - yPad || res.value > yMax + yPad) {
          if (seg.length > 1) segments.push(seg);
          seg = [];
          continue;
        }
        const sx = toSvgX(x);
        const sy = toSvgY(res.value);
        // Check large jump
        if (seg.length > 0 && Math.abs(sy - seg[seg.length - 1].sy) > h * 0.8) {
          if (seg.length > 1) segments.push(seg);
          seg = [];
        }
        seg.push({ sx, sy });
      }
      if (seg.length > 1) segments.push(seg);
      const paths = segments.map((s) =>
        s.map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt.sx.toFixed(1)},${pt.sy.toFixed(1)}`).join(' ')
      );
      return { ...cf, paths };
    });
  }, [compiledFuncs, xMin, xMax, yMin, yMax, scale, center]);

  const gridStep = scale < 18 ? 2 : scale > 70 ? 0.5 : 1;
  const xTicks: number[] = [];
  for (let x = Math.ceil(xMin / gridStep) * gridStep; x <= xMax; x += gridStep) {
    xTicks.push(Number(x.toFixed(2)));
  }
  const yTicks: number[] = [];
  for (let y = Math.ceil(yMin / gridStep) * gridStep; y <= yMax; y += gridStep) {
    yTicks.push(Number(y.toFixed(2)));
  }

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();

    if (dragRef.current.active) {
      const dxPx = ((e.clientX - dragRef.current.lastX) / rect.width) * w;
      const dyPx = ((e.clientY - dragRef.current.lastY) / rect.height) * h;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      setCenter((c) => ({ x: c.x - dxPx / scale, y: c.y + dyPx / scale }));
      return;
    }

    const sx = ((e.clientX - rect.left) / rect.width) * w;
    const sy = ((e.clientY - rect.top) / rect.height) * h;
    const xVal = fromSvgX(sx);
    const yVal = fromSvgY(sy);

    // Find closest curve point
    let best: { x: number; y: number; expr: string; color: string; dist: number } | null = null;
    for (const cf of compiledFuncs) {
      if (!cf.fn) continue;
      const res = cf.fn({ x: xVal });
      if (!res.ok) continue;
      const distPx = Math.abs(toSvgY(res.value) - sy);
      if (distPx < 24 && (!best || distPx < best.dist)) {
        best = { x: xVal, y: res.value, expr: cf.expr, color: cf.color, dist: distPx };
      }
    }
    if (best) setHoverInfo({ x: best.x, y: best.y, expr: best.expr, color: best.color });
    else if (yVal >= yMin && yVal <= yMax) setHoverInfo(null);
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleTouchMove = (e: React.TouchEvent<SVGSVGElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (pinchRef.current.dist !== null) {
        const ratio = dist / pinchRef.current.dist;
        setScale((s) => Math.max(10, Math.min(120, s * ratio)));
      }
      pinchRef.current.dist = dist;
    }
  };

  const handleTouchEnd = () => {
    pinchRef.current.dist = null;
  };

  const getSampleXsForExpr = (expr: string): number[] => {
    const logMatch = expr.match(/logb\(\s*([^,]+)\s*,/i);
    if (logMatch) {
      const baseEval = evaluateExpression(logMatch[1]);
      if (baseEval.ok && baseEval.value > 0 && Math.abs(baseEval.value - 1) > 1e-9) {
        const b = baseEval.value;
        return [-2, -1, 0, 1, 2].map((k) => Number(Math.pow(b, k).toFixed(4)));
      }
    }
    if (/\blog\(/i.test(expr) || /\blg\(/i.test(expr)) {
      return [0.1, 1, 10, 100];
    }
    if (/\bln\(/i.test(expr)) {
      return [0.5, 1, 2, 3, 4];
    }
    return [-3, -2, -1, 0, 1, 2, 3];
  };

  // ---------------- (c) MONOTONICITY INSPECTOR STATE ----------------
  const [monoBaseInput, setMonoBaseInput] = useState('2');
  const [monoKind, setMonoKind] = useState<'exp' | 'log'>('exp');

  const monoAnalysis = useMemo(() => {
    const evalBase = evaluateExpression(monoBaseInput);
    if (!evalBase.ok) {
      return { valid: false, error: lang === 'vi' ? 'Cơ số không hợp lệ.' : 'Invalid base.' };
    }
    const a = evalBase.value;
    if (a <= 0 || Math.abs(a - 1) < 1e-9) {
      return {
        valid: false,
        error:
          lang === 'vi'
            ? `Lỗi: cơ số a = ${formatNiceNumber(a, 3)} phải dương và khác 1 (0 < a ≠ 1).`
            : `Error: base a = ${formatNiceNumber(a, 3)} must be positive and ≠ 1 (0 < a ≠ 1).`,
      };
    }

    const xs = monoKind === 'exp' ? [-2, -1, 0, 1, 2] : [0.25, 0.5, 1, 2, 4];
    const samples = xs.map((x) => ({
      x,
      y: monoKind === 'exp' ? Math.pow(a, x) : Math.log(x) / Math.log(a),
    }));
    const increasing = samples[samples.length - 1].y > samples[0].y;
    const baseNice = formatNiceNumber(a, 3);
    const fnTex = monoKind === 'exp' ? `y = (${baseNice})^x` : `y = \\log_{${baseNice}} x`;
    const domainTex = monoKind === 'exp' ? 'D = \\mathbb{R}' : 'D = (0; +\\infty)';
    const rangeTex = monoKind === 'exp' ? '(0; +\\infty)' : '\\mathbb{R}';
    const pt1 = monoKind === 'exp' ? '(0; 1)' : '(1; 0)';
    const pt2 = monoKind === 'exp' ? `(1; ${baseNice})` : `(${baseNice}; 1)`;

    return { valid: true, a, baseNice, samples, increasing, fnTex, domainTex, rangeTex, pt1, pt2 };
  }, [monoBaseInput, monoKind, lang]);

  // ---------------- (d) GROWTH / DECAY STATE ----------------
  const [gdMode, setGdMode] = useState<'exp' | 'memory'>('exp');
  const [gdP, setGdP] = useState('97.34');
  const [gdR, setGdR] = useState('0.0091');
  const [gdT, setGdT] = useState('30');

  const gdCalc = useMemo(() => {
    const pRes = evaluateExpression(gdP);
    const rRes = evaluateExpression(gdR);
    const tRes = evaluateExpression(gdT);
    if (!pRes.ok || !rRes.ok || !tRes.ok) {
      return { valid: false };
    }
    const P = pRes.value;
    const r = rRes.value;
    const t = tRes.value;
    if (gdMode === 'memory') {
      const val = t > -1 ? 75 - 20 * Math.log(t + 1) : NaN;
      return { valid: Number.isFinite(val), P, r, t, A: val, specialTime: null };
    }
    const A = P * Math.exp(r * t);
    const specialTime = Math.abs(r) > 1e-9 ? Math.log(2) / Math.abs(r) : null;
    return { valid: Number.isFinite(A), P, r, t, A, specialTime };
  }, [gdMode, gdP, gdR, gdT]);

  // ---------------- (e) EXTENSION STATE ----------------
  const [extA, setExtA] = useState(2);

  const renderExtSvg = () => {
    const s = 300;
    const p = 30;
    const iw = s - p * 2;
    const min = -3;
    const max = 6;
    const tx = (x: number) => p + ((x - min) / (max - min)) * iw;
    const ty = (y: number) => p + ((max - y) / (max - min)) * iw;

    const expPts: string[] = [];
    const logPts: string[] = [];
    const lnA = Math.log(extA);
    for (let i = 0; i <= 200; i++) {
      const x = min + (i / 200) * (max - min);
      const yE = Math.pow(extA, x);
      if (yE >= min && yE <= max) {
        expPts.push(`${expPts.length === 0 ? 'M' : 'L'}${tx(x).toFixed(1)},${ty(yE).toFixed(1)}`);
      }
      if (x > 0.01) {
        const yL = Math.log(x) / lnA;
        if (yL >= min && yL <= max) {
          logPts.push(`${logPts.length === 0 ? 'M' : 'L'}${tx(x).toFixed(1)},${ty(yL).toFixed(1)}`);
        }
      }
    }

    return (
      <svg viewBox={`0 0 ${s} ${s}`} className="w-full max-w-[320px] mx-auto h-auto aspect-square rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
        {[-2, 0, 2, 4, 6].map((v) => (
          <g key={v}>
            <line x1={tx(v)} y1={p} x2={tx(v)} y2={s - p} stroke="currentColor" className="text-slate-100 dark:text-slate-800" />
            <line x1={p} y1={ty(v)} x2={s - p} y2={ty(v)} stroke="currentColor" className="text-slate-100 dark:text-slate-800" />
          </g>
        ))}
        <line x1={p} y1={ty(0)} x2={s - p} y2={ty(0)} stroke="currentColor" className="text-slate-500" strokeWidth="1.4" />
        <line x1={tx(0)} y1={s - p} x2={tx(0)} y2={p} stroke="currentColor" className="text-slate-500" strokeWidth="1.4" />
        <line x1={tx(min)} y1={ty(min)} x2={tx(max)} y2={ty(max)} stroke="#94a3b8" strokeDasharray="4 4" strokeWidth="1.5" />
        <path d={expPts.join(' ')} fill="none" stroke="#059669" strokeWidth="2.4" />
        <path d={logPts.join(' ')} fill="none" stroke="#0284c7" strokeWidth="2.4" />
        <circle cx={tx(0)} cy={ty(1)} r="3.5" fill="#059669" />
        <circle cx={tx(1)} cy={ty(0)} r="3.5" fill="#0284c7" />
      </svg>
    );
  };

  return (
    <div className="space-y-4">
      {/* (a) Máy vẽ đồ thị */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
        <button
          type="button"
          onClick={() => toggleTool('plotter')}
          className="w-full flex items-center justify-between gap-2 px-4 py-3.5 text-left min-h-[48px] hover:bg-slate-50 dark:hover:bg-slate-800/60"
        >
          <span className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
            {lang === 'vi' ? '(a) Máy vẽ đồ thị (tối đa 3 hàm)' : '(a) Function Plotter (up to 3 functions)'}
          </span>
          {openTools.plotter ? <ChevronDown className="w-5 h-5 text-slate-500" /> : <ChevronRight className="w-5 h-5 text-slate-500" />}
        </button>

        {openTools.plotter && (
          <div className="p-4 pt-2 border-t border-slate-200 dark:border-slate-800 space-y-4">
            {/* Function inputs */}
            <div className="space-y-2">
              {funcs.map((fExpr, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: COLORS[idx] }}
                  />
                  <span className="text-xs font-mono-tabular text-slate-500 shrink-0">y =</span>
                  <input
                    type="text"
                    value={fExpr}
                    onChange={(e) => {
                      const next = [...funcs];
                      next[idx] = e.target.value;
                      setFuncs(next);
                    }}
                    placeholder="2^x, logb(2, x), ln(4-x^2)"
                    aria-label={`Function ${idx + 1}`}
                    className="flex-1 min-w-0 px-3 py-2 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 text-sm font-mono-tabular text-slate-900 dark:text-slate-100"
                  />
                  {funcs.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setFuncs(funcs.filter((_, i) => i !== idx))}
                      aria-label={lang === 'vi' ? 'Xoá hàm' : 'Remove function'}
                      className="p-2 min-h-[44px] min-w-[44px] rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4 mx-auto" />
                    </button>
                  )}
                </div>
              ))}

              <div className="flex flex-wrap items-center gap-2">
                {funcs.length < 3 && (
                  <button
                    type="button"
                    onClick={() => setFuncs([...funcs, 'log(x)'])}
                    className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-sky-700 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{lang === 'vi' ? 'Thêm hàm số' : 'Add function'}</span>
                  </button>
                )}
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {lang === 'vi'
                    ? 'Cú pháp: 2^x · (1/2)^x · logb(2, x) · log(x) · ln(4-x^2)'
                    : 'Syntax: 2^x · (1/2)^x · logb(2, x) · log(x) · ln(4-x^2)'}
                </span>
              </div>

              {compiledFuncs.some((c) => c.error) && (
                <div className="text-xs text-red-600 dark:text-red-400">
                  {compiledFuncs
                    .filter((c) => c.error)
                    .map((c, i) => (
                      <div key={i}>
                        {c.expr}: {c.error}
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Canvas + Controls */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-7 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setScale((s) => Math.min(120, s * 1.25))}
                      aria-label="Zoom in"
                      className="p-2 min-h-[40px] min-w-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                    >
                      <ZoomIn className="w-4 h-4 mx-auto" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setScale((s) => Math.max(10, s / 1.25))}
                      aria-label="Zoom out"
                      className="p-2 min-h-[40px] min-w-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                    >
                      <ZoomOut className="w-4 h-4 mx-auto" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCenter({ x: 1, y: 1 });
                        setScale(34);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{lang === 'vi' ? 'Đặt lại' : 'Reset'}</span>
                    </button>
                  </div>
                  {hoverInfo && (
                    <span className="text-xs font-mono-tabular px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100">
                      ({hoverInfo.x.toFixed(2)}; {hoverInfo.y.toFixed(2)})
                    </span>
                  )}
                </div>

                <svg
                  ref={svgRef}
                  viewBox={`0 0 ${w} ${h}`}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                  onWheel={(e) => {
                    e.preventDefault();
                    setScale((s) => Math.max(10, Math.min(120, s * (e.deltaY < 0 ? 1.12 : 0.89))));
                  }}
                  className="w-full max-w-[460px] mx-auto h-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 touch-none cursor-grab active:cursor-grabbing select-none"
                >
                  {xTicks.map((x) => (
                    <line key={`gx-${x}`} x1={toSvgX(x)} y1={0} x2={toSvgX(x)} y2={h} stroke="currentColor" className="text-slate-100 dark:text-slate-800" />
                  ))}
                  {yTicks.map((y) => (
                    <line key={`gy-${y}`} x1={0} y1={toSvgY(y)} x2={w} y2={toSvgY(y)} stroke="currentColor" className="text-slate-100 dark:text-slate-800" />
                  ))}

                  {/* Axes */}
                  {yMin <= 0 && yMax >= 0 && (
                    <line x1={0} y1={toSvgY(0)} x2={w} y2={toSvgY(0)} stroke="currentColor" className="text-slate-500" strokeWidth="1.5" />
                  )}
                  {xMin <= 0 && xMax >= 0 && (
                    <line x1={toSvgX(0)} y1={0} x2={toSvgX(0)} y2={h} stroke="currentColor" className="text-slate-500" strokeWidth="1.5" />
                  )}

                  {xTicks.map((x) => {
                    if (x === 0) return null;
                    const axisY = Math.max(12, Math.min(h - 14, toSvgY(0)));
                    return (
                      <text key={`lx-${x}`} x={toSvgX(x)} y={axisY + 11} textAnchor="middle" fontSize="9" className="fill-slate-500 font-mono-tabular">
                        {x}
                      </text>
                    );
                  })}
                  {yTicks.map((y) => {
                    if (y === 0) return null;
                    const axisX = Math.max(20, Math.min(w - 10, toSvgX(0)));
                    return (
                      <text key={`ly-${y}`} x={axisX - 5} y={toSvgY(y) + 3} textAnchor="end" fontSize="9" className="fill-slate-500 font-mono-tabular">
                        {y}
                      </text>
                    );
                  })}

                  {plottedPaths.map((p, idx) =>
                    p.paths.map((d, sIdx) => (
                      <path key={`p-${idx}-${sIdx}`} d={d} fill="none" stroke={p.color} strokeWidth="2.3" strokeLinecap="round" />
                    ))
                  )}

                  {hoverInfo && (
                    <circle cx={toSvgX(hoverInfo.x)} cy={toSvgY(hoverInfo.y)} r="4.5" fill={hoverInfo.color} stroke="#fff" strokeWidth="1.5" />
                  )}
                </svg>

                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {lang === 'vi' ? 'Kéo để dịch chuyển · Cuộn/chạm 2 ngón để thu phóng.' : 'Drag to pan · Scroll or pinch to zoom.'}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText('plotter', funcs.filter(Boolean).map((f) => `y = ${exprToLatex(f)}`).join('; '))}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
                  >
                    {copiedKey === 'plotter' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{lang === 'vi' ? 'Chép công thức' : 'Copy LaTeX'}</span>
                  </button>
                </div>
              </div>

              {/* Value Cards list (no table) */}
              <div className="lg:col-span-5 space-y-3">
                <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {lang === 'vi' ? 'Danh sách thẻ giá trị:' : 'Value cards:'}
                </div>
                {compiledFuncs.map((cf, idx) => {
                  if (!cf.fn) return null;
                  const xs = getSampleXsForExpr(cf.expr);
                  return (
                    <div key={idx} className="rounded-lg border border-slate-200 dark:border-slate-700 p-2.5 space-y-2 bg-slate-50/70 dark:bg-slate-800/40">
                      <div className="flex items-center gap-2 text-xs font-semibold font-mono-tabular">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cf.color }} />
                        <span>y = {cf.expr}</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {xs.map((xv, xIdx) => {
                          const res = cf.fn!({ x: xv });
                          return (
                            <div
                              key={xIdx}
                              className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-mono-tabular flex justify-between gap-1"
                            >
                              <span className="text-slate-500">x={formatNiceNumber(xv, 2)}</span>
                              <span className="font-semibold text-slate-900 dark:text-slate-100">
                                {res.ok ? formatNiceNumber(res.value, 2) : '—'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* (b) Tìm tập xác định */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
        <button
          type="button"
          onClick={() => toggleTool('domain')}
          className="w-full flex items-center justify-between gap-2 px-4 py-3.5 text-left min-h-[48px] hover:bg-slate-50 dark:hover:bg-slate-800/60"
        >
          <span className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
            {lang === 'vi' ? '(b) Tìm tập xác định' : '(b) Domain Finder'}
          </span>
          {openTools.domain ? <ChevronDown className="w-5 h-5 text-slate-500" /> : <ChevronRight className="w-5 h-5 text-slate-500" />}
        </button>

        {openTools.domain && (
          <div className="p-4 pt-2 border-t border-slate-200 dark:border-slate-800">
            <DomainFinder lang={lang} allowFormSelector defaultExpr="|x+3|" />
          </div>
        )}
      </section>

      {/* (c) Khảo sát đồng biến / nghịch biến */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
        <button
          type="button"
          onClick={() => toggleTool('monotonicity')}
          className="w-full flex items-center justify-between gap-2 px-4 py-3.5 text-left min-h-[48px] hover:bg-slate-50 dark:hover:bg-slate-800/60"
        >
          <span className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
            {lang === 'vi' ? '(c) Khảo sát đồng biến / nghịch biến' : '(c) Monotonicity Inspector'}
          </span>
          {openTools.monotonicity ? <ChevronDown className="w-5 h-5 text-slate-500" /> : <ChevronRight className="w-5 h-5 text-slate-500" />}
        </button>

        {openTools.monotonicity && (
          <div className="p-4 pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-1 bg-slate-50 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setMonoKind('exp')}
                  className={`px-3 py-1.5 min-h-[38px] rounded-md text-xs font-medium ${
                    monoKind === 'exp' ? 'bg-sky-600 text-white' : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {lang === 'vi' ? 'Hàm số mũ y = a^x' : 'Exponential y = a^x'}
                </button>
                <button
                  type="button"
                  onClick={() => setMonoKind('log')}
                  className={`px-3 py-1.5 min-h-[38px] rounded-md text-xs font-medium ${
                    monoKind === 'log' ? 'bg-sky-600 text-white' : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {lang === 'vi' ? 'Hàm số lôgarit y = log_a x' : 'Logarithmic y = log_a x'}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {lang === 'vi' ? 'Cơ số a =' : 'Base a ='}
                </label>
                <input
                  type="text"
                  value={monoBaseInput}
                  onChange={(e) => setMonoBaseInput(e.target.value)}
                  placeholder="2, 1/3, sqrt(2)"
                  className="w-32 px-3 py-2 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm font-mono-tabular"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['2', '1/3', 'sqrt(2)', '1'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setMonoBaseInput(preset)}
                    className="px-2.5 py-1.5 min-h-[36px] rounded-md border border-slate-200 dark:border-slate-700 text-xs font-mono-tabular bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {!monoAnalysis.valid ? (
              <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-3 py-2.5 text-xs font-medium text-red-700 dark:text-red-300">
                {monoAnalysis.error}
              </div>
            ) : (
              <div className="space-y-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm leading-[1.8]">
                    <MathFormula tex={monoAnalysis.fnTex!} />
                    <span className="mx-2 text-slate-400">→</span>
                    <span className={`font-semibold ${monoAnalysis.increasing ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                      {monoAnalysis.increasing
                        ? lang === 'vi'
                          ? 'Đồng biến'
                          : 'Increasing'
                        : lang === 'vi'
                        ? 'Nghịch biến'
                        : 'Decreasing'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText('mono', `${monoAnalysis.fnTex}, ${monoAnalysis.domainTex}`)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
                  >
                    {copiedKey === 'mono' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{lang === 'vi' ? 'Chép công thức' : 'Copy LaTeX'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs leading-[1.8]">
                  <div className="rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5">
                    {lang === 'vi' ? 'Tập xác định: ' : 'Domain: '}
                    <MathFormula tex={monoAnalysis.domainTex!} />
                  </div>
                  <div className="rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5">
                    {lang === 'vi' ? 'Tập giá trị: ' : 'Range: '}
                    <MathFormula tex={monoAnalysis.rangeTex!} />
                  </div>
                  <div className="rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5">
                    {lang === 'vi' ? '2 điểm đặc biệt: ' : '2 key points: '}
                    <MathFormula tex={`${monoAnalysis.pt1};\\ ${monoAnalysis.pt2}`} />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {monoAnalysis.samples!.map((s, idx) => (
                    <div
                      key={idx}
                      className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono-tabular flex justify-between"
                    >
                      <span className="text-slate-500">x={formatNiceNumber(s.x, 2)}</span>
                      <span className="font-semibold">{formatNiceNumber(s.y, 2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* (d) Tăng trưởng – phân rã */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
        <button
          type="button"
          onClick={() => toggleTool('growth')}
          className="w-full flex items-center justify-between gap-2 px-4 py-3.5 text-left min-h-[48px] hover:bg-slate-50 dark:hover:bg-slate-800/60"
        >
          <span className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
            {lang === 'vi' ? '(d) Tăng trưởng – phân rã' : '(d) Growth & Decay Calculator'}
          </span>
          {openTools.growth ? <ChevronDown className="w-5 h-5 text-slate-500" /> : <ChevronRight className="w-5 h-5 text-slate-500" />}
        </button>

        {openTools.growth && (
          <div className="p-4 pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'vi' ? 'Bài mẫu:' : 'Presets:'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setGdMode('exp');
                  setGdP('97.34');
                  setGdR('0.0091');
                  setGdT('30');
                }}
                className="px-2.5 py-1.5 min-h-[36px] rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium bg-slate-50 dark:bg-slate-800"
              >
                {lang === 'vi' ? 'Dân số VN (tr.16)' : 'Vietnam Pop (p.16)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setGdMode('exp');
                  setGdP('13');
                  setGdR('-0.015');
                  setGdT('45');
                }}
                className="px-2.5 py-1.5 min-h-[36px] rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium bg-slate-50 dark:bg-slate-800"
              >
                {lang === 'vi' ? 'Bài 6.18 (Phóng xạ)' : 'Ex 6.18 (Decay)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setGdMode('memory');
                  setGdT('6');
                }}
                className="px-2.5 py-1.5 min-h-[36px] rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium bg-slate-50 dark:bg-slate-800"
              >
                {lang === 'vi' ? 'Bài 6.19 (Khả năng nhớ)' : 'Ex 6.19 (Memory)'}
              </button>
            </div>

            {gdMode === 'exp' ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">P</label>
                  <input
                    type="text"
                    value={gdP}
                    onChange={(e) => setGdP(e.target.value)}
                    className="w-full px-3 py-2 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    {lang === 'vi' ? 'r (thập phân, có thể âm)' : 'r (decimal, can be negative)'}
                  </label>
                  <input
                    type="text"
                    value={gdR}
                    onChange={(e) => setGdR(e.target.value)}
                    className="w-full px-3 py-2 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">t</label>
                  <input
                    type="text"
                    value={gdT}
                    onChange={(e) => setGdT(e.target.value)}
                    className="w-full px-3 py-2 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm font-mono-tabular"
                  />
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {lang === 'vi' ? 'Số tháng t (0 ≤ t ≤ 12):' : 'Months t (0 ≤ t ≤ 12):'}
                </label>
                <input
                  type="text"
                  value={gdT}
                  onChange={(e) => setGdT(e.target.value)}
                  className="w-28 px-3 py-2 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm font-mono-tabular"
                />
              </div>
            )}

            {gdCalc.valid && gdCalc.A !== undefined && (
              <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-1 text-sm leading-[1.8]">
                  {gdMode === 'exp' ? (
                    <>
                      <div>
                        <MathFormula
                          tex={`A = ${gdCalc.P} \\cdot e^{${gdCalc.r} \\cdot ${gdCalc.t}} \\approx ${gdCalc.A.toFixed(2)}`}
                        />
                      </div>
                      {gdCalc.specialTime !== null && (
                        <div className="text-xs text-slate-600 dark:text-slate-300">
                          {gdCalc.r! > 0
                            ? lang === 'vi'
                              ? `Thời gian gấp đôi: ln2 / r ≈ ${gdCalc.specialTime.toFixed(2)}`
                              : `Doubling time: ln2 / r ≈ ${gdCalc.specialTime.toFixed(2)}`
                            : lang === 'vi'
                            ? `Thời gian giảm một nửa: ln2 / |r| ≈ ${gdCalc.specialTime.toFixed(2)}`
                            : `Half-life: ln2 / |r| ≈ ${gdCalc.specialTime.toFixed(2)}`}
                        </div>
                      )}
                    </>
                  ) : (
                    <div>
                      <MathFormula
                        tex={`M(${gdCalc.t}) = 75 - 20\\ln(${gdCalc.t} + 1) \\approx ${gdCalc.A.toFixed(2)}\\%`}
                      />
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      'growth',
                      gdMode === 'exp'
                        ? `A = ${gdCalc.P}e^{${gdCalc.r} \\cdot ${gdCalc.t}} \\approx ${gdCalc.A!.toFixed(2)}`
                        : `M(${gdCalc.t}) = 75 - 20\\ln(${gdCalc.t} + 1) \\approx ${gdCalc.A!.toFixed(2)}\\%`
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
                >
                  {copiedKey === 'growth' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{lang === 'vi' ? 'Chép công thức' : 'Copy LaTeX'}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* (e) Xem thêm (Mở rộng) */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
        <button
          type="button"
          onClick={() => toggleTool('extension')}
          className="w-full flex items-center justify-between gap-2 px-4 py-3.5 text-left min-h-[48px] hover:bg-slate-50 dark:hover:bg-slate-800/60"
        >
          <span className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
            {lang === 'vi' ? '(e) Mở rộng: Đối xứng giữa y = a^x và y = log_a x' : '(e) Extension: Symmetry of y = a^x and y = log_a x'}
          </span>
          {openTools.extension ? <ChevronDown className="w-5 h-5 text-slate-500" /> : <ChevronRight className="w-5 h-5 text-slate-500" />}
        </button>

        {openTools.extension && (
          <div className="p-4 pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex-1 min-w-[200px] space-y-1">
                <div className="flex justify-between text-xs">
                  <span>{lang === 'vi' ? 'Cơ số a (0 < a ≠ 1)' : 'Base a (0 < a ≠ 1)'}</span>
                  <span className="font-mono-tabular font-semibold">a = {extA.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={4}
                  step={0.1}
                  value={extA}
                  onChange={(e) => {
                    let v = Math.round(parseFloat(e.target.value) * 10) / 10;
                    if (Math.abs(v - 1) < 0.05) v = v >= extA ? 1.1 : 0.9;
                    setExtA(v);
                  }}
                  className="w-full accent-sky-600"
                />
              </div>
              <button
                type="button"
                onClick={() => copyText('ext', `y = (${extA.toFixed(1)})^x,\\quad y = \\log_{${extA.toFixed(1)}} x`)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium"
              >
                {copiedKey === 'ext' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{lang === 'vi' ? 'Chép công thức' : 'Copy LaTeX'}</span>
              </button>
            </div>

            {renderExtSvg()}

            <div className="text-xs text-slate-600 dark:text-slate-300 text-center leading-[1.8]">
              <MathFormula tex={`y = (${extA.toFixed(1)})^x`} /> (xanh lá) {lang === 'vi' ? 'và' : 'and'}{' '}
              <MathFormula tex={`y = \\log_{${extA.toFixed(1)}} x`} /> (xanh dương){' '}
              {lang === 'vi'
                ? 'đối xứng nhau qua đường phân giác y = x (nét đứt).'
                : 'are symmetric across the line y = x (dashed).'}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
