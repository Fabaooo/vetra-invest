"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { ASSETS, getAsset } from "@/lib/assets/catalog";
import { useHistory, useQuotes } from "@/lib/client/api";
import { formatCompactMoney, formatPrice } from "@/lib/format";
import type { Quote } from "@/lib/market/types";
import { useApp } from "../providers";
import { Change, cx, DemoBadge, Segmented, Skeleton } from "../ui";
import { Sparkline } from "./Sparkline";

function useQuoteMap() {
  const { currency, mode } = useApp();
  const { state } = useQuotes(currency, mode);
  const snap = state.status === "ok" ? state.data : state.status === "loading" ? state.data : undefined;
  const map = useMemo(() => new Map((snap?.quotes ?? []).map((q) => [q.id, q])), [snap]);
  return { map, snap, status: state.status, currency };
}

function AssetDot({ color, size = 10 }: { color: string; size?: number }) {
  return <span aria-hidden="true" className="inline-block shrink-0 rounded-full" style={{ background: color, width: size, height: size }} />;
}

/** Painel "vidro" do topo: Bitcoin com gráfico real de 7 dias + três ativos. */
export function HeroPanel() {
  const { currency, mode } = useApp();
  const { map, snap, status } = useQuoteMap();
  const { state: hist } = useHistory("bitcoin", currency, "7d", mode);
  const btc = map.get("bitcoin");
  const points = hist.status === "ok" ? hist.data.points : [];
  const list = ASSETS.filter((a) => a.id !== "bitcoin").slice(0, 3);

  return (
    <div className="relative">
      <div aria-hidden="true" className="glow -right-24 -top-10 h-96 w-96 bg-brand/30" />
      <div aria-hidden="true" className="glow -bottom-24 -left-16 h-80 w-80 bg-sky-500/20" />

      <div className="glass animate-float relative rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-medium text-muted">
            <AssetDot color={getAsset("bitcoin")?.color ?? "#e76624"} />
            Bitcoin · BTC
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-up/30 bg-up/10 px-2 py-0.5 text-[11px] font-semibold text-up">
            <span aria-hidden="true" className="h-1.5 w-1.5 animate-pulse rounded-full bg-up" />
            {snap?.mode === "demo" ? "Demonstração" : "Ao vivo"}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          {btc?.price != null ? (
            <span className="num font-display text-3xl font-bold sm:text-4xl">{formatPrice(btc.price, currency)}</span>
          ) : status === "error" ? (
            <span className="text-muted">Cotação indisponível</span>
          ) : (
            <Skeleton className="h-9 w-48" />
          )}
          {btc && <Change value={btc.change24h} size="lg" />}
        </div>
        <p className="mt-1 text-xs text-muted">Últimos 7 dias</p>

        <div className="mt-3 h-28 sm:h-32">
          {points.length > 1 ? (
            <Sparkline id="hero" points={points} animate />
          ) : hist.status === "error" ? (
            <div className="flex h-full items-center justify-center text-xs text-muted">Gráfico indisponível no momento</div>
          ) : (
            <Skeleton className="h-full w-full rounded-xl" />
          )}
        </div>

        <ul className="mt-4 divide-y divide-line/70 rounded-2xl border border-line/70 bg-bg/40">
          {list.map((a) => {
            const q = map.get(a.id);
            return (
              <li key={a.id}>
                <Link href={`/ativo/${a.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2/60">
                  <AssetDot color={a.color} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{a.symbol}</span>
                    <span className="block truncate text-xs text-muted">{a.name}</span>
                  </span>
                  <span className="num text-right text-sm">
                    {q?.price != null ? formatPrice(q.price, currency) : <Skeleton className="h-4 w-16" />}
                  </span>
                  <span className="w-20 text-right">{q && <Change value={q.change24h} />}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="glass absolute -bottom-6 -left-4 hidden rounded-2xl px-4 py-3 sm:block lg:-left-10">
        <p className="text-[11px] uppercase tracking-wider text-muted">Carteira simulada</p>
        <p className="num font-display text-lg font-bold">R$ 10.000,00</p>
        <p className="text-[11px] text-brand">dinheiro fictício</p>
      </div>
    </div>
  );
}

/** Faixa de cotações que desliza continuamente (pausa ao passar o mouse). */
export function TickerStrip() {
  const { map, currency } = useQuoteMap();
  const items = ASSETS.map((a) => ({ a, q: map.get(a.id) }));
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center gap-10 pr-10" aria-hidden={hidden || undefined}>
      {items.map(({ a, q }) => (
        <li key={a.id} className="flex items-center gap-2 whitespace-nowrap text-sm">
          <AssetDot color={a.color} size={8} />
          <span className="font-semibold">{a.symbol}</span>
          <span className="num text-muted">{q?.price != null ? formatPrice(q.price, currency) : "—"}</span>
          {q && <Change value={q.change24h} label={!hidden} />}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="relative overflow-hidden border-y border-line/70 bg-surface/50 py-3">
      <h2 className="sr-only">Cotações em destaque</h2>
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-bg to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-bg to-transparent" />
      <div className="animate-marquee flex w-max">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

type Tab = "cap" | "gainers" | "losers" | "volume";

/** Tabela de preços ao vivo com abas: maiores, em alta, em queda e mais negociados (issue #8). */
export function LiveMarketTable() {
  const { map, snap, status, currency } = useQuoteMap();
  const [tab, setTab] = useState<Tab>("cap");

  const rows = useMemo(() => {
    const withQ = ASSETS.map((a) => ({ a, q: map.get(a.id) as Quote | undefined }));
    const num = (v: number | null | undefined) => (typeof v === "number" ? v : null);
    const sorted = [...withQ];
    if (tab === "cap") sorted.sort((x, y) => (num(y.q?.marketCap) ?? -Infinity) - (num(x.q?.marketCap) ?? -Infinity));
    if (tab === "gainers") sorted.sort((x, y) => (num(y.q?.change24h) ?? -Infinity) - (num(x.q?.change24h) ?? -Infinity));
    if (tab === "losers") sorted.sort((x, y) => (num(x.q?.change24h) ?? Infinity) - (num(y.q?.change24h) ?? Infinity));
    if (tab === "volume") sorted.sort((x, y) => (num(y.q?.volume24h) ?? -Infinity) - (num(x.q?.volume24h) ?? -Infinity));
    return sorted.slice(0, 6);
  }, [map, tab]);

  return (
    <div className="glass overflow-hidden rounded-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/70 px-5 py-4">
        <Segmented<Tab>
          label="Ordenar cotações"
          size="sm"
          value={tab}
          onChange={setTab}
          options={[
            { id: "cap", label: "Maiores do mercado", short: "Maiores" },
            { id: "gainers", label: "Em alta", short: "Alta" },
            { id: "losers", label: "Em queda", short: "Queda" },
            { id: "volume", label: "Mais negociados", short: "Volume" },
          ]}
        />
        {snap?.mode === "demo" && <DemoBadge />}
      </div>
      <table className="w-full text-sm">
        <caption className="sr-only">Cotações em {currency}</caption>
        <thead className="text-left text-xs text-muted">
          <tr>
            <th scope="col" className="px-5 py-3 font-medium">Ativo</th>
            <th scope="col" className="px-3 py-3 text-right font-medium">Preço</th>
            <th scope="col" className="px-3 py-3 text-right font-medium">24h</th>
            <th scope="col" className="hidden px-5 py-3 text-right font-medium sm:table-cell">
              {tab === "volume" ? "Volume 24h" : "Capitalização"}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ a, q }) => (
            <tr key={a.id} className="border-t border-line/60 transition-colors hover:bg-surface-2/50">
              <td className="px-5 py-3.5">
                <Link href={`/ativo/${a.id}`} className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-bg"
                    style={{ background: a.color }}
                  >
                    {a.symbol.slice(0, 3)}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{a.name}</span>
                    <span className="block text-xs text-muted">{a.symbol}</span>
                  </span>
                </Link>
              </td>
              <td className="num px-3 py-3.5 text-right">
                {q?.price != null ? formatPrice(q.price, currency) : status === "loading" ? <Skeleton className="ml-auto h-4 w-20" /> : "—"}
              </td>
              <td className="px-3 py-3.5 text-right">{q ? <Change value={q.change24h} /> : null}</td>
              <td className="num hidden px-5 py-3.5 text-right text-muted sm:table-cell">
                {(() => {
                  const v = tab === "volume" ? q?.volume24h : q?.marketCap;
                  return v != null ? formatCompactMoney(v, currency) : "—";
                })()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className={cx("border-t border-line/70 px-5 py-4 text-center")}>
        <Link href="/mercado" className="text-sm font-semibold text-brand hover:underline">
          Ver todas as cotações e gráficos →
        </Link>
      </div>
    </div>
  );
}

/** Resumo do mercado dos ativos acompanhados pela Vetra (issue #8). */
export function MarketSummary() {
  const { map, currency, status } = useQuoteMap();
  const qs = ASSETS.map((a) => ({ a, q: map.get(a.id) })).filter((x): x is { a: (typeof ASSETS)[number]; q: Quote } => x.q != null);
  const sum = (k: "marketCap" | "volume24h") => {
    const vals = qs.map((x) => x.q[k]).filter((v): v is number => typeof v === "number");
    return vals.length ? vals.reduce((t, v) => t + v, 0) : null;
  };
  const changes = qs.filter((x) => typeof x.q.change24h === "number");
  const up = changes.filter((x) => (x.q.change24h as number) > 0).length;
  const down = changes.filter((x) => (x.q.change24h as number) < 0).length;
  const best = [...changes].sort((x, y) => (y.q.change24h as number) - (x.q.change24h as number))[0];
  const cap = sum("marketCap");
  const vol = sum("volume24h");
  const loading = status === "loading" && qs.length === 0;

  const tiles: { label: string; node: ReactNode }[] = [
    { label: "Valor de mercado", node: cap != null ? formatCompactMoney(cap, currency) : "—" },
    { label: "Volume em 24h", node: vol != null ? formatCompactMoney(vol, currency) : "—" },
    {
      label: "Em alta / em queda",
      node: changes.length ? (
        <>
          <span className="text-up">{up} ▲</span> <span className="text-muted">/</span> <span className="text-down">{down} ▼</span>
          <span className="sr-only"> ({up} em alta e {down} em queda)</span>
        </>
      ) : (
        "—"
      ),
    },
    {
      label: "Maior alta em 24h",
      node: best ? (
        <span className="flex items-baseline gap-2">
          {best.a.symbol} <Change value={best.q.change24h} />
        </span>
      ) : (
        "—"
      ),
    },
  ];

  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Resumo dos ativos acompanhados</h3>
      <dl className="mt-3 grid grid-cols-2 gap-3">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-2xl border border-line bg-surface/70 px-4 py-3">
            <dt className="text-xs text-muted">{t.label}</dt>
            <dd className="num mt-1 font-display text-lg font-bold">{loading ? <Skeleton className="mt-1 h-6 w-24" /> : t.node}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
