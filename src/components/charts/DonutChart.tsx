"use client";

import { useState } from "react";
import { formatPercent } from "@/lib/format";

export interface DonutSlice {
  id: string;
  label: string;
  color: string;
  /** fração 0..1 */
  value: number;
}

/** Rosca de distribuição com legenda; a cor acompanha o ativo. */
export function DonutChart({ slices, ariaLabel }: { slices: DonutSlice[]; ariaLabel: string }) {
  const [hover, setHover] = useState<string | null>(null);
  const size = 180;
  const r = 70;
  const stroke = 26;
  const c = 2 * Math.PI * r;
  const gap = slices.length > 1 ? 2 : 0;
  let acc = 0;
  const active = slices.find((s) => s.id === hover);
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={ariaLabel} className="shrink-0">
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          {slices.map((s) => {
            const len = s.value * c;
            const el = (
              <circle
                key={s.id}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={hover === s.id ? stroke + 4 : stroke}
                strokeDasharray={`${Math.max(0, len - gap)} ${c}`}
                strokeDashoffset={-acc}
                onPointerEnter={() => setHover(s.id)}
                onPointerLeave={() => setHover(null)}
              />
            );
            acc += len;
            return el;
          })}
        </g>
        <text x="50%" y="47%" textAnchor="middle" fontSize={12} fill="#9fb0c6">
          {active ? active.label.replace(/ \(.+\)/, "") : "Distribuição"}
        </text>
        <text x="50%" y="59%" textAnchor="middle" fontSize={16} fontWeight={700} fill="#e6edf6" className="num">
          {active ? formatPercent(active.value * 100, 0) : `${slices.length} ${slices.length === 1 ? "item" : "itens"}`}
        </text>
      </svg>
      <ul className="grid w-full gap-1.5 text-sm" aria-label="Legenda da distribuição">
        {slices.map((s) => (
          <li
            key={s.id}
            className="flex items-center justify-between gap-3 rounded px-1"
            onPointerEnter={() => setHover(s.id)}
            onPointerLeave={() => setHover(null)}
          >
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className="inline-block h-3 w-3 rounded-sm" style={{ background: s.color }} />
              {s.label}
            </span>
            <span className="num font-semibold">{formatPercent(s.value * 100, s.value * 100 % 1 ? 2 : 0)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
