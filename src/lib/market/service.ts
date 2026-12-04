import { ASSETS, getAsset } from "../assets/catalog";
import type { Currency } from "../format";
import { TtlCache } from "./cache";
import { createCoinGeckoProvider } from "./coingecko";
import { createDemoProvider } from "./demo";
import {
  ERROR_STATUS,
  MarketError,
  isPeriod,
  type DataMode,
  type MarketProvider,
  type MarketSnapshot,
  type PriceHistory,
} from "./types";

/**
 * Camada de serviço do servidor: escolhe o provedor, aplica cache e converte
 * erros em respostas HTTP. As rotas em `src/app/api` apenas delegam para cá.
 */

const QUOTES_TTL = 60_000;
const HISTORY_TTL = 5 * 60_000;

export interface ServiceDeps {
  live: MarketProvider;
  demo: MarketProvider;
  /** Quando true, todas as requisições usam dados demonstrativos. */
  forceDemo: boolean;
  cache: TtlCache;
}

export function defaultDeps(env: Record<string, string | undefined> = process.env): ServiceDeps {
  return {
    live: createCoinGeckoProvider({
      apiKey: env.COINGECKO_API_KEY || undefined,
      plan: env.COINGECKO_PLAN === "pro" ? "pro" : "demo",
    }),
    demo: createDemoProvider(),
    forceDemo: env.MARKET_PROVIDER === "demo",
    cache: new TtlCache(),
  };
}

let shared: ServiceDeps | null = null;
function deps(): ServiceDeps {
  return (shared ??= defaultDeps());
}

export interface JsonResponse {
  status: number;
  body: unknown;
  headers?: Record<string, string>;
}

function parseCurrency(v: string | null): Currency | null {
  const c = (v ?? "BRL").toUpperCase();
  return c === "BRL" || c === "USD" ? c : null;
}

function parseMode(v: string | null, d: ServiceDeps): DataMode {
  return d.forceDemo || v === "demo" ? "demo" : "live";
}

function errorResponse(err: unknown): JsonResponse {
  const e = err instanceof MarketError ? err : new MarketError("unavailable", "Falha inesperada ao consultar o mercado.");
  return { status: ERROR_STATUS[e.code], body: { error: { code: e.code, message: e.message } } };
}

export async function handleQuotes(params: URLSearchParams, d: ServiceDeps = deps()): Promise<JsonResponse> {
  const currency = parseCurrency(params.get("currency"));
  if (!currency) return errorResponse(new MarketError("bad_request", "Moeda inválida. Use BRL ou USD."));
  const mode = parseMode(params.get("mode"), d);
  const provider = mode === "demo" ? d.demo : d.live;
  const requested = params.get("ids")?.split(",").filter((id) => getAsset(id)) ?? [];
  const ids = requested.length ? requested : ASSETS.map((a) => a.id);
  try {
    const r = await d.cache.get(`quotes:${mode}:${currency}:${ids.join(",")}`, QUOTES_TTL, () =>
      provider.getQuotes(ids, currency),
    );
    const body: MarketSnapshot = {
      mode,
      currency,
      source: provider.name,
      updatedAt: new Date(r.storedAt).toISOString(),
      stale: r.stale || undefined,
      quotes: r.value,
    };
    return { status: 200, body, headers: { "cache-control": "no-store" } };
  } catch (err) {
    return errorResponse(err);
  }
}

export async function handleHistory(params: URLSearchParams, d: ServiceDeps = deps()): Promise<JsonResponse> {
  const currency = parseCurrency(params.get("currency"));
  const id = params.get("id") ?? "";
  const period = params.get("period");
  if (!currency) return errorResponse(new MarketError("bad_request", "Moeda inválida. Use BRL ou USD."));
  if (!getAsset(id)) return errorResponse(new MarketError("not_found", "Ativo não encontrado."));
  if (!isPeriod(period)) return errorResponse(new MarketError("bad_request", "Período inválido."));
  const mode = parseMode(params.get("mode"), d);
  const provider = mode === "demo" ? d.demo : d.live;
  try {
    const r = await d.cache.get(`history:${mode}:${currency}:${id}:${period}`, HISTORY_TTL, () =>
      provider.getHistory(id, currency, period),
    );
    if (r.value.length < 2) throw new MarketError("no_history", "Não há histórico disponível para este período.");
    const body: PriceHistory = {
      mode,
      currency,
      id,
      period,
      source: provider.name,
      updatedAt: new Date(r.storedAt).toISOString(),
      stale: r.stale || undefined,
      points: r.value,
    };
    return { status: 200, body, headers: { "cache-control": "no-store" } };
  } catch (err) {
    return errorResponse(err);
  }
}
