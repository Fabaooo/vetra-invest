/**
 * Logo da Vetra Invest: símbolo "V-gráfico" (um V cujo lado direito sobe como
 * uma linha de preço) + nome. Versões em arquivo ficam em /public/brand.
 */

const STROKE = "M14 18 L29 47 L37 33 L42 40 L51 19";

/** Símbolo. Abaixo de 24 px use `compact` (sem o ponto, traço mais grosso). */
export function VetraMark({ size = 32, compact = false, className }: { size?: number; compact?: boolean; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <rect width="64" height="64" rx="16" fill="#0f1b2d" />
      <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="15.25" fill="none" stroke="#22344d" strokeWidth="1.5" />
      <path
        d={STROKE}
        fill="none"
        stroke="var(--color-brand)"
        strokeWidth={compact ? 8 : 6.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {!compact && <circle cx="51" cy="17" r="4.8" fill="var(--color-brand)" />}
    </svg>
  );
}

/** Logo completa (símbolo + nome). */
export function VetraLogo({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`}>
      <VetraMark size={size} />
      <span className="font-display leading-none tracking-tight" style={{ fontSize: size * 0.7 }}>
        <span className="font-bold text-ink">Vetra</span> <span className="font-medium text-brand">Invest</span>
      </span>
    </span>
  );
}
