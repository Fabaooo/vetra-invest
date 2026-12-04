import { ASSETS, getAsset } from "../assets/catalog";
import type { Currency } from "../format";
import { MarketError, periodDays, type MarketProvider, type Period, type PricePoint, type Quote } from "./types";

/**
 * Provedor demonstrativo: séries determinísticas (mesma semente → mesmos
 * valores) para explorar o site sem o provedor real. Os valores NÃO são
 * cotações de mercado e a interface sempre os identifica como demonstrativos.
 */

export const DEMO_SOURCE = "Dados demonstrativos (não são cotações reais)";
/** Taxa fixa usada apenas no modo demonstrativo. */
export const DEMO_USD_BRL = 5.4;

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** PRNG mulberry32 */
function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Preço demonstrativo contínuo no tempo: soma de ondas com fases próprias de
 * cada ativo + ruído determinístico por hora. Não depende de quando a série é
 * gerada, então o preço "atual" muda com o tempo e a carteira demonstrativa
 * oscila como uma carteira real.
 */
export function demoPriceUsd(id: string, t: number): number | null {
  const asset = getAsset(id);
  if (!asset) return null;
  const r = rng(hashString(id));
  const vol = asset.demoDailyVol;
  const hours = t / HOUR;
  const waves = [
    { period: 24 * 120, amp: vol * 6 },
    { period: 24 * 21, amp: vol * 2.5 },
    { period: 24 * 4.5, amp: vol * 1 },
    { period: 9, amp: vol * 0.3 },
  ];
  let log = 0;
  for (const w of waves) log += w.amp * Math.sin((2 * Math.PI * hours) / w.period + r() * 2 * Math.PI);
  // Ruído suave: interpolação entre valores pseudoaleatórios de cada hora.
  const h0 = Math.floor(hours);
  const noise = (h: number) => rng(hashString(`${id}:${h}`))() - 0.5;
  const f = hours - h0;
  log += (noise(h0) * (1 - f) + noise(h0 + 1) * f) * vol * 0.4;
  return asset.demoPriceUsd * Math.exp(log);
}

function seriesUsd(id: string, from: number, to: number, stepMs: number): PricePoint[] {
  const out: PricePoint[] = [];
  const start = Math.ceil(from / stepMs) * stepMs;
  for (let t = start; t <= to; t += stepMs) out.push([t, demoPriceUsd(id, t)!]);
  if (out.length && out[out.length - 1][0] !== to) out.push([to, demoPriceUsd(id, to)!]);
  return out;
}

const DEMO_SUPPLY: Record<string, number> = {
  bitcoin: 19.9e6,
  ethereum: 120e6,
  solana: 520e6,
  dogecoin: 148e9,
  tether: 160e9,
  "usd-coin": 75e9,
};

function fx(currency: Currency): number {
  return currency === "BRL" ? DEMO_USD_BRL : 1;
}

export function createDemoProvider(clock: () => number = Date.now): MarketProvider {
  return {
    name: DEMO_SOURCE,
    mode: "demo",
    async getQuotes(ids, currency) {
      const now = clock();
      const rate = fx(currency);
      return ids.map((id): Quote => {
        const asset = getAsset(id);
        const last = demoPriceUsd(id, now);
        const dayAgo = demoPriceUsd(id, now - DAY);
        if (!asset || last === null || dayAgo === null) {
          return { id, price: null, change24h: null, volume24h: null, marketCap: null, lastUpdated: null };
        }
        const supply = DEMO_SUPPLY[id] ?? 1e9;
        return {
          id,
          price: last * rate,
          change24h: (last / dayAgo - 1) * 100,
          volume24h: last * supply * 0.03 * rate,
          marketCap: last * supply * rate,
          lastUpdated: new Date(now).toISOString(),
        };
      });
    },
    async getHistory(id, currency, period: Period) {
      if (!getAsset(id)) throw new MarketError("not_found", "Ativo não encontrado.");
      const now = clock();
      const days = periodDays(period);
      const step = days >= 365 ? DAY : days >= 30 ? 4 * HOUR : days >= 7 ? HOUR : 5 * 60_000;
      const rate = fx(currency);
      return seriesUsd(id, now - days * DAY, now, step).map(([t, v]): PricePoint => [t, v * rate]);
    },
  };
}

export const DEMO_IDS = ASSETS.map((a) => a.id);
