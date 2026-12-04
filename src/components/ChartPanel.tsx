"use client";

import { useMemo, useState } from "react";
import { ASSETS, getAsset } from "@/lib/assets/catalog";
import { useHistory } from "@/lib/client/api";
import { formatDateTime, formatPrice, formatSignedPercent, type Currency } from "@/lib/format";
import { compareSeries } from "@/lib/market/comparison";
import { PERIODS, type Period } from "@/lib/market/types";
import { axisFormatters } from "./charts/axis";
import { TimeSeriesChart } from "./charts/TimeSeriesChart";
import { ProviderError } from "./ProviderError";
import { useApp } from "./providers";
import { Card, Change, DemoBadge, Segmented, Skeleton } from "./ui";

/** Cores das curvas da comparação (paleta categórica validada para o fundo escuro). */
const COMPARE_COLORS = ["#00a888", "#e76624"];
const PRICE_COLOR = "#2dd4bf";

type View = "price" | "compare";

function compactAxisMoney(currency: Currency) {
  return (v: number) => {
    const abs = Math.abs(v);
    if (abs >= 1000)
      return new Intl.NumberFormat("pt-BR", { style: "currency", currency, notation: "compact", maximumFractionDigits: 1 }).format(v);
    return formatPrice(v, currency);
  };
}

export function ChartPanel({ assetId, initialView = "price" }: { assetId: string; initialView?: View }) {
  const { currency, mode } = useApp();
  const asset = getAsset(assetId)!;
  const [view, setView] = useState<View>(initialView);
  const [period, setPeriod] = useState<Period>("7d");
  const defaultOther = assetId === "bitcoin" ? "ethereum" : "bitcoin";
  const [otherId, setOtherId] = useState(defaultOther);
  const other = otherId === assetId ? defaultOther : otherId;

  const main = useHistory(assetId, currency, period, mode);
  const second = useHistory(view === "compare" ? other : null, currency, period, mode);
  const fmt = axisFormatters(period);
  const otherAsset = getAsset(other)!;

  const comparison = useMemo(() => {
    if (view !== "compare" || main.state.status !== "ok" || second.state.status !== "ok") return null;
    return compareSeries({ [assetId]: main.state.data.points, [other]: second.state.data.points });
  }, [view, main.state, second.state, assetId, other]);

  const err = main.state.status === "error" ? main.state.error : view === "compare" && second.state.status === "error" ? second.state.error : null;
  const loading = main.state.status === "loading" || (view === "compare" && second.state.status === "loading");
  const meta = main.state.status === "ok" ? main.state.data : null;
  const periodLabel = PERIODS.find((p) => p.id === period)!.label;

  let chart = null;
  let summary = null;
  if (!loading && !err && meta) {
    if (view === "price") {
      const pts = meta.points;
      const first = pts[0][1];
      const last = pts[pts.length - 1][1];
      summary = (
        <p className="text-sm text-muted">
          Variação em {periodLabel}: <Change value={(last / first - 1) * 100} />
        </p>
      );
      chart = (
        <TimeSeriesChart
          xs={pts.map((p) => p[0])}
          series={[{ id: assetId, label: `${asset.symbol} em ${currency === "BRL" ? "R$" : "US$"}`, color: PRICE_COLOR, values: pts.map((p) => p[1]) }]}
          yFormat={(v) => formatPrice(v, currency)}
          yTickFormat={compactAxisMoney(currency)}
          xTickFormat={fmt.tick}
          tooltipTitle={fmt.title}
          ariaLabel={`Gráfico de preço de ${asset.name} em ${currency}, últimos ${periodLabel}. Use as setas para percorrer os pontos.`}
          area
        />
      );
    } else if (comparison) {
      const ids = [assetId, other];
      const labels = [asset, otherAsset].map((a) => a.symbol);
      summary = (
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm" aria-label="Legenda da comparação">
          {ids.map((id, i) => (
            <li key={id} className="flex items-center gap-2">
              <span aria-hidden="true" className="inline-block h-0.5 w-5 rounded" style={{ background: COMPARE_COLORS[i], height: 3 }} />
              <span className="font-medium">{getAsset(id)!.name} ({labels[i]})</span>
              <Change value={comparison.totals[id]} />
            </li>
          ))}
        </ul>
      );
      chart = (
        <TimeSeriesChart
          xs={comparison.rows.map((r) => r.t)}
          series={ids.map((id, i) => ({ id, label: labels[i], color: COMPARE_COLORS[i], values: comparison.rows.map((r) => r.values[id]) }))}
          yFormat={(v) => formatSignedPercent(v)}
          yTickFormat={(v) => formatSignedPercent(v, Math.abs(v) < 10 && v % 1 ? 1 : 0)}
          xTickFormat={fmt.tick}
          tooltipTitle={fmt.title}
          ariaLabel={`Comparação de desempenho entre ${asset.name} e ${otherAsset.name}: variação percentual acumulada desde ${formatDateTime(comparison.start)}.`}
          zeroLine
        />
      );
    }
  }

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented<View>
          label="Tipo de gráfico"
          value={view}
          onChange={setView}
          options={[
            { id: "price", label: "Preço" },
            { id: "compare", label: "Comparar desempenho", short: "Comparar" },
          ]}
        />
        <Segmented<Period>
          label="Período"
          value={period}
          onChange={setPeriod}
          size="sm"
          options={PERIODS.map((p) => ({ id: p.id, label: p.label, short: p.id === "24h" ? "24h" : p.id === "1y" ? "1a" : p.id.replace("d", "d") }))}
        />
      </div>

      {view === "compare" && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">
            {asset.name} ({asset.symbol}) comparado com
          </span>
          <label className="sr-only" htmlFor={`cmp-${assetId}`}>
            Ativo para comparar
          </label>
          <select
            id={`cmp-${assetId}`}
            value={other}
            onChange={(e) => setOtherId(e.target.value)}
            className="rounded-lg border border-line bg-bg px-2 py-1.5 text-sm"
          >
            {ASSETS.filter((a) => a.id !== assetId).map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.symbol})
              </option>
            ))}
          </select>
        </div>
      )}

      <p className="mt-3 text-xs text-muted">
        {view === "price"
          ? `Preço de ${asset.symbol} em ${currency === "BRL" ? "reais (R$)" : "dólares (US$)"} — últimos ${periodLabel}.`
          : `Desempenho: variação percentual acumulada no mesmo intervalo, com as duas curvas partindo de 0%${comparison ? ` em ${formatDateTime(comparison.start)}` : ""}. Mostra quanto cada ativo subiu ou caiu, não o preço.`}
      </p>

      <div className="mt-2 min-h-6">{summary}</div>
      <div className="mt-2" aria-busy={loading}>
        {loading && <Skeleton className="h-[300px] w-full" />}
        {err && <ProviderError error={err} onRetry={() => (main.state.status === "error" ? main.reload() : second.reload())} />}
        {chart}
      </div>

      {meta && !err && (
        <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
          {meta.mode === "demo" && <DemoBadge />}
          <span>
            Fonte: {meta.source} · Atualizado em {formatDateTime(meta.updatedAt)}
            {meta.stale && " · provedor indisponível, exibindo os últimos dados obtidos"}
          </span>
        </p>
      )}
    </Card>
  );
}
