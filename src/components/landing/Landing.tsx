import Link from "next/link";
import type { ReactNode } from "react";
import { HeroPanel, LiveMarketTable, MarketSummary, TickerStrip } from "./LiveWidgets";
import { Reveal } from "./Reveal";

/* ---------------------------------------------------------------------------
 * Página inicial da Vetra Invest.
 * Ordem: topo → faixa de cotações → destaques → mercado ao vivo → como funciona
 * → recursos → blocos de destaque → privacidade → perguntas → chamada final.
 * ------------------------------------------------------------------------- */

const ICONS = {
  chart: "M3 17l5-6 4 4 7-9M14 6h5v5",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0",
  wallet: "M3 7h15a3 3 0 013 3v7a3 3 0 01-3 3H6a3 3 0 01-3-3V7zm0 0V6a2 2 0 012-2h11M16 13.5h2",
  spark: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z",
  shield: "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3zm-3.5 9l2.5 2.5 4.5-5",
  coin: "M12 21a9 9 0 100-18 9 9 0 000 18zm0-13v8m-2.5-6h3.75a1.75 1.75 0 010 3.5h-2.5a1.75 1.75 0 000 3.5H14",
  bolt: "M13 2L4 14h7l-1 8 9-12h-7l1-8z",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3",
  device: "M7 3h10a1 1 0 011 1v16a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1zm4 15h2",
  book: "M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2V5zm0 14a2 2 0 012-2h13",
};

function Icon({ name, className = "h-5 w-5" }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d={ICONS[name]} />
    </svg>
  );
}

function IconBadge({ name }: { name: keyof typeof ICONS }) {
  return (
    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-brand/25 bg-brand/10 text-brand">
      <Icon name={name} />
    </span>
  );
}

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand">
      {children}
    </p>
  );
}

function SectionTitle({ eyebrow, title, text, center = false }: { eyebrow: string; title: ReactNode; text?: string; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">{title}</h2>
      {text && <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">{text}</p>}
    </div>
  );
}

function PrimaryCta({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-7 py-3.5 text-sm font-semibold text-brand-ink shadow-[0_0_40px_-8px_var(--color-brand)] transition hover:bg-brand-strong sm:text-base"
    >
      {children} <span aria-hidden="true">→</span>
    </Link>
  );
}

function SecondaryCta({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center justify-center gap-2 rounded-full border border-line bg-surface/60 px-7 py-3.5 text-sm font-semibold text-ink transition hover:border-brand/60 hover:bg-surface sm:text-base"
    >
      {children}
    </Link>
  );
}

const Container = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`mx-auto max-w-7xl px-4 sm:px-6 ${className}`}>{children}</div>
);

/* ------------------------------- Seções -------------------------------- */

function Hero() {
  return (
    <section aria-labelledby="hero-titulo" className="relative -mt-16 overflow-hidden pt-16">
      <div aria-hidden="true" className="bg-grid absolute inset-0" />
      <div aria-hidden="true" className="glow -top-48 left-1/2 h-[40rem] w-[64rem] -translate-x-1/2 bg-brand/20" />
      <Container className="relative grid items-center gap-14 py-16 sm:py-24 lg:grid-cols-[1.05fr_1fr] lg:py-28">
        <Reveal>
          <Eyebrow>
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-brand" /> Simulador educativo · dinheiro fictício
          </Eyebrow>
          <h1 id="hero-titulo" className="mt-6 font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
            Sua visão do mercado. <span className="text-gradient">Sua carteira.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
            Acompanhe criptoativos com cotações reais, descubra seu perfil de investidor e monte uma carteira simulada feita para
            você — sem arriscar um centavo.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <PrimaryCta href="/perfil">Montar minha carteira</PrimaryCta>
            <SecondaryCta href="/mercado">Ver o mercado</SecondaryCta>
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
            {["Sem cadastro", "Sem dinheiro real", "Gratuito"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span aria-hidden="true" className="text-brand">✓</span> {t}
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={150} className="lg:pl-6">
          <HeroPanel />
        </Reveal>
      </Container>
    </section>
  );
}

const HIGHLIGHTS: { icon: keyof typeof ICONS; title: string; text: string }[] = [
  { icon: "coin", title: "100% dinheiro fictício", text: "Pratique sem risco: todo o saldo da carteira é simulado." },
  { icon: "bolt", title: "Cotações reais", text: "Preços e variações atualizados a partir de um provedor de mercado." },
  { icon: "user", title: "Perfil em minutos", text: "Um questionário rápido mostra que tipo de investidor você é." },
  { icon: "lock", title: "Seus dados com você", text: "Perfil e carteira ficam salvos só no seu navegador." },
];

function Highlights() {
  return (
    <Container className="py-20">
      <ul className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {HIGHLIGHTS.map((h, i) => (
          <li key={h.title} className="bg-bg">
            <Reveal delay={i * 80} className="h-full p-7">
              <IconBadge name={h.icon} />
              <h3 className="mt-5 font-display text-lg font-bold">{h.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{h.text}</p>
            </Reveal>
          </li>
        ))}
      </ul>
    </Container>
  );
}

function LiveMarket() {
  return (
    <section aria-labelledby="mercado-titulo" className="relative overflow-x-clip">
      <div aria-hidden="true" className="glow -right-20 top-0 h-[30rem] w-[30rem] bg-sky-500/15" />
      <Container className="relative grid items-center gap-12 py-20 lg:grid-cols-[1fr_1.3fr]">
        <Reveal>
          <SectionTitle
            eyebrow="Mercado ao vivo"
            title={<span id="mercado-titulo">Acompanhe os preços <span className="text-gradient">em tempo real</span></span>}
            text="Veja quanto vale cada ativo, quem está subindo, quem está caindo e quem foi mais negociado nas últimas 24 horas. Clique em um ativo para abrir o gráfico completo."
          />
          <div className="mt-8">
            <MarketSummary />
          </div>
          <div className="mt-8">
            <SecondaryCta href="/mercado">Abrir o painel de mercado</SecondaryCta>
          </div>
        </Reveal>
        <Reveal delay={120}>
          <LiveMarketTable />
        </Reveal>
      </Container>
    </section>
  );
}

const STEPS = [
  { n: "01", title: "Descubra seu perfil", text: "Responda algumas perguntas sobre objetivos, prazo e como você reage a perdas.", href: "/perfil" },
  { n: "02", title: "Receba sua carteira", text: "A Vetra sugere uma distribuição de ativos compatível com o seu perfil.", href: "/perfil" },
  { n: "03", title: "Acompanhe o resultado", text: "Veja sua carteira simulada valorizar ou desvalorizar com os preços reais.", href: "/carteira" },
];

function HowItWorks() {
  return (
    <section id="como-funciona" aria-labelledby="como-titulo" className="scroll-mt-20">
      <Container className="py-20">
        <Reveal>
          <SectionTitle center eyebrow="Como funciona" title={<span id="como-titulo">Comece em 3 passos</span>} />
        </Reveal>
        <ol className="relative mt-14 grid gap-6 md:grid-cols-3">
          <div aria-hidden="true" className="absolute left-0 right-0 top-10 hidden h-px bg-gradient-to-r from-transparent via-brand/40 to-transparent md:block" />
          {STEPS.map((s, i) => (
            <li key={s.n}>
              <Reveal delay={i * 120} className="h-full">
                <Link href={s.href} className="card-hover glass relative flex h-full flex-col rounded-3xl p-7">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand font-display text-lg font-bold text-brand-ink">
                    {s.n}
                  </span>
                  <h3 className="mt-6 font-display text-xl font-bold">{s.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{s.text}</p>
                </Link>
              </Reveal>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

const FEATURES: { icon: keyof typeof ICONS; title: string; text: string; href: string; cta: string }[] = [
  { icon: "chart", title: "Mercado", text: "Cotações, gráficos de 24h a 1 ano e comparação entre ativos.", href: "/mercado", cta: "Ver mercado" },
  { icon: "user", title: "Perfil de investidor", text: "Descubra seu perfil, de preservação a arrojado.", href: "/perfil", cta: "Fazer o teste" },
  { icon: "wallet", title: "Carteira simulada", text: "Distribuição sugerida, histórico e desempenho da sua carteira.", href: "/carteira", cta: "Ver carteira" },
  { icon: "spark", title: "Assistente com IA", text: "Entenda seu perfil e sua carteira em linguagem simples (quando ativado).", href: "/perfil", cta: "Conversar" },
];

function Features() {
  return (
    <section aria-labelledby="recursos-titulo" className="cv-auto">
      <Container className="py-20">
        <Reveal>
          <SectionTitle
            eyebrow="Recursos"
            title={<span id="recursos-titulo">Tudo o que você precisa para <span className="text-gradient">aprender a investir</span></span>}
          />
        </Reveal>
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <li key={f.title}>
              <Reveal delay={i * 80} className="h-full">
                <Link href={f.href} className="card-hover group flex h-full flex-col rounded-3xl border border-line bg-surface p-7">
                  <IconBadge name={f.icon} />
                  <h3 className="mt-6 font-display text-xl font-bold">{f.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{f.text}</p>
                  <span className="mt-6 text-sm font-semibold text-brand">
                    {f.cta} <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-1">→</span>
                  </span>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* Ilustrações montadas com HTML (sem imagens externas). */

function ProfileMock() {
  const opts = ["Vendo tudo para não perder mais", "Espero o mercado se recuperar", "Aproveito para comprar mais"];
  return (
    <div aria-hidden="true" className="glass rounded-3xl p-6 sm:p-8">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>Pergunta 4 de 6</span>
        <span>67%</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full w-[67%] rounded-full bg-gradient-to-r from-brand to-sky-400" />
      </div>
      <p className="mt-6 font-display text-lg font-bold">Se sua carteira caísse 20% em um mês, o que você faria?</p>
      <ul className="mt-5 space-y-3">
        {opts.map((o, i) => (
          <li
            key={o}
            className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${i === 1 ? "border-brand bg-brand/10 text-ink" : "border-line text-muted"}`}
          >
            <span className={`h-4 w-4 shrink-0 rounded-full border-2 ${i === 1 ? "border-brand bg-brand" : "border-line"}`} />
            {o}
          </li>
        ))}
      </ul>
      <div className="mt-6 flex items-center gap-3 rounded-2xl border border-line bg-bg/50 px-4 py-3">
        <span className="text-brand">
          <Icon name="user" />
        </span>
        <span className="text-sm">
          Perfil provável: <strong className="text-brand">Moderado</strong>
        </span>
      </div>
    </div>
  );
}

function PortfolioMock() {
  const slices = [
    { label: "Saldo em reais", v: 30, c: "#8b9bb4" },
    { label: "Bitcoin", v: 35, c: "#e76624" },
    { label: "Ethereum", v: 20, c: "#338ced" },
    { label: "Stablecoins", v: 15, c: "#26a17b" },
  ];
  const r = 52;
  const circ = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div aria-hidden="true" className="glass rounded-3xl p-6 sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted">Valor da carteira</p>
          <p className="num mt-1 font-display text-3xl font-bold">R$ 10.482,37</p>
          <p className="num mt-1 text-sm font-medium text-up">▲ +4,82% desde o início</p>
        </div>
        <span className="rounded-full border border-brand/40 bg-brand/10 px-2.5 py-1 text-[11px] font-semibold text-brand">Simulação</span>
      </div>
      <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
        <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0 -rotate-90">
          {slices.map((s) => {
            const len = (s.v / 100) * circ;
            const el = (
              <circle key={s.label} cx="70" cy="70" r={r} fill="none" stroke={s.c} strokeWidth="18" strokeDasharray={`${len - 2} ${circ}`} strokeDashoffset={-acc} />
            );
            acc += len;
            return el;
          })}
        </svg>
        <ul className="w-full space-y-2.5">
          {slices.map((s) => (
            <li key={s.label} className="flex items-center gap-3 text-sm">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.c }} />
              <span className="flex-1 text-muted">{s.label}</span>
              <span className="num font-semibold">{s.v}%</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Spotlight({
  id,
  eyebrow,
  title,
  text,
  bullets,
  cta,
  visual,
  reverse = false,
}: {
  id: string;
  eyebrow: string;
  title: ReactNode;
  text: string;
  bullets: string[];
  cta: { href: string; label: string };
  visual: ReactNode;
  reverse?: boolean;
}) {
  return (
    <section aria-labelledby={id} className="cv-auto relative overflow-x-clip">
      <Container className="grid items-center gap-12 py-20 lg:grid-cols-2 lg:gap-20">
        <Reveal className={reverse ? "lg:order-2" : ""}>
          <SectionTitle eyebrow={eyebrow} title={<span id={id}>{title}</span>} text={text} />
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {bullets.map((b) => (
              <li key={b} className="flex gap-3 text-sm leading-relaxed">
                <span aria-hidden="true" className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand/15 text-[11px] text-brand">
                  ✓
                </span>
                {b}
              </li>
            ))}
          </ul>
          <div className="mt-9">
            <PrimaryCta href={cta.href}>{cta.label}</PrimaryCta>
          </div>
        </Reveal>
        <Reveal delay={120} className={`relative ${reverse ? "lg:order-1" : ""}`}>
          <div aria-hidden="true" className="glow left-0 top-0 h-[28rem] w-[28rem] bg-brand/20" />
          <div className="relative">{visual}</div>
        </Reveal>
      </Container>
    </section>
  );
}

function Privacy() {
  const items: { icon: keyof typeof ICONS; title: string; text: string }[] = [
    { icon: "device", title: "Tudo fica no seu dispositivo", text: "Perfil e carteira são salvos apenas neste navegador. Não há conta nem servidor guardando seus dados." },
    { icon: "shield", title: "Sem dinheiro de verdade", text: "Não pedimos dados bancários e nenhuma operação real é feita. É um ambiente para aprender." },
    { icon: "book", title: "Educação, não recomendação", text: "As sugestões servem para estudo e não são recomendação de investimento." },
  ];
  return (
    <section id="seguranca" aria-labelledby="seg-titulo" className="cv-auto scroll-mt-20">
      <Container className="py-20">
        <div className="relative overflow-hidden rounded-[2rem] border border-line bg-gradient-to-br from-surface-2 via-surface to-bg p-8 sm:p-14">
          <div aria-hidden="true" className="bg-grid absolute inset-0 opacity-60" />
          <div aria-hidden="true" className="glow -right-40 -top-40 h-[32rem] w-[32rem] bg-brand/25" />
          <div className="relative">
            <Reveal>
              <SectionTitle
                eyebrow="Privacidade"
                title={<span id="seg-titulo">Aprenda com <span className="text-gradient">tranquilidade</span></span>}
              />
            </Reveal>
            <ul className="mt-12 grid gap-8 md:grid-cols-3">
              {items.map((it, i) => (
                <li key={it.title}>
                  <Reveal delay={i * 100}>
                    <IconBadge name={it.icon} />
                    <h3 className="mt-5 font-display text-lg font-bold">{it.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{it.text}</p>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}

const FAQ = [
  { q: "A Vetra Invest usa dinheiro de verdade?", a: "Não. Toda carteira é simulada com dinheiro fictício. Você não precisa informar dados bancários e nenhuma compra real é feita." },
  { q: "De onde vêm as cotações?", a: "Os preços vêm de um provedor de dados de mercado (CoinGecko). Se ele estiver indisponível, você pode usar o modo demonstrativo, com dados gerados para estudo." },
  { q: "Preciso criar uma conta?", a: "Não. Seu perfil e sua carteira ficam salvos no próprio navegador. Se você limpar os dados do navegador ou trocar de dispositivo, eles não são levados junto." },
  { q: "Como o meu perfil de investidor é definido?", a: "Por um questionário sobre objetivos, prazo, experiência e como você reage a perdas. O resultado indica um perfil e uma distribuição de ativos compatível." },
  { q: "As sugestões são recomendação de investimento?", a: "Não. A Vetra Invest é uma ferramenta educativa. Antes de investir dinheiro real, procure informação de fontes oficiais e, se possível, um profissional certificado." },
  { q: "Posso ver os valores em dólar?", a: "Sim. Use o seletor BRL/USD no topo do site para trocar a moeda de todas as cotações." },
];

function Faq() {
  return (
    <section id="perguntas" aria-labelledby="faq-titulo" className="cv-auto scroll-mt-20">
      <Container className="grid gap-12 py-20 lg:grid-cols-[1fr_1.5fr]">
        <Reveal>
          <SectionTitle
            eyebrow="Perguntas frequentes"
            title={<span id="faq-titulo">Ficou com alguma dúvida?</span>}
            text="Reunimos as perguntas mais comuns sobre a Vetra Invest."
          />
        </Reveal>
        <Reveal delay={100}>
          <div className="divide-y divide-line rounded-3xl border border-line bg-surface/60">
            {FAQ.map((f) => (
              <details key={f.q} className="group px-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-display text-base font-bold sm:text-lg">
                  {f.q}
                  <span
                    aria-hidden="true"
                    className="faq-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line text-brand transition-transform duration-300"
                  >
                    +
                  </span>
                </summary>
                <p className="pb-6 pr-12 text-sm leading-relaxed text-muted sm:text-base">{f.a}</p>
              </details>
            ))}
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

function FinalCta() {
  return (
    <Container className="py-20">
      <Reveal>
        <div className="relative overflow-hidden rounded-[2rem] border border-brand/30 px-6 py-16 text-center sm:px-16 sm:py-20">
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-brand/25 via-surface to-sky-500/15" />
          <div aria-hidden="true" className="bg-grid absolute inset-0" />
          <div className="relative mx-auto max-w-2xl">
            <h2 className="font-display text-3xl font-bold leading-tight tracking-tight sm:text-5xl">Pronto para montar sua primeira carteira?</h2>
            <p className="mt-5 text-lg text-muted">Leva poucos minutos e não custa nada. Nenhum dinheiro de verdade envolvido.</p>
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <PrimaryCta href="/perfil">Começar agora</PrimaryCta>
              <SecondaryCta href="/mercado">Explorar o mercado</SecondaryCta>
            </div>
          </div>
        </div>
      </Reveal>
    </Container>
  );
}

export function Landing() {
  return (
    <>
      <Hero />
      <TickerStrip />
      <Highlights />
      <LiveMarket />
      <HowItWorks />
      <Features />
      <Spotlight
        id="perfil-titulo"
        eyebrow="Perfil de investidor"
        title={<>Descubra que tipo de <span className="text-gradient">investidor você é</span></>}
        text="Perguntas simples sobre seus objetivos, seu prazo e como você lida com oscilações. No fim, você entende seu perfil e por que ele importa."
        bullets={["Questionário guiado em linguagem simples", "Assistente com IA opcional", "Explicação clara do resultado", "Pode refazer quando quiser"]}
        cta={{ href: "/perfil", label: "Fazer o teste de perfil" }}
        visual={<ProfileMock />}
      />
      <Spotlight
        reverse
        id="carteira-titulo"
        eyebrow="Carteira simulada"
        title={<>Uma carteira feita <span className="text-gradient">para o seu perfil</span></>}
        text="Receba uma sugestão de distribuição entre criptoativos e stablecoins e acompanhe o desempenho com os preços reais do mercado."
        bullets={["Distribuição sugerida por perfil", "Valorização acompanhada com preços reais", "Histórico de desempenho em gráfico", "Você escolhe o valor inicial fictício"]}
        cta={{ href: "/carteira", label: "Ver minha carteira" }}
        visual={<PortfolioMock />}
      />
      <Privacy />
      <Faq />
      <FinalCta />
    </>
  );
}
