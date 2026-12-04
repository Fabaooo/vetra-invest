"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { assistantPost, assistantStatus, fetchQuotes, type ApiError } from "@/lib/client/api";
import { formatMoney, parseBrlInput } from "@/lib/format";
import { createPortfolio, MAX_CAPITAL, MIN_CAPITAL, PortfolioError } from "@/lib/portfolio/portfolio";
import { storage } from "@/lib/portfolio/storage";
import { classify, findConflicts, LEVEL_DESCRIPTION, LEVEL_LABEL, type Conflict } from "@/lib/profile/classify";
import { getOption, isComplete, nextUnanswered, QUESTIONS, type Answers, type QuestionId } from "@/lib/profile/questions";
import { ProviderError } from "./ProviderError";
import { useApp } from "./providers";
import { Button, Card, cx, DemoBadge, Notice } from "./ui";

interface Msg {
  role: "assistant" | "user";
  text: string;
}

const INTRO =
  "Olá! Vou fazer seis perguntas rápidas, uma por vez, para entender sua experiência, seus objetivos e sua relação com risco. Com isso eu monto uma carteira simulada, com dinheiro fictício.";

type Stage = "chat" | "summary";

export function ProfileFlow() {
  const { mode } = useApp();
  const router = useRouter();
  const [loaded, setLoaded] = useState(false);
  const [answers, setAnswers] = useState<Answers>({});
  const [ack, setAck] = useState<string[]>([]);
  const [stage, setStage] = useState<Stage>("chat");
  const [msgs, setMsgs] = useState<Msg[]>([{ role: "assistant", text: INTRO }]);
  const [ai, setAi] = useState<boolean | null>(null);

  useEffect(() => {
    const saved = storage.loadProfile();
    if (saved) {
      setAnswers(saved.answers);
      setAck(saved.acknowledged ?? []);
      if (isComplete(saved.answers) && findConflicts(saved.answers, saved.acknowledged).length === 0) setStage("summary");
    }
    setLoaded(true);
    assistantStatus().then(setAi);
  }, []);

  useEffect(() => {
    if (loaded) storage.saveProfile({ answers, acknowledged: ack, updatedAt: new Date().toISOString() });
  }, [answers, ack, loaded]);

  const conflicts = isComplete(answers) ? findConflicts(answers, ack) : [];
  const current = nextUnanswered(answers);

  function answer(qid: QuestionId, optionId: string, echo = true) {
    const opt = getOption(qid, optionId)!;
    const next = { ...answers, [qid]: optionId };
    setAnswers(next);
    // Uma resposta alterada pode criar um conflito novo: limpa reconhecimentos antigos.
    setAck([]);
    const add: Msg[] = echo ? [{ role: "user", text: opt.label }] : [];
    if (isComplete(next) && findConflicts(next).length === 0) {
      add.push({ role: "assistant", text: "Obrigado! Confira abaixo o resumo do que entendi." });
      setMsgs((m) => [...m, ...add]);
      setStage("summary");
    } else {
      setMsgs((m) => [...m, ...add]);
    }
  }

  function resolve(c: Conflict, i: number) {
    const opt = c.options[i];
    const patched = { ...answers, ...opt.patch };
    const nextAck = Object.keys(opt.patch).length ? ack : [...ack, c.id];
    setAnswers(patched);
    setAck(nextAck);
    setMsgs((m) => [...m, { role: "user", text: opt.label }]);
    if (findConflicts(patched, nextAck).length === 0) {
      setMsgs((m) => [...m, { role: "assistant", text: "Entendido, obrigado por esclarecer! Confira o resumo abaixo." }]);
      setStage("summary");
    }
  }

  function restart() {
    setAnswers({});
    setAck([]);
    setMsgs([{ role: "assistant", text: INTRO }]);
    setStage("chat");
  }

  if (!loaded) return null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">Meu perfil de investidor</h1>
          <p className="text-sm text-muted">Uma conversa curta para montar sua carteira simulada.</p>
        </div>
        {ai === false && (
          <span className="rounded-full border border-line bg-surface-2 px-2.5 py-1 text-xs font-semibold text-muted" title="Nenhum serviço de IA configurado no servidor">
            Modo questionário guiado (sem IA)
          </span>
        )}
        {ai === true && (
          <span className="rounded-full border border-brand/50 bg-brand/10 px-2.5 py-1 text-xs font-semibold text-brand">Assistente com IA</span>
        )}
      </div>

      {stage === "chat" ? (
        <Chat
          msgs={msgs}
          current={current}
          answered={QUESTIONS.length - (current ? QUESTIONS.filter((q) => !answers[q.id]).length : 0)}
          conflict={!current ? conflicts[0] : undefined}
          ai={ai === true}
          onAnswer={answer}
          onResolve={resolve}
          onAssistant={(m) => setMsgs((x) => [...x, ...m])}
        />
      ) : (
        <Summary
          answers={answers}
          conflicts={conflicts}
          onChange={(qid, v) => answer(qid, v, false)}
          onResolve={(c, i) => {
            const opt = c.options[i];
            setAnswers({ ...answers, ...opt.patch });
            if (!Object.keys(opt.patch).length) setAck([...ack, c.id]);
          }}
          onRestart={restart}
          mode={mode}
          onCreated={() => router.push("/carteira")}
        />
      )}
      <p className="mt-6 text-xs text-muted">Suas respostas ficam salvas somente neste navegador, neste dispositivo.</p>
    </div>
  );
}

/* ---------------- Conversa ---------------- */

function Chat({
  msgs,
  current,
  answered,
  conflict,
  ai,
  onAnswer,
  onResolve,
  onAssistant,
}: {
  msgs: Msg[];
  current: (typeof QUESTIONS)[number] | undefined;
  answered: number;
  conflict?: Conflict;
  ai: boolean;
  onAnswer: (q: QuestionId, o: string) => void;
  onResolve: (c: Conflict, i: number) => void;
  onAssistant: (m: Msg[]) => void;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const firstOption = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [msgs.length, current?.id, conflict?.id]);

  useEffect(() => {
    if (msgs.length > 1) firstOption.current?.focus({ preventScroll: true });
  }, [current?.id, conflict?.id, msgs.length]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!current || !text.trim()) return;
    const userText = text.trim();
    setText("");
    setBusy(true);
    setAiError(null);
    onAssistant([{ role: "user", text: userText }]);
    try {
      const r = await assistantPost<{ optionId: string | null; reply: string }>({ action: "interpret", questionId: current.id, text: userText });
      if (r.optionId) {
        onAssistant([{ role: "assistant", text: `${r.reply} Registrei: “${getOption(current.id, r.optionId)!.label}”.` }]);
        onAnswer(current.id, r.optionId);
      } else {
        onAssistant([{ role: "assistant", text: r.reply }]);
      }
    } catch (err) {
      setAiError((err as ApiError).message ?? "O assistente não respondeu. Use as opções.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="p-4 sm:p-5">
      <div className="mb-3 flex items-center gap-3 text-xs text-muted">
        <span>
          Pergunta {Math.min(answered + 1, QUESTIONS.length)} de {QUESTIONS.length}
        </span>
        <div className="h-1.5 flex-1 overflow-hidden rounded bg-surface-2" role="progressbar" aria-label="Progresso do perfil" aria-valuemin={0} aria-valuemax={QUESTIONS.length} aria-valuenow={answered}>
          <div className="h-full bg-brand transition-all" style={{ width: `${(answered / QUESTIONS.length) * 100}%` }} />
        </div>
      </div>

      <ol className="space-y-3" aria-live="polite">
        {msgs.map((m, i) => (
          <li key={i} className={cx("flex", m.role === "user" ? "justify-end" : "justify-start")}>
            <p
              className={cx(
                "max-w-[85%] rounded-2xl px-3.5 py-2 text-sm",
                m.role === "user" ? "rounded-br-sm bg-brand/15 text-ink" : "rounded-bl-sm bg-surface-2",
              )}
            >
              <span className="sr-only">{m.role === "user" ? "Você: " : "Assistente: "}</span>
              {m.text}
            </p>
          </li>
        ))}
        {current && (
          <li className="flex justify-start">
            <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-surface-2 px-3.5 py-2 text-sm">
              <p className="font-semibold">{current.text}</p>
              {current.help && <p className="mt-1 text-muted">{current.help}</p>}
            </div>
          </li>
        )}
        {conflict && (
          <li className="flex justify-start">
            <div className="max-w-[85%] rounded-2xl rounded-bl-sm border border-warn/50 bg-warn/10 px-3.5 py-2 text-sm">
              <p className="mb-1 text-xs font-semibold text-warn">Preciso de um esclarecimento</p>
              <p>{conflict.message}</p>
            </div>
          </li>
        )}
      </ol>
      <div ref={endRef} />

      {current && (
        <div className="mt-4" role="group" aria-label={`Opções: ${current.text}`}>
          <div className="grid gap-2">
            {current.options.map((o, i) => (
              <button
                key={o.id}
                ref={i === 0 ? firstOption : undefined}
                type="button"
                disabled={busy}
                onClick={() => onAnswer(current.id, o.id)}
                className="rounded-lg border border-line bg-bg px-3 py-2.5 text-left text-sm hover:border-brand focus-visible:border-brand disabled:opacity-50"
              >
                {o.label}
              </button>
            ))}
          </div>
          {ai && (
            <form onSubmit={submit} className="mt-3 flex gap-2">
              <label htmlFor="resposta-livre" className="sr-only">
                Responder com suas palavras ou tirar uma dúvida
              </label>
              <input
                id="resposta-livre"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Ou escreva com suas palavras / tire uma dúvida"
                className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 py-2 text-sm"
                maxLength={500}
              />
              <Button type="submit" disabled={busy || !text.trim()}>
                {busy ? "Pensando…" : "Enviar"}
              </Button>
            </form>
          )}
          {aiError && <p className="mt-2 text-xs text-down">{aiError}</p>}
        </div>
      )}
      {conflict && (
        <div className="mt-4 grid gap-2" role="group" aria-label="Opções de esclarecimento">
          {conflict.options.map((o, i) => (
            <button
              key={o.label}
              ref={i === 0 ? firstOption : undefined}
              type="button"
              onClick={() => onResolve(conflict, i)}
              className="rounded-lg border border-line bg-bg px-3 py-2.5 text-left text-sm hover:border-brand"
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </Card>
  );
}

/* ---------------- Resumo, edição e geração ---------------- */

function Summary({
  answers,
  conflicts,
  onChange,
  onResolve,
  onRestart,
  mode,
  onCreated,
}: {
  answers: Answers;
  conflicts: Conflict[];
  onChange: (q: QuestionId, v: string) => void;
  onResolve: (c: Conflict, i: number) => void;
  onRestart: () => void;
  mode: "live" | "demo";
  onCreated: () => void;
}) {
  const [editing, setEditing] = useState<QuestionId | null>(null);
  const [amountText, setAmountText] = useState("10.000,00");
  const [error, setError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<ApiError | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const complete = isComplete(answers);
  const profile = complete ? classify(answers) : null;
  const amount = parseBrlInput(amountText);

  async function generate(replace = false) {
    setError(null);
    setApiError(null);
    if (amount === null || amount < MIN_CAPITAL || amount > MAX_CAPITAL) {
      setError(`Informe um valor entre ${formatMoney(MIN_CAPITAL)} e ${formatMoney(MAX_CAPITAL)}.`);
      return;
    }
    if (!replace && storage.loadPortfolio(mode)) {
      setConfirming(true);
      return;
    }
    setBusy(true);
    try {
      let quotes: Awaited<ReturnType<typeof fetchQuotes>> | null = null;
      try {
        quotes = await fetchQuotes("BRL", mode, true);
      } catch (e) {
        // Uma carteira 100% em reais não depende de cotações.
        if (profile?.level !== 0) throw e;
      }
      const { portfolio } = createPortfolio({
        answers,
        initialBrl: amount,
        mode,
        quotes: quotes?.quotes ?? [],
        quoteSource: quotes?.source ?? "Sem cotações (carteira só com saldo em reais)",
        quotesAt: quotes?.updatedAt ?? new Date().toISOString(),
      });
      if (!storage.savePortfolio(portfolio)) throw new PortfolioError("Não foi possível salvar a carteira neste navegador.");
      onCreated();
    } catch (e) {
      if (e instanceof PortfolioError) setError(e.message);
      else setApiError(e as ApiError);
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="text-lg font-semibold">Resumo do que entendi</h2>
          <Button variant="ghost" onClick={onRestart}>
            Refazer a conversa
          </Button>
        </div>
        <dl className="mt-3 divide-y divide-line/70">
          {QUESTIONS.map((q) => (
            <div key={q.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <dt className="w-full text-xs text-muted sm:w-48">{q.topic}</dt>
              <dd className="min-w-0 flex-1 text-sm">
                {editing === q.id ? (
                  <label className="flex flex-wrap items-center gap-2">
                    <span className="sr-only">{q.text}</span>
                    <select
                      autoFocus
                      value={answers[q.id] ?? ""}
                      onChange={(e) => {
                        onChange(q.id, e.target.value);
                        setEditing(null);
                      }}
                      onBlur={() => setEditing(null)}
                      className="w-full rounded-lg border border-line bg-bg px-2 py-1.5 text-sm"
                    >
                      {q.options.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  getOption(q.id, answers[q.id])?.label ?? <span className="text-muted">Sem resposta</span>
                )}
              </dd>
              {editing !== q.id && (
                <button type="button" onClick={() => setEditing(q.id)} className="text-sm text-brand hover:underline" aria-label={`Alterar resposta: ${q.topic}`}>
                  Alterar
                </button>
              )}
            </div>
          ))}
        </dl>
      </Card>

      {conflicts.map((c) => (
        <Notice key={c.id} tone="warn" title="Preciso de um esclarecimento antes de concluir">
          <p className="text-ink">{c.message}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {c.options.map((o, i) => (
              <Button key={o.label} variant="secondary" onClick={() => onResolve(c, i)}>
                {o.label}
              </Button>
            ))}
          </div>
        </Notice>
      ))}

      {profile && conflicts.length === 0 && (
        <Card className="p-4 sm:p-5">
          <p className="text-xs uppercase tracking-wide text-muted">Seu perfil</p>
          <p className="mt-1 text-2xl font-bold text-brand">{profile.label}</p>
          <p className="mt-1 text-sm text-muted">{LEVEL_DESCRIPTION[profile.level]}</p>
          <dl className="mt-4 grid gap-3 sm:grid-cols-3">
            {[
              { k: "Experiência", v: ["Iniciante", "Básica", "Intermediária", "Avançada"][profile.experience] },
              { k: "Disposição para oscilações", v: LEVEL_LABEL[profile.tolerance] },
              { k: "Capacidade de absorver perdas", v: LEVEL_LABEL[profile.capacity] },
            ].map((d) => (
              <div key={d.k} className="rounded-lg bg-surface-2 p-3">
                <dt className="text-xs text-muted">{d.k}</dt>
                <dd className="font-semibold">{d.v}</dd>
              </div>
            ))}
          </dl>
          <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-muted">
            {profile.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </Card>
      )}

      {profile && conflicts.length === 0 && (
        <Card className="p-4 sm:p-5">
          <h2 className="text-lg font-semibold">Gerar carteira simulada</h2>
          <p className="mt-1 text-sm text-muted">
            Informe um valor fictício em reais. Nenhum dinheiro real é usado.
            {mode === "demo" && " As cotações serão demonstrativas e a carteira ficará separada das simulações com cotações reais."}
          </p>
          {mode === "demo" && (
            <div className="mt-2">
              <DemoBadge />
            </div>
          )}
          <form
            className="mt-3 flex flex-wrap items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              generate();
            }}
          >
            <label className="flex-1 basis-52">
              <span className="mb-1 block text-xs text-muted">Capital fictício inicial (R$)</span>
              <span className="flex items-center rounded-lg border border-line bg-bg focus-within:border-brand">
                <span className="pl-3 text-sm text-muted" aria-hidden="true">
                  R$
                </span>
                <input
                  inputMode="decimal"
                  value={amountText}
                  onChange={(e) => setAmountText(e.target.value)}
                  aria-describedby="valor-ajuda"
                  aria-invalid={!!error}
                  className="num w-full bg-transparent px-2 py-2 text-base outline-none"
                />
              </span>
            </label>
            <Button type="submit" disabled={busy}>
              {busy ? "Gerando…" : "Gerar carteira"}
            </Button>
          </form>
          <p id="valor-ajuda" className="mt-1 text-xs text-muted">
            {amount !== null && amount >= MIN_CAPITAL ? `Valor: ${formatMoney(amount)}` : `Mínimo de ${formatMoney(MIN_CAPITAL)}.`}
          </p>
          {error && (
            <p role="alert" className="mt-2 text-sm text-down">
              {error}
            </p>
          )}
          {apiError && (
            <div className="mt-3">
              <ProviderError error={apiError} onRetry={() => generate(true)} />
            </div>
          )}
          {confirming && (
            <div role="alertdialog" aria-labelledby="confirm-title" className="mt-4 rounded-lg border border-warn/60 bg-warn/10 p-3 text-sm">
              <p id="confirm-title" className="font-semibold">
                Substituir a simulação atual?
              </p>
              <p className="mt-1 text-muted">
                Você já tem uma carteira {mode === "demo" ? "demonstrativa" : "simulada"} salva. Gerar outra apaga a anterior, incluindo quantidades e preços de entrada.
              </p>
              <div className="mt-2 flex gap-2">
                <Button onClick={() => generate(true)} disabled={busy}>
                  Substituir carteira
                </Button>
                <Button variant="secondary" onClick={() => setConfirming(false)} autoFocus>
                  Manter a atual
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
