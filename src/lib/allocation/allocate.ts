import { CASH_ID, getAsset } from "../assets/catalog";
import type { Level } from "../profile/classify";
import type { Answers } from "../profile/questions";

/**
 * Regras de alocação. Os pesos são inteiros em pontos-base (1 pb = 0,01%),
 * sempre somando exatamente 10.000 (100%).
 *
 * Regra 1 — Modelo base por nível de perfil (tabela TEMPLATES).
 * Regra 2 — Quem nunca investiu: DOGE vai para BTC e SOL fica limitada a 5%
 *           (o excedente vai para BTC).
 * Regra 3 — Quem precisa de parte do valor disponível: saldo em reais de no
 *           mínimo 20%, retirado proporcionalmente dos criptoativos voláteis.
 *
 * Saldo em reais (CASH_ID) e stablecoins são categorias distintas: stablecoin
 * acompanha o dólar; o saldo em reais não oscila.
 */

export type Weights = Record<string, number>;

export const TOTAL_BP = 10_000;

export const TEMPLATES: Record<Level, Weights> = {
  0: { [CASH_ID]: 10_000 },
  1: { [CASH_ID]: 5_000, "usd-coin": 2_000, bitcoin: 2_000, ethereum: 1_000 },
  2: { [CASH_ID]: 2_000, "usd-coin": 1_000, bitcoin: 4_000, ethereum: 2_000, solana: 1_000 },
  3: { [CASH_ID]: 500, "usd-coin": 500, bitcoin: 4_000, ethereum: 2_500, solana: 1_500, dogecoin: 1_000 },
};

export const RULE_TEXT = {
  base: "Modelo base do perfil",
  beginner: "Sem experiência: sem DOGE e no máximo 5% em SOL (excedente para BTC)",
  liquidity: "Parte do valor precisa estar disponível: mínimo de 20% em saldo em reais",
} as const;

export interface AllocationResult {
  weights: Weights;
  appliedRules: (keyof typeof RULE_TEXT)[];
}

function sum(w: Weights): number {
  return Object.values(w).reduce((a, b) => a + b, 0);
}

function isVolatile(id: string): boolean {
  return id !== CASH_ID && getAsset(id)?.category === "crypto";
}

/** Distribui `total` inteiro proporcionalmente aos pesos (maiores restos). */
export function largestRemainder(total: number, weights: Record<string, number>): Record<string, number> {
  const ids = Object.keys(weights).filter((k) => weights[k] > 0);
  const wsum = ids.reduce((a, k) => a + weights[k], 0);
  const out: Record<string, number> = {};
  if (wsum <= 0 || total <= 0) {
    for (const k of ids) out[k] = 0;
    return out;
  }
  const rema: { k: string; r: number }[] = [];
  let used = 0;
  for (const k of ids) {
    const exact = (total * weights[k]) / wsum;
    out[k] = Math.floor(exact);
    used += out[k];
    rema.push({ k, r: exact - out[k] });
  }
  // Empate resolvido pela ordem do id para resultado determinístico.
  rema.sort((x, y) => y.r - x.r || (x.k < y.k ? -1 : 1));
  for (let i = 0; i < total - used; i++) out[rema[i % rema.length].k] += 1;
  return out;
}

export function allocate(level: Level, answers: Answers): AllocationResult {
  const w: Weights = { ...TEMPLATES[level] };
  const appliedRules: AllocationResult["appliedRules"] = ["base"];

  if (answers.experience === "none" && level > 0) {
    let moved = 0;
    if (w.dogecoin) {
      moved += w.dogecoin;
      delete w.dogecoin;
    }
    if ((w.solana ?? 0) > 500) {
      moved += w.solana - 500;
      w.solana = 500;
    }
    if (moved > 0) {
      w.bitcoin = (w.bitcoin ?? 0) + moved;
      appliedRules.push("beginner");
    }
  }

  if (answers.liquidity === "part" && (w[CASH_ID] ?? 0) < 2_000) {
    const deficit = 2_000 - (w[CASH_ID] ?? 0);
    const volatile: Weights = {};
    for (const [k, v] of Object.entries(w)) if (isVolatile(k)) volatile[k] = v;
    const cut = largestRemainder(deficit, volatile);
    for (const [k, v] of Object.entries(cut)) w[k] -= v;
    w[CASH_ID] = 2_000;
    appliedRules.push("liquidity");
  }

  for (const k of Object.keys(w)) if (w[k] <= 0) delete w[k];
  if (sum(w) !== TOTAL_BP) throw new Error(`Pesos somam ${sum(w)} pb, esperado ${TOTAL_BP}`);
  return { weights: w, appliedRules };
}

/** Converte o capital (em centavos) em valores por posição, somando exatamente o total. */
export function splitAmount(totalCents: number, weights: Weights): Record<string, number> {
  if (!Number.isInteger(totalCents) || totalCents <= 0) throw new Error("Capital inválido");
  return largestRemainder(totalCents, weights);
}
