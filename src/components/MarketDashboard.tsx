"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ASSETS, getAsset, searchAssets, type CategoryFilter } from "@/lib/assets/catalog";
import { useQuotes } from "@/lib/client/api";
import { formatCompactMoney, formatDateTime, formatPrice } from "@/lib/format";
import type { Quote } from "@/lib/market/types";
import { ChartPanel } from "./ChartPanel";
import { ProviderError } from "./ProviderError";
import { useApp } from "./providers";
import { Card, Change, cx, DemoBadge, Segmented, Skeleton } from "./ui";

type SortKey = "marketCap" | "change24h" | "price" | "volume24h" | "name";

const SORTS: { id: SortKey; label: string }[] = [
  { id: "marketCap", label: "Capitalização de mercado" },
  { id: "volume24h", label: "Volume em 24h" },
  { id: "change24h", label: "Variação em 24h" },
  { id: "price", label: "Preço" },
  { id: "name", label: "Nome (A–Z)" },
];

function sortValue(q: Quote | undefined, key: Exclude<SortKey, "name">): number {
  const v = q?.[key];
  return typeof v === "number" ? v : -Infinity;
}

export function MarketDashboard() {
  const { currency, mode } = useApp();
  const { state, reload } = useQuotes(currency, mode);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<CategoryFilter>("all");
  const [sort, setSort] = useState<SortKey>("marketCap");
  const [selected, setSelected] = useState("bitcoin");

  const quotes = state.status === "ok" ? state.data : state.status === "loading" ? state.data : undefined;
  const byId = useMemo(() => new Map((quotes?.quotes ?? []).map((q) => [q.id, q])), [quotes]);

  const rows = useMemo(() => {
    const list = searchAssets(query, filter);
    return list.sort((a, b) =>
      sort === "name" ? a.name.localeCompare(b.name, "pt-BR") : sortValue(byId.get(b.id), sort) - sortValue(byId.get(a.id), sort),
    );
  }, [query, filter, sort, byId]);

  const selectedAsset = getAsset(selected) ?? ASSETS[0];
  const selQuote = byId.get(selectedAsset.id);

  return (
    <div className="mx-auto max-w-6xl px-4 py-5">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">Mercado de criptoativos</h1>
          <p className="text-sm text-muted">Quanto vale, como mudou e como se compara — tudo no mesmo painel.</p>
        </div>
        <Link
          href="/perfil"
          className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-ink hover:bg-brand-strong"
        >
          Simular minha carteira <span aria-hidden="true">→</span>
        </Link>
      </div>

      {/* Busca, filtro e ordenação */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 basis-56">
          <label htmlFor="busca" className="sr-only">
            Buscar ativo por nome ou símbolo
          </label>
          <input
            id="busca"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nome ou símbolo (ex.: Bitcoin, BTC)"
            autoComplete="off"
            className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm placeholder:text-muted/70"
          />
        </div>
        <Segmented<CategoryFilter>
          label="Filtrar por categoria"
          value={filter}
          onChange={setFilter}
          size="sm"
          options={[
            { id: "all", label: "Todos" },
            { id: "crypto", label: "Criptoativos" },
            { id: "stablecoin", label: "Stablecoins" },
          ]}
        />
        <label className="flex items-center gap-2 text-sm text-muted">
          <span className="hidden sm:inline">Ordenar por</span>
          <span className="sr-only sm:hidden">Ordenar por</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="rounded-lg border border-line bg-surface px-2 py-2 text-sm text-ink"
          >
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {state.status === "error" && (
        <div className="mb-4">
          <ProviderError error={state.error} onRetry={reload} />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* Gráfico do ativo selecionado */}
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-lg font-semibold">
              {selectedAsset.name} <span className="text-muted">({selectedAsset.symbol})</span>
            </h2>
            {selQuote?.price != null ? (
              <>
                <span className="num text-2xl font-bold">{formatPrice(selQuote.price, currency)}</span>
                <span className="flex items-center gap-1 text-sm text-muted">
                  24h: <Change value={selQuote.change24h} size="lg" />
                </span>
              </>
            ) : state.status === "loading" ? (
              <Skeleton className="h-7 w-40" />
            ) : (
              <span className="text-sm text-muted">Preço indisponível</span>
            )}
            <Link href={`/ativo/${selectedAsset.id}`} className="ml-auto text-sm text-brand hover:underline">
              Ver detalhes de {selectedAsset.symbol} →
            </Link>
          </div>
          <ChartPanel key={selectedAsset.id} assetId={selectedAsset.id} />
        </div>

        {/* Lista de ativos */}
        <Card className="min-w-0 overflow-hidden">
          <table className="w-full text-sm">
            <caption className="sr-only">Cotações dos criptoativos em {currency}</caption>
            <thead className="border-b border-line text-left text-xs text-muted">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">Ativo</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Preço</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">24h</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => {
                const q = byId.get(a.id);
                const isSel = a.id === selectedAsset.id;
                return (
                  <tr key={a.id} className={cx("border-b border-line/60 last:border-0", isSel && "bg-surface-2")} data-asset={a.id}>
                    <td className="px-2 py-2.5 sm:px-3">
                      <button
                        type="button"
                        onClick={() => setSelected(a.id)}
                        aria-pressed={isSel}
                        className="flex w-full items-center gap-2 text-left"
                        title={`Ver gráfico de ${a.name}`}
                      >
                        <span aria-hidden="true" className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: a.color }} />
                        <span className="min-w-0">
                          <span className="block font-semibold">{a.symbol}</span>
                          <span className="block truncate text-xs text-muted">
                            {a.name}
                            {a.category === "stablecoin" && " · stablecoin"}
                          </span>
                        </span>
                      </button>
                    </td>
                    <td className="num px-2 py-2.5 text-right sm:px-3">
                      {q?.price != null ? formatPrice(q.price, currency) : state.status === "loading" ? <Skeleton className="ml-auto h-4 w-20" /> : <span className="text-muted">Indisponível</span>}
                      {q?.marketCap != null && (
                        <span className="hidden text-xs text-muted sm:block" title="Capitalização de mercado">
                          Cap. {formatCompactMoney(q.marketCap, currency)}
                        </span>
                      )}
                      {q?.volume24h != null && (
                        <span className="hidden text-xs text-muted sm:block" title="Volume negociado em 24 horas">
                          Vol. {formatCompactMoney(q.volume24h, currency)}
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-2.5 text-right sm:px-3">{q ? <Change value={q.change24h} /> : null}</td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-3 py-6 text-center text-muted">
                    Nenhum ativo encontrado para “{query}”.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <div className="border-t border-line px-3 py-2 text-xs text-muted">
            {quotes ? (
              <p className="flex flex-wrap items-center gap-2">
                {quotes.mode === "demo" && <DemoBadge />}
                <span>
                  Fonte: {quotes.source} · Atualizado em {formatDateTime(quotes.updatedAt)}
                  {quotes.stale && " · exibindo os últimos dados obtidos"}
                </span>
              </p>
            ) : state.status === "error" ? (
              <p>Cotações indisponíveis no momento.</p>
            ) : (
              <p>Carregando cotações…</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
