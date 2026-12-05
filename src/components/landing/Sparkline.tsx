import type { PricePoint } from "@/lib/market/types";

/** Minigráfico de linha com área em gradiente. Decorativo: o valor vem sempre em texto ao lado. */
export function Sparkline({
  points,
  width = 320,
  height = 96,
  color = "var(--color-brand)",
  id,
  animate = false,
}: {
  points: PricePoint[];
  width?: number;
  height?: number;
  color?: string;
  id: string;
  animate?: boolean;
}) {
  if (points.length < 2) return null;
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const pad = 4;
  const sx = (x: number) => ((x - x0) / (x1 - x0 || 1)) * width;
  const sy = (y: number) => pad + (1 - (y - y0) / (y1 - y0 || 1)) * (height - pad * 2);
  const line = points.map((p, i) => `${i ? "L" : "M"}${sx(p[0]).toFixed(1)} ${sy(p[1]).toFixed(1)}`).join(" ");
  const area = `${line} L${width} ${height} L0 ${height} Z`;
  const gid = `spark-${id}`;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true" className="block h-full w-full">
      <defs>
        <clipPath id={`${gid}-clip`}>
          <rect width={width} height={height} className={animate ? "animate-wipe" : undefined} />
        </clipPath>
        <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${gid}-clip)`}>
      <path d={area} fill={`url(#${gid})`} />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        className="chart-line"
      />
      </g>
    </svg>
  );
}
