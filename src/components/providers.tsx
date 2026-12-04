"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Currency } from "@/lib/format";
import type { DataMode } from "@/lib/market/types";
import { storage } from "@/lib/portfolio/storage";

interface AppState {
  currency: Currency;
  setCurrency: (c: Currency) => void;
  mode: DataMode;
  setMode: (m: DataMode) => void;
  /** true depois de ler as preferências salvas (evita piscar no carregamento). */
  ready: boolean;
}

const Ctx = createContext<AppState | null>(null);

export function AppProviders({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<Currency>("BRL");
  const [mode, setModeState] = useState<DataMode>("live");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setModeState(storage.loadMode());
    try {
      const c = localStorage.getItem("vetra:currency");
      if (c === "USD" || c === "BRL") setCurrencyState(c);
    } catch {}
    setReady(true);
  }, []);

  const value: AppState = {
    currency,
    setCurrency: (c) => {
      setCurrencyState(c);
      try {
        localStorage.setItem("vetra:currency", c);
      } catch {}
    },
    mode,
    setMode: (m) => {
      setModeState(m);
      storage.saveMode(m);
    },
    ready,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp fora de AppProviders");
  return v;
}
