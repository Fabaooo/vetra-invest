import type { Currency } from "../format";

/** "live" = cotações do provedor real; "demo" = dados demonstrativos gerados localmente. */
export type DataMode = "live" | "demo";

export type Period = "24h" | "7d" | "30d" | "1y";

export const PERIODS: { id: Period; label: string; days: number }[] = [
  { id: "24h", label: "24 horas", days: 1 },
  { id: "7d", label: "7 dias", days: 7 },
  { id: "30d", label: "30 dias", days: 30 },
  { id: "1y", label: "1 ano", days: 365 },
];

export function periodDays(period: Period): number {
  return PERIODS.find((p) => p.id === period)?.days ?? 7;
}

export function isPeriod(value: unknown): value is Period {
  return PERIODS.some((p) => p.id === value);
}

export interface Quote {
  /** id estável do catálogo */
  id: string;
  /** null = cotação indisponível (nunca usar 0 no lugar). */
  price: number | null;
  change24h: number | null;
  volume24h: number | null;
  marketCap: number | null;
  lastUpdated: string | null;
}

export interface MarketSnapshot {
  mode: DataMode;
  currency: Currency;
  source: string;
  /** Horário em que o provedor devolveu os dados (ISO). */
  updatedAt: string;
  /** true quando o provedor falhou e o cache anterior foi reaproveitado. */
  stale?: boolean;
  quotes: Quote[];
}

/** [timestamp em ms, preço] */
export type PricePoint = [number, number];

export interface PriceHistory {
  mode: DataMode;
  currency: Currency;
  id: string;
  period: Period;
  source: string;
  updatedAt: string;
  stale?: boolean;
  points: PricePoint[];
}

export type MarketErrorCode = "unavailable" | "rate_limited" | "not_found" | "no_history" | "bad_request";

export class MarketError extends Error {
  constructor(
    public code: MarketErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "MarketError";
  }
}

export const ERROR_STATUS: Record<MarketErrorCode, number> = {
  unavailable: 503,
  rate_limited: 429,
  not_found: 404,
  no_history: 404,
  bad_request: 400,
};

export interface MarketProvider {
  readonly name: string;
  readonly mode: DataMode;
  getQuotes(ids: string[], currency: Currency): Promise<Quote[]>;
  getHistory(id: string, currency: Currency, period: Period): Promise<PricePoint[]>;
}
