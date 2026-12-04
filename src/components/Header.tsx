"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { VetraLogo } from "./Logo";
import { useApp } from "./providers";
import { cx, Segmented } from "./ui";

const NAV = [
  { href: "/", label: "Mercado", match: (p: string) => p === "/" || p.startsWith("/ativo") },
  { href: "/perfil", label: "Meu perfil", match: (p: string) => p.startsWith("/perfil") },
  { href: "/carteira", label: "Minha carteira", match: (p: string) => p.startsWith("/carteira") },
];

export function Header() {
  const pathname = usePathname() ?? "/";
  const { currency, setCurrency, mode, setMode } = useApp();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/95 backdrop-blur">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:rounded focus:bg-brand focus:px-3 focus:py-1 focus:text-brand-ink">
        Pular para o conteúdo
      </a>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-3" aria-label="Vetra Invest — página inicial">
          <VetraLogo size={30} />
          <span className="hidden text-xs text-muted lg:inline">Sua visão do mercado. Sua carteira.</span>
        </Link>
        <nav aria-label="Principal" className="order-3 w-full sm:order-none sm:w-auto">
          <ul className="flex gap-1">
            {NAV.map((n) => {
              const active = n.match(pathname);
              return (
                <li key={n.href} className="flex-1 sm:flex-none">
                  <Link
                    href={n.href}
                    aria-current={active ? "page" : undefined}
                    className={cx(
                      "block rounded-lg px-3 py-1.5 text-center text-sm font-medium",
                      active ? "bg-surface-2 text-brand" : "text-muted hover:text-ink",
                    )}
                  >
                    {n.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {mode === "demo" && (
            <button
              type="button"
              onClick={() => setMode("live")}
              className="rounded-full border border-warn/60 bg-warn/10 px-2 py-1 text-xs font-semibold text-warn hover:bg-warn/20"
              title="Você está vendo dados demonstrativos. Clique para voltar às cotações reais."
            >
              ◆ Modo demonstrativo <span className="underline">sair</span>
            </button>
          )}
          <Segmented
            label="Moeda"
            size="sm"
            value={currency}
            onChange={setCurrency}
            options={[
              { id: "BRL", label: "BRL" },
              { id: "USD", label: "USD" },
            ]}
          />
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  const { mode, setMode } = useApp();
  return (
    <footer className="mx-auto mt-12 max-w-6xl border-t border-line px-4 py-6 text-xs text-muted">
      <p>
        Vetra Invest é um simulador educativo. Nenhuma informação aqui é recomendação de investimento, e as carteiras usam apenas
        dinheiro fictício. Perfil e carteira ficam salvos somente neste navegador, neste dispositivo.
      </p>
      <p className="mt-2">
        {mode === "live" ? (
          <button type="button" className="text-brand hover:underline" onClick={() => setMode("demo")}>
            Usar modo demonstrativo (sem provedor de cotações)
          </button>
        ) : (
          <button type="button" className="text-brand hover:underline" onClick={() => setMode("live")}>
            Voltar às cotações reais
          </button>
        )}
      </p>
    </footer>
  );
}
