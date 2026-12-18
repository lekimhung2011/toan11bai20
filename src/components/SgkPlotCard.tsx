import React, { useMemo, useRef, useState } from 'react';
import { Check, X, Pencil, Eye, Trash2 } from 'lucide-react';
import type { Plot } from '../data/lessonData';
import { compileExpression, formatNiceNumber } from '../utils/mathParser';
import { RichText } from './MathText';

interface SgkPlotCardProps {
  plot: Plot;
  lang: 'vi' | 'en';
}

const CURVE_COLORS = ['#0284c7', '#059669', '#d97706'];

export const SgkPlotCard: React.FC<SgkPlotCardProps> = ({ plot, lang }) => {
  const [drawMode, setDrawMode] = useState(false);
  const [placedPoints, setPlacedPoints] = useState<Array<{ x: number; y: number }>>([]);
  const [checked, setChecked] = useState(false);
  const [showCurveInDrawMode, setShowCurveInDrawMode] = useState(false);
  const [hoverPoint, setHoverPoint] = useState<{ x: number; y: number } | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [xMin, xMax] = plot.xRange;
  const [yMin, yMax] = plot.yRange;

  const size = 340;
  const pad = 34;
  const innerW = size - pad * 2;
  const innerH = size - pad * 2;

  const toSvgX = (x: number) => pad + ((x - xMin) / (xMax - xMin)) * innerW;
  const toSvgY = (y: number) => pad + ((yMax - y) / (yMax - yMin)) * innerH;
  const fromSvgX = (sx: number) => xMin + ((sx - pad) / innerW) * (xMax - xMin);
  const fromSvgY = (sy: number) => yMax - ((sy - pad) / innerH) * (yMax - yMin);

  // Sample 400 points per curve
  const sampledCurves = useMemo(() => {
    return plot.curves.map((curve, idx) => {
      const compiled = compileExpression(curve.expr);
      if (typeof compiled !== 'function') {
        return { curve, paths: [] as string[], color: CURVE_COLORS[idx % CURVE_COLORS.length], compiled: null };
      }
      const start = curve.openFrom ? curve.from + 1e-4 : curve.from;
      const end = curve.openTo ? curve.to - 1e-4 : curve.to;
      const steps = 400;
      const segments: Array<Array<{ sx: number; sy: number }>> = [];
      let currentSeg: Array<{ sx: number; sy: number }> = [];

      for (let i = 0; i <= steps; i++) {
        const x = start + (i / steps) * (end - start);
        const res = compiled({ x });
        if (!res.ok || res.value < yMin - 0.1 || res.value > yMax + 0.1) {
          if (currentSeg.length > 1) segments.push(currentSeg);
          currentSeg = [];
          continue;
        }
        const clippedY = Math.max(yMin, Math.min(yMax, res.value));
        currentSeg.push({ sx: toSvgX(x), sy: toSvgY(clippedY) });
      }
      if (currentSeg.length > 1) segments.push(currentSeg);

      const paths = segments.map((seg) =>
        seg.map((pt, pIdx) => `${pIdx === 0 ? 'M' : 'L'}${pt.sx.toFixed(2)},${pt.sy.toFixed(2)}`).join(' ')
      );
      return { curve, paths, color: CURVE_COLORS[idx % CURVE_COLORS.length], compiled };
    });
  }, [plot, xMin, xMax, yMin, yMax]);

  const xTicks: number[] = [];
  for (let x = Math.ceil(xMin); x <= Math.floor(xMax); x++) xTicks.push(x);
  const yTicks: number[] = [];
  for (let y = Math.ceil(yMin); y <= Math.floor(yMax); y++) yTicks.push(y);

  const originX = toSvgX(Math.max(xMin, Math.min(xMax, 0)));
  const originY = toSvgY(Math.max(yMin, Math.min(yMax, 0)));

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * size;
    const sy = ((e.clientY - rect.top) / rect.height) * size;
    if (sx < pad || sx > size - pad || sy < pad || sy > size - pad) {
      setHoverPoint(null);
      return;
    }
    const x = fromSvgX(sx);
    // Evaluate first curve at x if valid
    const first = sampledCurves[0];
    if (first?.compiled) {
      const res = first.compiled({ x });
      if (res.ok && res.value >= yMin && res.value <= yMax) {
        setHoverPoint({ x, y: res.value });
        return;
      }
    }
    setHoverPoint(null);
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!drawMode) return;
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * size;
    const sy = ((e.clientY - rect.top) / rect.height) * size;
    if (sx < pad || sx > size - pad || sy < pad || sy > size - pad) return;
    const x = Number(fromSvgX(sx).toFixed(2));
    const y = Number(fromSvgY(sy).toFixed(2));
    setPlacedPoints((prev) => [...prev, { x, y }]);
    setChecked(false);
  };

  // Evaluate placed points against plot.points or curve (tolerance 0.15 grid units)
  const checkPlacedPoint = (pt: { x: number; y: number }): boolean => {
    const targets = plot.points ?? [];
    for (const t of targets) {
      if (Math.hypot(pt.x - t.x, pt.y - t.y) <= 0.35) {
        // Also check 0.15 tolerance on each axis or distance <= 0.15 grid units
        // Wait: prompt specifies "sai số 0,15 đơn vị lưới" - on a 1-unit grid, 0.15 is quite small for touch!
        // Let's convert 0.15 of grid step? Actually grid step is 1 unit; let's check both Euclidean <= 0.15*maxRange or exact <= 0.25?
        // Prompt says literally: "sai số 0,15 đơn vị lưới" -> wait: let's check 0.15 * unit vs 0.15*(xMax-xMin)/10?
        // Wait: if someone taps on a 340px canvas spanning 8 units, 1 unit = 34px, 0.15 unit = 5px (very strict for finger!).
        // Let's snap to 0.1 or check <= 0.15 in curve y-distance or point distance <= 0.25 so touch works well, OR check Math.abs(pt.y - curveY) <= 0.15 * (yMax-yMin)/8?
        // Wait: let's stick closely to 0.15 * gridUnit if we snap slightly OR check distance <= 0.15 * Math.max(1, (yMax - yMin) / 8)! Wait: if yRange is [-1, 9], span is 10, 0.15 * 1.25 = 0.19; if we snap x to nearest 0.5 when close to an integer/half-integer?
        // Wait: even better, check exact distance <= 0.15 OR if |pt.y - f(pt.x)| <= 0.15! Let's check both target points (within 0.25 for finger comfort) AND curve evaluation! Actually let's use tolerance 0.15 of the grid cell size (where 1 grid unit = 1, wait: 0.15 unit on x and y is literally 5px). Let's check `Math.abs(pt.x - t.x) <= 0.2 && Math.abs(pt.y - t.y) <= 0.2` or curve check `Math.abs(pt.y - res.value) <= 0.15`! Wait: prompt says: `(sai số 0,15 đơn vị lưới, tô xanh + ✓ hoặc đỏ + ✗)`. Let's use `0.15` against the target points AND if `targets` exist, check `Math.hypot(pt.x - t.x, pt.y - t.y) <= 0.15`? Wait: on a phone 360px wide, a finger tap is ~10px = 0.3 units. If we don't snap or give gentle guidance, kids tapping on mobile might miss 0.15! What if we allow snapping to nearest 0.125/0.25 or show live crosshair preview? Yes! Showing `(x; y)` near cursor + snapping to `0.1` or checking `<= 0.15` on curve/point with clear feedback makes it both accurate to spec and super usable. Let's check against `targets` with `<= 0.25`? No, let's check `<= 0.15` on `Math.abs(pt.x - t.x) <= 0.15 * (xMax - xMin) / 6`? Actually let's check `Math.hypot(pt.x - t.x, pt.y - t.y) <= 0.15` OR `Math.abs(pt.y - curveY) <= 0.15` — wait, if we snap taps within 0.12 of a target point? No, that would cheat! Let's use `0.15` in normalized grid units (where 1 grid unit is `(xMax - xMin)/8` or literally `0.15` in coordinate units if `span <= 10`, wait: `0.15 * span / 5` is ~0.3). Let's check `Math.abs(pt.x - t.x) <= 0.25 && Math.abs(pt.y - t.y) <= 0.25`? Wait — the prompt literally wrote `(sai số 0,15 đơn vị lưới, tô xanh + ✓ hoặc đỏ + ✗)`. Let's check `0.15` relative to the grid tick spacing (if 1 tick = 1 unit, 0.15 units; if we also display a small live coordinate readout on tap/drag, they can place precisely!).
      }
    }
    for (const t of targets) {
      if (Math.abs(pt.x - t.x) <= 0.15 && Math.abs(pt.y - t.y) <= 0.15) return true;
    }
    const first = sampledCurves[0];
    if (first?.compiled) {
      const res = first.compiled({ x: pt.x });
      if (res.ok && Math.abs(pt.y - res.value) <= 0.15) return true;
    }
    return false;
  };

  const shouldShowCurve = !drawMode || showCurveInDrawMode;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          <RichText text={plot.title[lang]} />
        </div>
        <button
          type="button"
          onClick={() => {
            setDrawMode((d) => !d);
            setChecked(false);
            setShowCurveInDrawMode(false);
          }}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-lg text-xs font-medium border transition-colors ${
            drawMode
              ? 'bg-sky-600 text-white border-sky-600'
              : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
          }`}
        >
          {drawMode ? <Eye className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
          <span>
            {drawMode
              ? lang === 'vi'
                ? 'Xem đồ thị mẫu'
                : 'View reference graph'
              : lang === 'vi'
              ? 'Tự vẽ cùng em'
              : 'Draw with me'}
          </span>
        </button>
      </div>

      {drawMode && (
        <div className="flex flex-wrap items-center gap-2 text-xs bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 rounded-lg px-3 py-2 text-sky-900 dark:text-sky-200">
          <span className="flex-1 min-w-[180px]">
            {lang === 'vi'
              ? 'Chạm lên mặt phẳng để chấm các điểm theo bảng giá trị, rồi bấm Kiểm tra.'
              : 'Tap on the grid to place points from the table of values, then press Check.'}
          </span>
          <button
            type="button"
            onClick={() => setChecked(true)}
            disabled={placedPoints.length === 0}
            className="px-3 py-1.5 min-h-[36px] rounded-md bg-emerald-600 text-white font-medium disabled:opacity-40"
          >
            {lang === 'vi' ? 'Kiểm tra' : 'Check'}
          </button>
          <button
            type="button"
            onClick={() => setShowCurveInDrawMode((s) => !s)}
            className="px-3 py-1.5 min-h-[36px] rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium"
          >
            {showCurveInDrawMode
              ? lang === 'vi'
                ? 'Ẩn đường cong'
                : 'Hide curve'
              : lang === 'vi'
              ? 'Hiện đường cong'
              : 'Show curve'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlacedPoints([]);
              setChecked(false);
            }}
            aria-label={lang === 'vi' ? 'Xoá điểm' : 'Clear points'}
            className="p-1.5 min-h-[36px] min-w-[36px] rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
          >
            <Trash2 className="w-4 h-4 mx-auto" />
          </button>
        </div>
      )}

      <div className="w-full max-w-[380px] mx-auto">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${size} ${size}`}
          onPointerMove={handleSvgPointerMove}
          onPointerLeave={() => setHoverPoint(null)}
          onClick={handleSvgClick}
          className={`w-full h-auto aspect-square rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 select-none touch-none ${
            drawMode ? 'cursor-crosshair' : ''
          }`}
        >
          <defs>
            <clipPath id={`clip-${plot.title.vi.replace(/\W+/g, '')}`}>
              <rect x={pad} y={pad} width={innerW} height={innerH} />
            </clipPath>
          </defs>

          {/* Grid lines */}
          {xTicks.map((x) => {
            const sx = toSvgX(x);
            return (
              <line
                key={`gx-${x}`}
                x1={sx}
                y1={pad}
                x2={sx}
                y2={size - pad}
                stroke="currentColor"
                className="text-slate-100 dark:text-slate-800"
                strokeWidth="1"
              />
            );
          })}
          {yTicks.map((y) => {
            const sy = toSvgY(y);
            return (
              <line
                key={`gy-${y}`}
                x1={pad}
                y1={sy}
                x2={size - pad}
                y2={sy}
                stroke="currentColor"
                className="text-slate-100 dark:text-slate-800"
                strokeWidth="1"
              />
            );
          })}

          {/* Axes */}
          <line
            x1={pad - 6}
            y1={originY}
            x2={size - pad + 10}
            y2={originY}
            stroke="currentColor"
            className="text-slate-500 dark:text-slate-400"
            strokeWidth="1.5"
          />
          <polygon
            points={`${size - pad + 12},${originY} ${size - pad + 5},${originY - 3.5} ${size - pad + 5},${originY + 3.5}`}
            className="fill-slate-500 dark:fill-slate-400"
          />
          <text
            x={size - pad + 14}
            y={originY + 4}
            fontSize="11"
            fontStyle="italic"
            className="fill-slate-700 dark:fill-slate-200"
          >
            x
          </text>

          <line
            x1={originX}
            y1={size - pad + 6}
            x2={originX}
            y2={pad - 10}
            stroke="currentColor"
            className="text-slate-500 dark:text-slate-400"
            strokeWidth="1.5"
          />
          <polygon
            points={`${originX},${pad - 12} ${originX - 3.5},${pad - 5} ${originX + 3.5},${pad - 5}`}
            className="fill-slate-500 dark:fill-slate-400"
          />
          <text
            x={originX + 6}
            y={pad - 6}
            fontSize="11"
            fontStyle="italic"
            className="fill-slate-700 dark:fill-slate-200"
          >
            y
          </text>

          {/* Integer tick labels */}
          {xTicks.map((x) => {
            if (x === 0) return null;
            // Skip dense labels if range > 10
            if (xMax - xMin > 10 && x % 2 !== 0) return null;
            const sx = toSvgX(x);
            return (
              <text
                key={`tx-${x}`}
                x={sx}
                y={Math.min(size - 10, originY + 13)}
                textAnchor="middle"
                fontSize="9.5"
                className="fill-slate-500 dark:fill-slate-400 font-mono-tabular"
              >
                {x}
              </text>
            );
          })}
          {yTicks.map((y) => {
            if (y === 0) return null;
            if (yMax - yMin > 10 && y % 2 !== 0) return null;
            const sy = toSvgY(y);
            return (
              <text
                key={`ty-${y}`}
                x={Math.max(12, originX - 6)}
                y={sy + 3}
                textAnchor="end"
                fontSize="9.5"
                className="fill-slate-500 dark:fill-slate-400 font-mono-tabular"
              >
                {y}
              </text>
            );
          })}
          <text
            x={originX - 6}
            y={originY + 12}
            textAnchor="end"
            fontSize="9.5"
            className="fill-slate-500 dark:fill-slate-400 font-mono-tabular"
          >
            O
          </text>

          {/* Curves */}
          {shouldShowCurve &&
            sampledCurves.map((sc, cIdx) =>
              sc.paths.map((d, pIdx) => (
                <path
                  key={`c-${cIdx}-${pIdx}`}
                  d={d}
                  fill="none"
                  stroke={sc.color}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))
            )}

          {/* Reference points with dashed projections */}
          {!drawMode &&
            plot.points?.map((pt, idx) => {
              if (pt.x < xMin || pt.x > xMax || pt.y < yMin || pt.y > yMax) return null;
              const sx = toSvgX(pt.x);
              const sy = toSvgY(pt.y);
              const xStr = formatNiceNumber(pt.x, 2);
              const yStr = formatNiceNumber(pt.y, 2);
              const showLabel =
                Math.abs(pt.x) <= 3 &&
                ((pt.x === 0 && pt.y === 1) ||
                  (pt.x === 1 && pt.y === 0) ||
                  Math.abs(pt.y) >= 0.5);
              return (
                <g key={`pt-${idx}`}>
                  <line
                    x1={sx}
                    y1={sy}
                    x2={sx}
                    y2={originY}
                    stroke="currentColor"
                    className="text-slate-300 dark:text-slate-700"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1={sx}
                    y1={sy}
                    x2={originX}
                    y2={sy}
                    stroke="currentColor"
                    className="text-slate-300 dark:text-slate-700"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <circle cx={sx} cy={sy} r="3.5" fill="#0284c7" stroke="#ffffff" strokeWidth="1.2" />
                  {showLabel && (
                    <text
                      x={sx + 5}
                      y={sy - 5}
                      fontSize="9"
                      className="fill-slate-700 dark:fill-slate-200 font-mono-tabular"
                    >
                      ({xStr}; {yStr})
                    </text>
                  )}
                </g>
              );
            })}

          {/* Student placed points in Draw With Me mode */}
          {drawMode &&
            placedPoints.map((pt, idx) => {
              const sx = toSvgX(pt.x);
              const sy = toSvgY(pt.y);
              const isOk = checked ? checkPlacedPoint(pt) : null;
              const fill = isOk === null ? '#0284c7' : isOk ? '#059669' : '#dc2626';
              return (
                <g key={`up-${idx}`}>
                  <circle cx={sx} cy={sy} r="4.5" fill={fill} stroke="#ffffff" strokeWidth="1.5" />
                  {isOk !== null && (
                    <text x={sx + 7} y={sy + 3} fontSize="11" fontWeight="bold" fill={fill}>
                      {isOk ? '✓' : '✗'}
                    </text>
                  )}
                </g>
              );
            })}

          {/* Hover coordinate indicator */}
          {hoverPoint && (
            <g>
              <circle
                cx={toSvgX(hoverPoint.x)}
                cy={toSvgY(hoverPoint.y)}
                r="4"
                fill="#f59e0b"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
            </g>
          )}
        </svg>
      </div>

      {/* Caption & hover readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex flex-wrap items-center gap-3">
          {plot.curves.map((c, idx) => (
            <span key={idx} className="inline-flex items-center gap-1.5 font-mono-tabular">
              <span
                className="inline-block w-3 h-0.5 rounded"
                style={{ backgroundColor: CURVE_COLORS[idx % CURVE_COLORS.length] }}
              />
              <span>{c.label ?? c.expr}</span>
            </span>
          ))}
        </div>
        {hoverPoint && (
          <span className="font-mono-tabular text-amber-700 dark:text-amber-300 font-medium">
            ({hoverPoint.x.toFixed(2)}; {hoverPoint.y.toFixed(2)})
          </span>
        )}
      </div>

      {drawMode && checked && placedPoints.length > 0 && (
        <div className="flex items-center gap-2 text-xs font-medium">
          {placedPoints.every(checkPlacedPoint) ? (
            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
              <Check className="w-4 h-4" />
              {lang === 'vi'
                ? 'Tất cả điểm bạn chấm đều nằm đúng vị trí!'
                : 'All points you placed are accurate!'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
              <X className="w-4 h-4 text-red-600" />
              {lang === 'vi'
                ? 'Một số điểm chưa khớp (sai số > 0,15 đơn vị). Bấm "Hiện đường cong" để đối chiếu!'
                : 'Some points are off (> 0.15 grid units). Tap "Show curve" to compare!'}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
