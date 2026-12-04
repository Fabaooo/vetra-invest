"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { formatSignedPercent, TREND_LABEL, trendOf } from "@/lib/format";

export function cx(...xs: (string | false | null | undefined)[]) {
  return xs.filter(Boolean).join(" ");
}

/** Variação com cor + sinal + seta + rótulo (nunca só cor). */
export function Change({ value, size = "sm", label = true }: { value: number | null; size?: "sm" | "lg"; label?: boolean }) {
  if (value === null || !Number.isFinite(value)) {
    return <span className="text-muted">Indisponível</span>;
  }
  const t = trendOf(value);
  const arrow = t === "up" ? "▲" : t === "down" ? "▼" : "■";
  return (
    <span
      className={cx(
        "num inline-flex items-center gap-1 font-medium whitespace-nowrap",
        t === "up" && "text-up",
        t === "down" && "text-down",
        t === "flat" && "text-muted",
        size === "lg" ? "text-base" : "text-sm",
      )}
    >
      <span aria-hidden="true" className="text-[0.7em]">
        {arrow}
      </span>
      {formatSignedPercent(value)}
      {label && <span className="sr-only"> ({TREND_LABEL[t]})</span>}
      {label && size === "lg" && (
        <span aria-hidden="true" className="text-xs font-normal opacity-80">
          {TREND_LABEL[t].toLowerCase()}
        </span>
      )}
    </span>
  );
}

export interface SegOption<T extends string> {
  id: T;
  label: string;
  short?: string;
}

/** Grupo de botões exclusivo (rádio) acessível por teclado. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  size = "md",
}: {
  options: SegOption<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  size?: "sm" | "md";
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border border-line bg-bg p-0.5">
      {options.map((o, i) => {
        const active = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(o.id)}
            onKeyDown={(e) => {
              const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
              if (!d) return;
              e.preventDefault();
              const next = options[(i + d + options.length) % options.length];
              onChange(next.id);
              const btns = (e.currentTarget.parentElement?.querySelectorAll("button") ?? []) as NodeListOf<HTMLButtonElement>;
              btns[(i + d + options.length) % options.length]?.focus();
            }}
            className={cx(
              "rounded-md font-medium transition-colors",
              size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm",
              active ? "bg-brand text-brand-ink" : "text-muted hover:text-ink",
            )}
          >
            {o.short ? (
              <>
                <span className="sm:hidden">{o.short}</span>
                <span className="hidden sm:inline">{o.label}</span>
              </>
            ) : (
              o.label
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx("relative rounded-xl border border-line bg-surface", className)}>{children}</section>;
}

export function Notice({
  tone = "info",
  title,
  children,
  action,
}: {
  tone?: "info" | "warn" | "error" | "demo";
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  const styles = {
    info: "border-line bg-surface-2",
    warn: "border-warn/50 bg-warn/10",
    error: "border-down/50 bg-down/10",
    demo: "border-warn/60 bg-warn/10",
  }[tone];
  const icon = { info: "ℹ", warn: "!", error: "✕", demo: "◆" }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cx("flex flex-wrap items-start gap-3 rounded-lg border px-4 py-3 text-sm", styles)}>
      <span aria-hidden="true" className="mt-0.5 font-bold">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        {children && <div className="mt-0.5 text-muted">{children}</div>}
      </div>
      {action}
    </div>
  );
}

export function Button({
  children,
  variant = "primary",
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" }) {
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "bg-brand text-brand-ink hover:bg-brand-strong",
        variant === "secondary" && "border border-line bg-surface-2 text-ink hover:border-brand",
        variant === "ghost" && "text-brand hover:underline",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx("animate-pulse rounded bg-surface-2", className)} />;
}

export function DemoBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-warn/60 bg-warn/10 px-2 py-0.5 text-xs font-semibold text-warn">
      <span aria-hidden="true">◆</span> Dados demonstrativos
    </span>
  );
}

export function SimBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-brand/50 bg-brand/10 px-2 py-0.5 text-xs font-semibold text-brand">
      Simulação · dinheiro fictício
    </span>
  );
}
