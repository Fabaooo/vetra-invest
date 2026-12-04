"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { CASH_COLOR, CASH_ID, getAsset } from "@/lib/assets/catalog";
import { assistantPost, assistantStatus, fetchHistory, useQuotes } from "@/lib/client/api";
import { formatDateTime, formatMoney, formatPercent, formatPrice, formatQuantity, formatSignedMoney } from "@/lib/format";
import type { Period, PricePoint } from "@/lib/market/types";
import { assetLabel, evolution, explainPortfolio, valuePortfolio, type Portfolio } from "@/lib/portfolio/portfolio";
import { storage } from "@/lib/portfolio/storage";
import { formattersForSpan } from "./charts/axis";
import { DonutChart } from "./charts/DonutChart";
import { TimeSeriesChart } from "./charts/TimeSeriesChart";
import { ProviderError } from "./ProviderError";
import { useApp } from "./providers";
import { Button, Card, Change, DemoBadge, SimBadge, Skeleton } from "./ui";

function periodSince(createdAt: string): Period {
  const days = (Date.now() - new Date(createdAt).getTime()) / 86_400_000;
  return days <= 1 ? "24h" : days <= 7 ? "7d" : days <= 30 ? "30d" : "1y";
}

export function PortfolioView() {
  const { mode, ready } = useApp();
  const [portfolio, setPortfolio] = useState<Portfolio | null | undefined>(undefined);

  useEffect(() => {
    if (ready) setPortfolio(storage.loadPortfolio(mode));
  }, [mode, ready]);

  if (portfolio === undefined) return null;
  if (portfolio === null) {
    const other = storage.loadPortfolio(mode === "demo" ? "live" : "demo");
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 text-center">
        <h1 className="text-xl font-bold sm:text-2xl">Minha carteira</h1>
        <p className="mt-2 text-muted">
          Você ainda não tem uma carteira simulada{mode === "demo" ? " no modo demonstrativo" : ""}. Responda algumas perguntas e a Vetra monta uma
          distribuição de acordo com o seu perfil.
        </p>
        <Link href="/perfil" className="mt-5 inline-flex rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-ink hover:bg-brand-strong">
          Simular minha carteira
        </Link>
        {other && (
          <p className="mt-4 text-sm text-muted">
            Existe uma carteira salva no {mode === "demo" ? "modo com cotações reais" : "modo demonstrativo"}. As duas simulações ficam separadas.
          </p>
        )}
      </div>
    );
  }
  return <PortfolioDetails portfolio={portfolio} />;
}

function PortfolioDetails({ portfolio: p }: { portfolio: Portfolio }) {
  const { mode } = useApp();
  const needsQuotes = p.positions.some((x) => x.assetId !== CASH_ID);
  const { state, reload } = useQuotes("BRL", mode);
  const quotes = state.status === "ok" ? state.data : null;
  const valuation = useMemo(
    () => valuePortfolio(p, needsQuotes ? quotes?.quotes ?? null : []),
    [p, quotes, needsQuotes],
  );
  const loading = needsQuotes && state.status === "loading";
  const failed = needsQuotes && state.status === "error";

  useEffect(() => {
    const t = setInterval(() => reload(), 60_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const unavailable = !loading && valuation.currentValue === null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-5">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold sm:text-2xl">Minha carteira</h1>
        <SimBadge />
        {p.mode === "demo" && <DemoBadge />}
        <span className="text-sm text-muted">Perfil {p.profileLabel}</span>
        <div className="ml-auto flex gap-2">
          {needsQuotes && (
            <Button variant="secondary" onClick={reload} disabled={loading}>
              Atualizar cotações
            </Button>
          )}
          <Link href="/perfil" className="inline-flex items-center rounded-lg border border-line px-4 py-2 text-sm font-semibold hover:border-brand">
            Refazer perfil
          </Link>
        </div>
      </div>

      {failed && state.status === "error" && (
        <div className="mb-4">
          <ProviderError error={state.error} onRetry={reload} />
        </div>
      )}
      {!failed && valuation.missing.length > 0 && !loading && (
        <div className="mb-4">
          <ProviderError
            error={{
              code: "unavailable",
              message: `Sem cotação para ${valuation.missing.map((id) => getAsset(id)?.symbol ?? id).join(", ")}. Quantidades e preços de entrada continuam salvos.`,
            }}
            onRetry={reload}
          />
        </div>
      )}

      {/* Números principais */}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Valor inicial" value={formatMoney(valuation.initialValue)} sub={`Criada em ${formatDateTime(p.createdAt)}`} />
        <Stat
          label="Valor atual"
          value={loading ? null : valuation.currentValue !== null ? formatMoney(valuation.currentValue) : "Indisponível"}
          muted={unavailable}
          sub={quotes && needsQuotes ? `Cotações de ${formatDateTime(quotes.updatedAt)}` : !needsQuotes ? "Saldo em reais não oscila" : undefined}
        />
        <Stat
          label="Variação em R$"
          value={loading ? null : valuation.change !== null ? formatSignedMoney(valuation.change) : "Indisponível"}
          muted={unavailable}
          tone={valuation.change === null ? undefined : valuation.change > 0.004 ? "up" : valuation.change < -0.004 ? "down" : undefined}
        />
        <Stat
          label="Variação em %"
          node={loading ? null : valuation.changePct !== null ? <Change value={valuation.changePct} size="lg" /> : <span className="text-base text-muted">Indisponível</span>}
        />
      </dl>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Card className="min-w-0 p-4 sm:p-5">
          <h2 className="mb-3 text-lg font-semibold">Distribuição por ativo</h2>
          <DonutChart
            ariaLabel={`Distribuição: ${p.positions.map((x) => `${assetLabel(x.assetId)} ${formatPercent(x.weightBp / 100, 0)}`).join(", ")}`}
            slices={p.positions.map((x) => ({
              id: x.assetId,
              label: assetLabel(x.assetId),
              color: x.assetId === CASH_ID ? CASH_COLOR : getAsset(x.assetId)?.color ?? "#888",
              value: x.weightBp / 10_000,
            }))}
          />
        </Card>
        <Evolution p={p} />
      </div>

      {/* Tabela de posições */}
      <Card className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <caption className="px-4 pt-4 text-left text-lg font-semibold">Posições</caption>
          <thead className="text-left text-xs text-muted">
            <tr className="border-b border-line">
              <th scope="col" className="px-4 py-2 font-medium">Ativo</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">%</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Valor inicial</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Preço de entrada</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Quantidade simulada</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Preço atual</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Valor atual</th>
              <th scope="col" className="px-4 py-2 text-right font-medium">Variação</th>
            </tr>
          </thead>
          <tbody>
            {valuation.positions.map((v) => {
              const x = v.position;
              const a = getAsset(x.assetId);
              const cash = x.assetId === CASH_ID;
              return (
                <tr key={x.assetId} className="border-b border-line/60 last:border-0" data-position={x.assetId}>
                  <td className="px-4 py-2.5">
                    <span className="flex items-center gap-2">
                      <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: cash ? CASH_COLOR : a?.color }} />
                      <span>
                        <span className="block font-medium">{assetLabel(x.assetId)}</span>
                        <span className="block text-xs text-muted">{cash ? "Saldo fictício em reais" : a?.category === "stablecoin" ? "Stablecoin (acompanha o dólar)" : "Criptoativo"}</span>
                      </span>
                    </span>
                  </td>
                  <td className="num px-3 py-2.5 text-right">{formatPercent(x.weightBp / 100, x.weightBp % 100 ? 2 : 0)}</td>
                  <td className="num px-3 py-2.5 text-right">{formatMoney(x.amountCents / 100)}</td>
                  <td className="num px-3 py-2.5 text-right">{cash ? "—" : formatPrice(x.entryPrice, "BRL")}</td>
                  <td className="num px-3 py-2.5 text-right">{cash ? formatMoney(x.quantity) : formatQuantity(x.quantity, a?.symbol ?? "")}</td>
                  <td className="num px-3 py-2.5 text-right">
                    {cash ? "—" : loading ? <Skeleton className="ml-auto h-4 w-16" /> : v.currentPrice !== null ? formatPrice(v.currentPrice, "BRL") : <span className="text-muted">Indisponível</span>}
                  </td>
                  <td className="num px-3 py-2.5 text-right">
                    {loading && !cash ? <Skeleton className="ml-auto h-4 w-16" /> : v.currentValue !== null ? formatMoney(v.currentValue) : <span className="text-muted">Indisponível</span>}
                  </td>
                  <td className="px-4 py-2.5 text-right">{cash ? <span className="text-muted">—</span> : loading ? null : <Change value={v.changePct} />}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="border-t border-line px-4 py-2 text-xs text-muted">
          Montada com cotações de {p.quoteSource}, em {formatDateTime(p.quotesAt)}.{" "}
          {needsQuotes && quotes && `Avaliação atual: ${quotes.source}, ${formatDateTime(quotes.updatedAt)}${quotes.stale ? " (últimos dados obtidos)" : ""}.`}
        </p>
      </Card>

      <Explanation p={p} />

      <p className="mt-6 text-xs text-muted">
        Esta é uma simulação com dinheiro fictício: nenhuma ordem é enviada a corretoras. A carteira fica salva somente neste navegador, neste dispositivo.
      </p>
    </div>
  );
}

function Stat({
  label,
  value,
  node,
  sub,
  muted,
  tone,
}: {
  label: string;
  value?: string | null;
  node?: ReactNode;
  sub?: string;
  muted?: boolean;
  tone?: "up" | "down";
}) {
  return (
    <Card className="p-3 sm:p-4">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`num mt-1 text-lg font-bold sm:text-xl ${muted ? "text-muted" : tone === "up" ? "text-up" : tone === "down" ? "text-down" : ""}`}>
        {node !== undefined ? node ?? <Skeleton className="h-7 w-28" /> : value === null ? <Skeleton className="h-7 w-28" /> : value}
      </dd>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </Card>
  );
}

function Evolution({ p }: { p: Portfolio }) {
  const { mode } = useApp();
  const [series, setSeries] = useState<PricePoint[] | null | "error" | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    const assets = p.positions.filter((x) => x.assetId !== CASH_ID).map((x) => x.assetId);
    const period = periodSince(p.createdAt);
    Promise.all(assets.map((id) => fetchHistory(id, "BRL", period, mode).then((h) => [id, h.points] as const)))
      .then((entries) => alive && setSeries(evolution(p, Object.fromEntries(entries)) ?? "error"))
      .catch(() => alive && setSeries("error"));
    return () => {
      alive = false;
    };
  }, [p, mode]);

  let body;
  if (series === undefined) body = <Skeleton className="h-[260px] w-full" />;
  else if (series === "error" || series === null) {
    body = <p className="py-10 text-center text-sm text-muted">Evolução indisponível: o histórico de preços não pôde ser carregado agora.</p>;
  } else if (series.length < 3) {
    body = (
      <p className="py-10 text-center text-sm text-muted">
        A carteira foi criada há pouco. A evolução aparece conforme novas cotações forem registradas pelo provedor.
      </p>
    );
  } else {
    const f = formattersForSpan(series[series.length - 1][0] - series[0][0]);
    body = (
      <TimeSeriesChart
        xs={series.map((s) => s[0])}
        series={[{ id: "saldo", label: "Saldo", color: "#2dd4bf", values: series.map((s) => s[1]) }]}
        yFormat={(v) => formatMoney(v)}
        yTickFormat={(v) => formatMoney(v).replace(/,00$/, "")}
        xTickFormat={f.tick}
        tooltipTitle={f.title}
        ariaLabel="Evolução do saldo da carteira desde a criação, em reais"
        height={260}
        area
      />
    );
  }
  return (
    <Card className="min-w-0 p-4 sm:p-5">
      <h2 className="text-lg font-semibold">Evolução do saldo</h2>
      <p className="mb-2 text-xs text-muted">Desde a criação ({formatDateTime(p.createdAt)}), calculada com as quantidades registradas.</p>
      {body}
    </Card>
  );
}

function Explanation({ p }: { p: Portfolio }) {
  const lines = useMemo(() => explainPortfolio(p), [p]);
  const [ai, setAi] = useState(false);
  const [aiText, setAiText] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");

  useEffect(() => {
    assistantStatus().then(setAi);
  }, []);

  async function ask() {
    setState("busy");
    try {
      const r = await assistantPost<{ text: string | null }>({ action: "explain", portfolio: p });
      if (r.text) {
        setAiText(r.text);
        setState("idle");
      } else setState("error");
    } catch {
      setState("error");
    }
  }

  return (
    <Card className="mt-4 p-4 sm:p-5">
      <h2 className="text-lg font-semibold">Por que esta distribuição?</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      {ai && (
        <div className="mt-4 border-t border-line pt-3">
          {aiText ? (
            <>
              <p className="text-xs font-semibold text-brand">Explicação do assistente com IA</p>
              <p className="mt-1 text-sm">{aiText}</p>
              <p className="mt-1 text-xs text-muted">Os percentuais são calculados pelas regras da Vetra; a IA apenas explica.</p>
            </>
          ) : (
            <Button variant="secondary" onClick={ask} disabled={state === "busy"}>
              {state === "busy" ? "Gerando explicação…" : "Explicar com o assistente"}
            </Button>
          )}
          {state === "error" && <p className="mt-2 text-xs text-down">Não foi possível obter uma explicação confiável agora. A explicação acima continua válida.</p>}
        </div>
      )}
    </Card>
  );
}
