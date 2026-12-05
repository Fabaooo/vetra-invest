"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { VetraLogo } from "./Logo";
import { useApp } from "./providers";
import { cx, Segmented } from "./ui";

const NAV = [
  { href: "/mercado", label: "Mercado", match: (p: string) => p.startsWith("/mercado") || p.startsWith("/ativo") },
  { href: "/perfil", label: "Meu perfil", match: (p: string) => p.startsWith("/perfil") },
  { href: "/carteira", label: "Minha carteira", match: (p: string) => p.startsWith("/carteira") },
];

export function Header() {
  const pathname = usePathname() ?? "/";
  const { currency, setCurrency, mode, setMode } = useApp();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Fecha o menu do celular ao trocar de página.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const demoButton = mode === "demo" && (
    <button
      type="button"
      onClick={() => setMode("live")}
      className="rounded-full border border-warn/60 bg-warn/10 px-2.5 py-1 text-xs font-semibold text-warn hover:bg-warn/20"
      title="Você está vendo dados demonstrativos. Clique para voltar às cotações reais."
    >
      ◆ Modo demonstrativo <span className="underline">sair</span>
    </button>
  );

  const currencySwitch = (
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
  );

  return (
    <header
      className={cx(
        "sticky top-0 z-40 transition-colors duration-300",
        scrolled || open ? "border-b border-line/80 bg-bg/95 shadow-[0_8px_30px_-12px_rgb(0_0_0/0.6)]" : "border-b border-transparent bg-transparent",
      )}
    >
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-brand focus:px-3 focus:py-1 focus:text-brand-ink"
      >
        Pular para o conteúdo
      </a>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center" aria-label="Vetra Invest — página inicial">
          <VetraLogo size={30} />
        </Link>

        <nav aria-label="Principal" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {NAV.map((n) => {
              const active = n.match(pathname);
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={active ? "page" : undefined}
                    className={cx(
                      "relative rounded-full px-4 py-2 text-sm font-medium transition-colors",
                      active ? "bg-surface-2 text-ink" : "text-muted hover:bg-surface/70 hover:text-ink",
                    )}
                  >
                    {n.label}
                    {active && <span aria-hidden="true" className="absolute inset-x-4 -bottom-px h-px bg-brand" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="ml-auto hidden items-center gap-3 md:flex">
          {demoButton}
          {currencySwitch}
          <Link
            href="/perfil"
            className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-brand-ink shadow-[0_0_24px_-6px_var(--color-brand)] transition hover:bg-brand-strong"
          >
            Montar carteira
          </Link>
        </div>

        <button
          type="button"
          className="ml-auto inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink md:hidden"
          aria-expanded={open}
          aria-controls="menu-celular"
          aria-label={open ? "Fechar menu" : "Abrir menu"}
          onClick={() => setOpen((o) => !o)}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            {open ? (
              <path d="M3 3l12 12M15 3L3 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            ) : (
              <path d="M2 5h14M2 9h14M2 13h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            )}
          </svg>
        </button>
      </div>

      {open && (
        <div id="menu-celular" className="border-t border-line/80 px-4 pb-6 pt-3 md:hidden">
          <nav aria-label="Principal (celular)">
            <ul className="flex flex-col gap-1">
              {NAV.map((n) => {
                const active = n.match(pathname);
                return (
                  <li key={n.href}>
                    <Link
                      href={n.href}
                      aria-current={active ? "page" : undefined}
                      className={cx(
                        "block rounded-xl px-4 py-3 text-base font-medium",
                        active ? "bg-surface-2 text-brand" : "text-ink hover:bg-surface",
                      )}
                    >
                      {n.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {currencySwitch}
            {demoButton}
          </div>
          <Link
            href="/perfil"
            className="mt-4 block rounded-full bg-brand px-5 py-3 text-center text-sm font-semibold text-brand-ink hover:bg-brand-strong"
          >
            Montar minha carteira
          </Link>
        </div>
      )}
    </header>
  );
}

const FOOTER_COLS = [
  {
    title: "Produto",
    links: [
      { href: "/mercado", label: "Mercado ao vivo" },
      { href: "/perfil", label: "Perfil de investidor" },
      { href: "/carteira", label: "Carteira simulada" },
    ],
  },
  {
    title: "Ativos",
    links: [
      { href: "/ativo/bitcoin", label: "Bitcoin (BTC)" },
      { href: "/ativo/ethereum", label: "Ethereum (ETH)" },
      { href: "/mercado", label: "Todos os ativos" },
    ],
  },
  {
    title: "Aprender",
    links: [
      { href: "/#como-funciona", label: "Como funciona" },
      { href: "/#perguntas", label: "Perguntas frequentes" },
      { href: "/#seguranca", label: "Privacidade e dados" },
    ],
  },
];

export function Footer() {
  const { mode, setMode } = useApp();
  return (
    <footer className="relative mt-24 border-t border-line bg-surface/40">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="max-w-sm">
            <VetraLogo size={32} />
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Sua visão do mercado. Sua carteira. Acompanhe criptoativos com cotações reais e pratique investir com dinheiro
              fictício, de acordo com o seu perfil.
            </p>
            <p className="mt-4">
              {mode === "live" ? (
                <button type="button" className="text-sm text-brand hover:underline" onClick={() => setMode("demo")}>
                  Usar modo demonstrativo
                </button>
              ) : (
                <button type="button" className="text-sm text-brand hover:underline" onClick={() => setMode("live")}>
                  Voltar às cotações reais
                </button>
              )}
            </p>
          </div>
          {FOOTER_COLS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="font-display text-sm font-bold text-ink">{col.title}</h2>
              <ul className="mt-4 space-y-3">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className="text-sm text-muted transition-colors hover:text-brand">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 border-t border-line pt-6 text-xs leading-relaxed text-muted">
          <p>
            Vetra Invest é um simulador educativo. Nenhuma informação aqui é recomendação de investimento, e as carteiras usam
            apenas dinheiro fictício. Perfil e carteira ficam salvos somente neste navegador, neste dispositivo.
          </p>
          <p className="mt-2">© {new Date().getFullYear()} Vetra Invest</p>
        </div>
      </div>
    </footer>
  );
}
