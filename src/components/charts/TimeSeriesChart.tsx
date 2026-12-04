"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

/**
 * Gráfico de séries temporais em SVG, sem dependências externas.
 * - Crosshair + tooltip ao passar o cursor, tocar ou usar as setas do teclado.
 * - Linhas finas (2px), grade discreta, um único eixo Y.
 * Para trocar por uma biblioteca (ex.: Recharts), mantenha esta mesma interface.
 */

export interface ChartSeries {
  id: string;
  label: string;
  color: string;
  /** alinhado com `xs`; null = sem valor naquele instante */
  values: (number | null)[];
}

export interface TimeSeriesChartProps {
  xs: number[];
  series: ChartSeries[];
  yFormat: (v: number) => string;
  /** rótulo curto no eixo Y (pode ser mais compacto que o tooltip) */
  yTickFormat?: (v: number) => string;
  xTickFormat: (t: number) => string;
  tooltipTitle: (t: number) => string;
  ariaLabel: string;
  height?: number;
  /** desenha a linha de referência em 0 (comparação de desempenho) */
  zeroLine?: boolean;
  area?: boolean;
}

function niceStep(range: number, count: number): number {
  const raw = range / Math.max(1, count);
  const mag = Math.pow(10, Math.floor(Math.log10(raw || 1)));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
}

function nearestIndex(xs: number[], t: number): number {
  let lo = 0;
  let hi = xs.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (xs[mid] < t) lo = mid;
    else hi = mid;
  }
  return Math.abs(xs[lo] - t) <= Math.abs(xs[hi] - t) ? lo : hi;
}

export function TimeSeriesChart({
  xs,
  series,
  yFormat,
  yTickFormat = yFormat,
  xTickFormat,
  tooltipTitle,
  ariaLabel,
  height = 300,
  zeroLine,
  area,
}: TimeSeriesChartProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [idx, setIdx] = useState<number | null>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const update = () => setWidth(Math.max(280, Math.floor(el.clientWidth)));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const geo = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    for (const s of series)
      for (const v of s.values)
        if (v !== null && Number.isFinite(v)) {
          if (v < min) min = v;
          if (v > max) max = v;
        }
    if (zeroLine) {
      min = Math.min(min, 0);
      max = Math.max(max, 0);
    }
    if (!Number.isFinite(min)) {
      min = 0;
      max = 1;
    }
    if (max === min) {
      const pad = Math.abs(max) * 0.01 || 1;
      min -= pad;
      max += pad;
    }
    const step = niceStep(max - min, 4);
    const y0 = Math.floor(min / step) * step;
    const y1 = Math.ceil(max / step) * step;
    const ticks: number[] = [];
    for (let v = y0; v <= y1 + step / 2; v += step) ticks.push(Number(v.toPrecision(12)));
    const labelW = Math.max(...ticks.map((t) => yTickFormat(t).length)) * 6.6 + 12;
    const m = { top: 12, right: 12, bottom: 28, left: Math.min(120, Math.max(44, labelW)) };
    const iw = width - m.left - m.right;
    const ih = height - m.top - m.bottom;
    const tMin = xs[0] ?? 0;
    const tMax = xs[xs.length - 1] ?? 1;
    const sx = (t: number) => m.left + ((t - tMin) / (tMax - tMin || 1)) * iw;
    const sy = (v: number) => m.top + (1 - (v - y0) / (y1 - y0 || 1)) * ih;
    const nx = Math.max(2, Math.min(6, Math.floor(iw / 110)));
    const xTicks = Array.from({ length: nx }, (_, i) => tMin + ((tMax - tMin) * i) / (nx - 1));
    return { m, iw, ih, sx, sy, ticks, xTicks, y0 };
  }, [series, xs, width, height, zeroLine, yTickFormat]);

  const paths = useMemo(
    () =>
      series.map((s) => {
        let d = "";
        let pen = false;
        s.values.forEach((v, i) => {
          if (v === null || !Number.isFinite(v)) {
            pen = false;
            return;
          }
          d += `${pen ? "L" : "M"}${geo.sx(xs[i]).toFixed(1)},${geo.sy(v).toFixed(1)}`;
          pen = true;
        });
        return d;
      }),
    [series, xs, geo],
  );

  if (xs.length < 2) return null;

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left;
    const t = xs[0] + ((x - geo.m.left) / geo.iw) * (xs[xs.length - 1] - xs[0]);
    setIdx(nearestIndex(xs, t));
  };
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    const cur = idx ?? xs.length - 1;
    const stepBig = Math.max(1, Math.round(xs.length / 20));
    const next =
      e.key === "ArrowLeft" ? cur - 1 : e.key === "ArrowRight" ? cur + 1 : e.key === "PageDown" ? cur - stepBig : e.key === "PageUp" ? cur + stepBig : e.key === "Home" ? 0 : e.key === "End" ? xs.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    setIdx(Math.max(0, Math.min(xs.length - 1, next)));
  };

  const hx = idx !== null ? geo.sx(xs[idx]) : 0;
  const tipLeft = hx > width - 200;
  const singleArea = area && series.length === 1 ? paths[0] : "";
  const baseY = geo.sy(geo.y0);

  return (
    <div ref={wrap} className="relative w-full min-w-0 select-none" style={{ height }}>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={ariaLabel}
        tabIndex={0}
        className="touch-pan-y rounded-md"
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setIdx(null)}
        onKeyDown={onKey}
        onFocus={() => setIdx(xs.length - 1)}
        onBlur={() => setIdx(null)}
      >
        <defs>
          <linearGradient id="vetra-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={series[0]?.color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={series[0]?.color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {geo.ticks.map((t) => (
          <g key={t}>
            <line x1={geo.m.left} x2={width - geo.m.right} y1={geo.sy(t)} y2={geo.sy(t)} stroke="#22344d" strokeWidth={1} />
            <text x={geo.m.left - 8} y={geo.sy(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="#9fb0c6" className="num">
              {yTickFormat(t)}
            </text>
          </g>
        ))}
        {zeroLine && <line x1={geo.m.left} x2={width - geo.m.right} y1={geo.sy(0)} y2={geo.sy(0)} stroke="#9fb0c6" strokeDasharray="4 4" strokeWidth={1} />}
        {geo.xTicks.map((t, i) => (
          <text
            key={i}
            x={geo.sx(t)}
            y={height - 8}
            fontSize={11}
            fill="#9fb0c6"
            textAnchor={i === 0 ? "start" : i === geo.xTicks.length - 1 ? "end" : "middle"}
          >
            {xTickFormat(t)}
          </text>
        ))}
        {singleArea && (
          <path
            d={`${singleArea}L${geo.sx(xs[xs.length - 1]).toFixed(1)},${baseY}L${geo.sx(xs[0]).toFixed(1)},${baseY}Z`}
            fill="url(#vetra-area)"
          />
        )}
        {paths.map((d, i) => (
          <path key={series[i].id} d={d} fill="none" stroke={series[i].color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" className="chart-line" />
        ))}
        {idx !== null && (
          <g pointerEvents="none">
            <line x1={hx} x2={hx} y1={geo.m.top} y2={geo.m.top + geo.ih} stroke="#e6edf6" strokeOpacity={0.5} strokeWidth={1} />
            {series.map((s) => {
              const v = s.values[idx];
              return v === null || !Number.isFinite(v) ? null : (
                <circle key={s.id} cx={hx} cy={geo.sy(v)} r={4.5} fill={s.color} stroke="#0f1b2d" strokeWidth={2} />
              );
            })}
          </g>
        )}
      </svg>
      {idx !== null && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute top-2 z-10 min-w-40 rounded-lg border border-line bg-bg/95 px-3 py-2 text-xs shadow-lg"
          style={tipLeft ? { right: width - hx + 12 } : { left: hx + 12 }}
        >
          <p className="mb-1 font-medium text-muted">{tooltipTitle(xs[idx])}</p>
          {series.map((s) => {
            const v = s.values[idx];
            return (
              <p key={s.id} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full" style={{ background: s.color }} />
                  {s.label}
                </span>
                <span className="num font-semibold text-ink">{v === null || !Number.isFinite(v) ? "—" : yFormat(v)}</span>
              </p>
            );
          })}
        </div>
      )}
    </div>
  );
}
