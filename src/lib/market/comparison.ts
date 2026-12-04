import type { PricePoint } from "./types";

/**
 * Comparação de desempenho: converte séries de preço em variação percentual
 * acumulada a partir de um ponto inicial comum. Todas as curvas começam em 0%
 * na mesma data.
 */

export interface ComparisonRow {
  t: number;
  /** variação % acumulada por id de ativo (null se não houver preço até t) */
  values: Record<string, number | null>;
}

export interface ComparisonResult {
  start: number;
  end: number;
  rows: ComparisonRow[];
  /** variação final de cada ativo no intervalo */
  totals: Record<string, number>;
}

/** Último preço com timestamp <= t (séries ordenadas). */
export function priceAt(points: PricePoint[], t: number): number | null {
  let lo = 0;
  let hi = points.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (points[mid][0] <= t) {
      ans = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return ans >= 0 ? points[ans][1] : null;
}

export function compareSeries(series: Record<string, PricePoint[]>): ComparisonResult | null {
  const ids = Object.keys(series);
  if (ids.length === 0 || ids.some((id) => series[id].length < 2)) return null;
  const sorted: Record<string, PricePoint[]> = {};
  for (const id of ids) sorted[id] = [...series[id]].sort((a, b) => a[0] - b[0]);

  // Ponto inicial comum: o início mais tardio entre as séries.
  const start = Math.max(...ids.map((id) => sorted[id][0][0]));
  const end = Math.min(...ids.map((id) => sorted[id][sorted[id].length - 1][0]));
  if (end <= start) return null;

  const bases: Record<string, number> = {};
  for (const id of ids) bases[id] = priceAt(sorted[id], start) as number;

  // Eixo de tempo: união dos timestamps dentro do intervalo comum.
  const times = new Set<number>([start, end]);
  for (const id of ids) for (const [t] of sorted[id]) if (t > start && t < end) times.add(t);
  const axis = [...times].sort((a, b) => a - b);

  const rows: ComparisonRow[] = axis.map((t) => {
    const values: Record<string, number | null> = {};
    for (const id of ids) {
      const p = priceAt(sorted[id], t);
      values[id] = p === null ? null : t === start ? 0 : (p / bases[id] - 1) * 100;
    }
    return { t, values };
  });

  const totals: Record<string, number> = {};
  for (const id of ids) totals[id] = rows[rows.length - 1].values[id] ?? 0;
  return { start, end, rows, totals };
}
