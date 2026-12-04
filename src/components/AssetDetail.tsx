"use client";

import Link from "next/link";
import { getAsset } from "@/lib/assets/catalog";
import { useQuotes } from "@/lib/client/api";
import { formatCompactMoney, formatDateTime, formatPrice } from "@/lib/format";
import { ChartPanel } from "./ChartPanel";
import { ProviderError } from "./ProviderError";
import { useApp } from "./providers";
import { Card, Change, DemoBadge, Skeleton } from "./ui";

export function AssetDetail({ id }: { id: string }) {
  const asset = getAsset(id);
  const { currency, mode } = useApp();
  const { state, reload } = useQuotes(currency, mode);

  if (!asset) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-xl font-bold">Ativo não encontrado</h1>
        <Link href="/mercado" className="mt-3 inline-block text-brand hover:underline">
          ← Voltar ao mercado
        </Link>
      </div>
    );
  }

  const snap = state.status === "ok" ? state.data : undefined;
  const q = snap?.quotes.find((x) => x.id === asset.id);
  const stats = [
    { label: "Preço", value: q?.price != null ? formatPrice(q.price, currency) : null },
    { label: "Variação 24h", node: q ? <Change value={q.change24h} size="lg" /> : null },
    { label: "Volume em 24h", value: q?.volume24h != null ? formatCompactMoney(q.volume24h, currency) : null },
    { label: "Capitalização de mercado", value: q?.marketCap != null ? formatCompactMoney(q.marketCap, currency) : null },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-5">
      <nav aria-label="Trilha" className="mb-3 text-sm">
        <Link href="/mercado" className="text-brand hover:underline">
          ← Mercado
        </Link>
      </nav>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span aria-hidden="true" className="inline-block h-4 w-4 rounded-full" style={{ background: asset.color }} />
        <h1 className="text-2xl font-bold">
          {asset.name} <span className="text-muted">({asset.symbol})</span>
        </h1>
        <span className="rounded-full border border-line px-2 py-0.5 text-xs text-muted">
          {asset.category === "stablecoin" ? "Stablecoin" : "Criptoativo"}
        </span>
      </div>
      <p className="mb-4 max-w-3xl text-sm text-muted">{asset.description}</p>

      {state.status === "error" && (
        <div className="mb-4">
          <ProviderError error={state.error} onRetry={reload} />
        </div>
      )}

      <dl className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-3">
            <dt className="text-xs text-muted">{s.label}</dt>
            <dd className="num mt-1 text-lg font-bold">
              {s.node ?? s.value ?? (state.status === "loading" ? <Skeleton className="h-6 w-24" /> : <span className="text-sm font-normal text-muted">Indisponível</span>)}
            </dd>
          </Card>
        ))}
      </dl>

      <ChartPanel assetId={asset.id} />

      {snap && (
        <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
          {snap.mode === "demo" && <DemoBadge />}
          Cotação: {snap.source} · {formatDateTime(snap.updatedAt)}
        </p>
      )}

      <div className="mt-6">
        <Link href="/perfil" className="text-sm font-semibold text-brand hover:underline">
          Simular minha carteira →
        </Link>
      </div>
    </div>
  );
}
