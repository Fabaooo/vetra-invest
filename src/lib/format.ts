/** Formatação no padrão brasileiro. Toda saída monetária identifica a moeda. */

export type Currency = "BRL" | "USD";

export const CURRENCY_LABEL: Record<Currency, string> = { BRL: "Real (R$)", USD: "Dólar (US$)" };

/** Casas decimais suficientes para ativos de baixo preço. */
export function priceFractionDigits(value: number): { min: number; max: number } {
  const v = Math.abs(value);
  if (v === 0) return { min: 2, max: 2 };
  if (v >= 100) return { min: 2, max: 2 };
  if (v >= 1) return { min: 2, max: 4 };
  // Abaixo de 1: mantém ao menos 4 algarismos significativos.
  const leadingZeros = Math.max(0, -Math.floor(Math.log10(v)) - 1);
  const digits = Math.min(10, leadingZeros + 4);
  return { min: Math.max(4, digits), max: Math.max(4, digits) };
}

export function formatPrice(value: number, currency: Currency): string {
  const { min, max } = priceFractionDigits(value);
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency,
    minimumFractionDigits: min,
    maximumFractionDigits: max,
  }).format(value);
}

/** Valor monetário com centavos (saldos e alocações). */
export function formatMoney(value: number, currency: Currency = "BRL"): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/** Valores grandes (volume, capitalização): "R$ 1,23 tri". */
export function formatCompactMoney(value: number, currency: Currency): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

/** Percentual com sinal explícito: "+2,35%", "−1,20%", "0,00%". */
export function formatSignedPercent(value: number, digits = 2): string {
  const rounded = Number(value.toFixed(digits));
  const abs = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Math.abs(rounded));
  if (rounded > 0) return `+${abs}%`;
  if (rounded < 0) return `−${abs}%`;
  return `${abs}%`;
}

export function formatPercent(value: number, digits = 2): string {
  return (
    new Intl.NumberFormat("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value) +
    "%"
  );
}

export function formatSignedMoney(value: number, currency: Currency = "BRL"): string {
  const cents = Math.round(value * 100) / 100;
  const abs = formatMoney(Math.abs(cents), currency);
  if (cents > 0) return `+${abs}`;
  if (cents < 0) return `−${abs}`;
  return abs;
}

export function formatQuantity(value: number, symbol: string): string {
  const digits = value >= 1000 ? 2 : value >= 1 ? 6 : 8;
  return (
    new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: digits }).format(value) +
    ` ${symbol}`
  );
}

export type Trend = "up" | "down" | "flat";

export function trendOf(value: number, digits = 2): Trend {
  const r = Number(value.toFixed(digits));
  return r > 0 ? "up" : r < 0 ? "down" : "flat";
}

export const TREND_LABEL: Record<Trend, string> = { up: "Alta", down: "Queda", flat: "Estável" };

const TZ = "America/Sao_Paulo";

export function formatDateTime(input: string | number | Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: TZ,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(input));
}

export function formatDate(input: string | number | Date): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" }).format(
    new Date(input),
  );
}

export function formatTime(input: string | number | Date): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(
    new Date(input),
  );
}

export function formatDayMonth(input: string | number | Date): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, day: "2-digit", month: "2-digit" }).format(new Date(input));
}

export function formatMonthYear(input: string | number | Date): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, month: "short", year: "2-digit" })
    .format(new Date(input))
    .replace(".", "");
}

/** Converte texto digitado ("10.000,50", "R$ 10000") em número. */
export function parseBrlInput(text: string): number | null {
  const cleaned = text.replace(/[^\d,.-]/g, "");
  if (!cleaned) return null;
  let normalized = cleaned;
  if (cleaned.includes(",")) {
    normalized = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    normalized = cleaned.replace(/\./g, "");
  }
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}
