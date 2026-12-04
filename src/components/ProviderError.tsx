"use client";

import type { ApiError } from "@/lib/client/api";
import { useApp } from "./providers";
import { Button, Notice } from "./ui";

const TITLES: Record<string, string> = {
  unavailable: "Provedor de cotações indisponível",
  rate_limited: "Limite de consultas ao provedor atingido",
  network: "Sem conexão",
  no_history: "Sem histórico para este período",
  not_found: "Ativo não encontrado",
};

/** Mensagem de falha do provedor com opções de nova tentativa e modo demonstrativo. */
export function ProviderError({ error, onRetry, compact }: { error: ApiError; onRetry?: () => void; compact?: boolean }) {
  const { mode, setMode } = useApp();
  const recoverable = error.code !== "no_history" && error.code !== "not_found";
  return (
    <Notice
      tone={error.code === "no_history" ? "info" : "error"}
      title={TITLES[error.code] ?? "Não foi possível carregar os dados"}
      action={
        recoverable ? (
          <div className="flex flex-wrap gap-2">
            {onRetry && (
              <Button variant="secondary" onClick={onRetry}>
                Tentar novamente
              </Button>
            )}
            {mode === "live" && (
              <Button variant="secondary" onClick={() => setMode("demo")}>
                Explorar com dados demonstrativos
              </Button>
            )}
          </div>
        ) : undefined
      }
    >
      {!compact && (
        <>
          {error.message}{" "}
          {recoverable && error.code === "rate_limited" && "Aguarde um minuto e tente de novo. "}
          {recoverable && "Nenhum valor foi estimado: preços e saldos ficam ocultos até os dados voltarem."}
        </>
      )}
    </Notice>
  );
}
