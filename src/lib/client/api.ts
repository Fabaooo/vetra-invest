import { useCallback, useEffect, useRef, useState } from "react";
import type { Currency } from "../format";
import type { DataMode, MarketSnapshot, Period, PriceHistory } from "../market/types";

/** Acesso do navegador às rotas /api. Nenhuma chave de API passa por aqui. */

export interface ApiError {
  code: string;
  message: string;
}

export type Loadable<T> =
  | { status: "loading"; data?: T }
  | { status: "ok"; data: T }
  | { status: "error"; error: ApiError; data?: undefined };

const memo = new Map<string, { at: number; data: unknown }>();
const CLIENT_TTL = 30_000;

async function getJson<T>(url: string, force = false): Promise<T> {
  const hit = memo.get(url);
  if (!force && hit && Date.now() - hit.at < CLIENT_TTL) return hit.data as T;
  let res: Response;
  try {
    res = await fetch(url, { cache: "no-store" });
  } catch {
    throw { code: "network", message: "Sem conexão com o servidor da Vetra Invest." } satisfies ApiError;
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw (body?.error ?? { code: "unavailable", message: "Serviço indisponível." }) as ApiError;
  }
  memo.set(url, { at: Date.now(), data: body });
  return body as T;
}

export const quotesUrl = (currency: Currency, mode: DataMode) => `/api/market?currency=${currency}&mode=${mode}`;
export const historyUrl = (id: string, currency: Currency, period: Period, mode: DataMode) =>
  `/api/history?id=${encodeURIComponent(id)}&currency=${currency}&period=${period}&mode=${mode}`;

export function fetchQuotes(currency: Currency, mode: DataMode, force = false) {
  return getJson<MarketSnapshot>(quotesUrl(currency, mode), force);
}

export function fetchHistory(id: string, currency: Currency, period: Period, mode: DataMode) {
  return getJson<PriceHistory>(historyUrl(id, currency, period, mode));
}

function useLoad<T>(key: string | null, loader: (force: boolean) => Promise<T>) {
  const [state, setState] = useState<Loadable<T>>({ status: "loading" });
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const run = useCallback(
    (force = false) => {
      if (!key) return;
      let alive = true;
      setState((s) => ({ status: "loading", data: s.data }));
      loaderRef.current(force).then(
        (data) => alive && setState({ status: "ok", data }),
        (error: ApiError) => alive && setState({ status: "error", error }),
      );
      return () => {
        alive = false;
      };
    },
    [key],
  );
  useEffect(() => run(), [run]);
  return { state, reload: () => run(true) };
}

export function useQuotes(currency: Currency, mode: DataMode) {
  return useLoad(`${currency}:${mode}`, (force) => fetchQuotes(currency, mode, force));
}

export function useHistory(id: string | null, currency: Currency, period: Period, mode: DataMode) {
  return useLoad(id ? `${id}:${currency}:${period}:${mode}` : null, () => fetchHistory(id!, currency, period, mode));
}

export async function assistantStatus(): Promise<boolean> {
  try {
    const r = await fetch("/api/assistant", { cache: "no-store" });
    return r.ok && (await r.json()).enabled === true;
  } catch {
    return false;
  }
}

export async function assistantPost<T>(body: unknown): Promise<T> {
  const r = await fetch("/api/assistant", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => null);
  if (!r.ok) throw (data?.error ?? { code: "ai_failed", message: "O assistente não respondeu." }) as ApiError;
  return data as T;
}
