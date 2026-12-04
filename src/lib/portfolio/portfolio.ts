import { CASH_ID, CASH_LABEL, getAsset } from "../assets/catalog";
import { allocate, RULE_TEXT, splitAmount, TOTAL_BP } from "../allocation/allocate";
import { formatPercent } from "../format";
import { priceAt } from "../market/comparison";
import type { DataMode, PricePoint, Quote } from "../market/types";
import { classify, LEVEL_DESCRIPTION, type ProfileResult } from "../profile/classify";
import { getOption, type Answers } from "../profile/questions";

/** Carteira simulada com dinheiro fictício. Valores sempre em BRL. */

export const PORTFOLIO_VERSION = 1;

export interface Position {
  assetId: string;
  /** peso em pontos-base (soma 10.000) */
  weightBp: number;
  /** valor inicial alocado, em centavos */
  amountCents: number;
  /** preço de entrada em BRL (1 para saldo em reais) */
  entryPrice: number;
  /** quantidade simulada (em reais para o saldo em reais) */
  quantity: number;
}

export interface Portfolio {
  version: number;
  id: string;
  createdAt: string;
  mode: DataMode;
  initialCents: number;
  /** Fonte e horário das cotações usadas na montagem. */
  quoteSource: string;
  quotesAt: string;
  profileLevel: number;
  profileLabel: string;
  answers: Answers;
  appliedRules: string[];
  positions: Position[];
}

export class PortfolioError extends Error {}

export interface CreateInput {
  answers: Answers;
  initialBrl: number;
  mode: DataMode;
  quotes: Quote[];
  quoteSource: string;
  quotesAt: string;
  now?: Date;
}

export const MIN_CAPITAL = 100;
export const MAX_CAPITAL = 100_000_000;

export function createPortfolio(input: CreateInput): { portfolio: Portfolio; profile: ProfileResult } {
  const initialCents = Math.round(input.initialBrl * 100);
  if (!Number.isFinite(input.initialBrl) || input.initialBrl < MIN_CAPITAL || input.initialBrl > MAX_CAPITAL) {
    throw new PortfolioError("Informe um valor entre R$ 100,00 e R$ 100.000.000,00.");
  }
  const profile = classify(input.answers);
  const { weights, appliedRules } = allocate(profile.level, input.answers);
  const amounts = splitAmount(initialCents, weights);
  const quoteById = new Map(input.quotes.map((q) => [q.id, q]));

  const positions: Position[] = Object.keys(weights).map((assetId) => {
    if (assetId === CASH_ID) {
      return { assetId, weightBp: weights[assetId], amountCents: amounts[assetId], entryPrice: 1, quantity: amounts[assetId] / 100 };
    }
    const price = quoteById.get(assetId)?.price;
    if (typeof price !== "number" || !(price > 0)) {
      throw new PortfolioError(
        `Cotação de ${getAsset(assetId)?.symbol ?? assetId} indisponível. A carteira não foi gerada para evitar preços incorretos.`,
      );
    }
    return {
      assetId,
      weightBp: weights[assetId],
      amountCents: amounts[assetId],
      entryPrice: price,
      quantity: amounts[assetId] / 100 / price,
    };
  });
  positions.sort((a, b) => b.weightBp - a.weightBp);

  const now = input.now ?? new Date();
  return {
    profile,
    portfolio: {
      version: PORTFOLIO_VERSION,
      id: `${input.mode}-${now.getTime().toString(36)}`,
      createdAt: now.toISOString(),
      mode: input.mode,
      initialCents,
      quoteSource: input.quoteSource,
      quotesAt: input.quotesAt,
      profileLevel: profile.level,
      profileLabel: profile.label,
      answers: { ...input.answers },
      appliedRules,
      positions,
    },
  };
}

/* ---------- Avaliação ---------- */

export interface PositionValuation {
  position: Position;
  /** null = cotação indisponível */
  currentPrice: number | null;
  currentValue: number | null;
  change: number | null;
  changePct: number | null;
}

export interface Valuation {
  positions: PositionValuation[];
  initialValue: number;
  /** null quando alguma posição está sem cotação — nunca tratar como zero. */
  currentValue: number | null;
  change: number | null;
  changePct: number | null;
  missing: string[];
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function valuePortfolio(p: Portfolio, quotes: Quote[] | null): Valuation {
  const byId = new Map((quotes ?? []).map((q) => [q.id, q]));
  const positions = p.positions.map((position): PositionValuation => {
    const initial = position.amountCents / 100;
    const currentPrice =
      position.assetId === CASH_ID ? 1 : (() => {
        const price = byId.get(position.assetId)?.price;
        return typeof price === "number" && price > 0 ? price : null;
      })();
    if (currentPrice === null) return { position, currentPrice: null, currentValue: null, change: null, changePct: null };
    const currentValue = position.assetId === CASH_ID ? initial : position.quantity * currentPrice;
    return {
      position,
      currentPrice,
      currentValue,
      change: currentValue - initial,
      changePct: initial > 0 ? (currentValue / initial - 1) * 100 : 0,
    };
  });
  const missing = positions.filter((v) => v.currentValue === null).map((v) => v.position.assetId);
  const initialValue = p.initialCents / 100;
  if (missing.length) return { positions, initialValue, currentValue: null, change: null, changePct: null, missing };
  const currentValue = round2(positions.reduce((s, v) => s + (v.currentValue ?? 0), 0));
  return {
    positions,
    initialValue,
    currentValue,
    change: round2(currentValue - initialValue),
    changePct: (currentValue / initialValue - 1) * 100,
    missing,
  };
}

/** Evolução do saldo a partir do histórico de preços (BRL) de cada ativo. */
export function evolution(p: Portfolio, histories: Record<string, PricePoint[]>, now = Date.now()): PricePoint[] | null {
  const created = new Date(p.createdAt).getTime();
  const assets = p.positions.filter((x) => x.assetId !== CASH_ID);
  const cash = p.positions.filter((x) => x.assetId === CASH_ID).reduce((s, x) => s + x.quantity, 0);
  const start: PricePoint = [created, p.initialCents / 100];
  if (assets.length === 0) return [start, [Math.max(now, created + 1), cash]];
  if (assets.some((a) => !histories[a.assetId]?.length)) return null;

  const times = new Set<number>();
  for (const a of assets) for (const [t] of histories[a.assetId]) if (t > created) times.add(t);
  const out: PricePoint[] = [start];
  for (const t of [...times].sort((x, y) => x - y)) {
    let v = cash;
    for (const a of assets) {
      const price = priceAt(histories[a.assetId], t);
      // Antes do primeiro ponto do histórico, usa o preço de entrada.
      v += a.quantity * (price ?? a.entryPrice);
    }
    out.push([t, v]);
  }
  return out;
}

/* ---------- Explicação baseada em regras (sempre disponível, sem IA) ---------- */

export function assetLabel(id: string): string {
  if (id === CASH_ID) return CASH_LABEL;
  const a = getAsset(id);
  return a ? `${a.name} (${a.symbol})` : id;
}

export function explainPortfolio(p: Portfolio): string[] {
  const profile = classify(p.answers);
  const lines: string[] = [];
  lines.push(`Perfil ${profile.label}: ${LEVEL_DESCRIPTION[profile.level]}`);
  lines.push(...profile.reasons);
  const parts = p.positions.map((x) => `${assetLabel(x.assetId)} ${formatPercent((x.weightBp / TOTAL_BP) * 100, 0)}`);
  lines.push(`Distribuição: ${parts.join(", ")}.`);
  const cash = p.positions.find((x) => x.assetId === CASH_ID);
  if (cash && cash.weightBp === TOTAL_BP) {
    lines.push("Todo o valor ficou em saldo em reais porque você precisa dele disponível e não pode absorver perdas.");
  } else if (cash) {
    lines.push("O saldo em reais não oscila e cobre a parte que pode ser necessária; as stablecoins acompanham o dólar.");
  }
  if (p.positions.some((x) => x.assetId === "bitcoin")) {
    lines.push("Bitcoin tem o maior peso entre os criptoativos por ser o mais consolidado e líquido.");
  }
  for (const r of p.appliedRules) if (r !== "base") lines.push(`Ajuste aplicado: ${RULE_TEXT[r as keyof typeof RULE_TEXT]}.`);
  const exp = getOption("experience", p.answers.experience);
  if (exp) lines.push(`Experiência informada: ${exp.summary}.`);
  return lines;
}
