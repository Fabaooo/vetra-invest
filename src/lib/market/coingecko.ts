import { getAsset } from "../assets/catalog";
import type { Currency } from "../format";
import { MarketError, periodDays, type MarketProvider, type PricePoint, type Quote } from "./types";

/**
 * Provedor CoinGecko (API pública v3). Só roda no servidor: a chave, quando
 * existir, nunca vai para o navegador.
 */

export interface CoinGeckoOptions {
  apiKey?: string;
  plan?: "demo" | "pro";
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

interface CgMarketRow {
  id: string;
  current_price: number | null;
  price_change_percentage_24h: number | null;
  total_volume: number | null;
  market_cap: number | null;
  last_updated: string | null;
}

export function createCoinGeckoProvider(opts: CoinGeckoOptions = {}): MarketProvider {
  const pro = opts.plan === "pro";
  const base = pro ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3";
  const doFetch = opts.fetchImpl ?? fetch;

  async function request<T>(path: string): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 8000);
    const headers: Record<string, string> = { accept: "application/json" };
    if (opts.apiKey) headers[pro ? "x-cg-pro-api-key" : "x-cg-demo-api-key"] = opts.apiKey;
    let res: Response;
    try {
      res = await doFetch(base + path, { headers, signal: controller.signal, cache: "no-store" });
    } catch {
      throw new MarketError("unavailable", "Não foi possível conectar ao provedor de cotações.");
    } finally {
      clearTimeout(timer);
    }
    if (res.status === 429) throw new MarketError("rate_limited", "Limite de requisições do provedor atingido.");
    if (res.status === 404) throw new MarketError("not_found", "Ativo não encontrado no provedor.");
    if (!res.ok) throw new MarketError("unavailable", `Provedor respondeu com erro (${res.status}).`);
    try {
      return (await res.json()) as T;
    } catch {
      throw new MarketError("unavailable", "Resposta inválida do provedor.");
    }
  }

  return {
    name: "CoinGecko",
    mode: "live",
    async getQuotes(ids, currency) {
      const cgIds = ids.map((id) => getAsset(id)?.coingeckoId).filter(Boolean) as string[];
      const rows = await request<CgMarketRow[]>(
        `/coins/markets?vs_currency=${currency.toLowerCase()}&ids=${encodeURIComponent(cgIds.join(","))}&price_change_percentage=24h`,
      );
      const byCg = new Map(rows.map((r) => [r.id, r]));
      return ids.map((id): Quote => {
        const row = byCg.get(getAsset(id)?.coingeckoId ?? "");
        const price = typeof row?.current_price === "number" && row.current_price > 0 ? row.current_price : null;
        return {
          id,
          price,
          change24h: row?.price_change_percentage_24h ?? null,
          volume24h: row?.total_volume ?? null,
          marketCap: row?.market_cap ?? null,
          lastUpdated: row?.last_updated ?? null,
        };
      });
    },
    async getHistory(id, currency: Currency, period) {
      const asset = getAsset(id);
      if (!asset) throw new MarketError("not_found", "Ativo não encontrado.");
      const data = await request<{ prices?: [number, number][] }>(
        `/coins/${asset.coingeckoId}/market_chart?vs_currency=${currency.toLowerCase()}&days=${periodDays(period)}`,
      );
      const points: PricePoint[] = (data.prices ?? []).filter(
        (p): p is PricePoint => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]) && p[1] > 0,
      );
      if (points.length < 2) throw new MarketError("no_history", "Não há histórico disponível para este período.");
      return points;
    },
  };
}
