import type { DataMode } from "../market/types";
import type { Answers } from "../profile/questions";
import { PORTFOLIO_VERSION, type Portfolio } from "./portfolio";

/**
 * Persistência local (localStorage). Os dados ficam apenas neste navegador.
 * Carteiras demonstrativas e reais ficam em chaves separadas.
 */

export interface StoredProfile {
  answers: Answers;
  acknowledged: string[];
  updatedAt: string;
}

const KEYS = {
  profile: "vetra:profile:v1",
  portfolio: (mode: DataMode) => `vetra:portfolio:${mode}:v1`,
  mode: "vetra:data-mode",
};

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function store(): StorageLike | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

function read<T>(key: string, s: StorageLike | null = store()): T | null {
  try {
    const raw = s?.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown, s: StorageLike | null = store()): boolean {
  try {
    s?.setItem(key, JSON.stringify(value));
    return !!s;
  } catch {
    return false;
  }
}

export const storage = {
  loadProfile: (s?: StorageLike) => read<StoredProfile>(KEYS.profile, s ?? store()),
  saveProfile: (p: StoredProfile, s?: StorageLike) => write(KEYS.profile, p, s ?? store()),
  clearProfile: (s?: StorageLike) => (s ?? store())?.removeItem(KEYS.profile),

  loadPortfolio(mode: DataMode, s?: StorageLike): Portfolio | null {
    const p = read<Portfolio>(KEYS.portfolio(mode), s ?? store());
    if (!p || p.version !== PORTFOLIO_VERSION || p.mode !== mode || !Array.isArray(p.positions)) return null;
    return p;
  },
  savePortfolio: (p: Portfolio, s?: StorageLike) => write(KEYS.portfolio(p.mode), p, s ?? store()),
  clearPortfolio: (mode: DataMode, s?: StorageLike) => (s ?? store())?.removeItem(KEYS.portfolio(mode)),

  loadMode: (): DataMode => (store()?.getItem(KEYS.mode) === "demo" ? "demo" : "live"),
  saveMode: (m: DataMode) => store()?.setItem(KEYS.mode, m),
};
