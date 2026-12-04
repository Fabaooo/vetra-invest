import { TOTAL_BP } from "../allocation/allocate";
import { formatPercent } from "../format";
import { assetLabel, type Portfolio } from "../portfolio/portfolio";
import { classify } from "../profile/classify";
import { getOption, getQuestion, isValidAnswer, QUESTIONS, type Answers, type QuestionId } from "../profile/questions";

/**
 * Integração com IA (somente servidor). A IA:
 *  - interpreta respostas em texto livre, escolhendo APENAS entre as opções
 *    válidas da pergunta (ou nenhuma), e esclarece termos;
 *  - explica uma carteira já calculada pelas regras.
 * Ela nunca calcula perfil, percentuais ou cotações.
 */

export interface AiConfig {
  apiKey?: string;
  model: string;
  fetchImpl?: typeof fetch;
}

export function aiConfig(env: Record<string, string | undefined> = process.env): AiConfig {
  return { apiKey: env.ANTHROPIC_API_KEY || undefined, model: env.ANTHROPIC_MODEL || "claude-sonnet-5-5" };
}

export const aiEnabled = (c: AiConfig) => !!c.apiKey;

const SYSTEM_BASE = `Você é o assistente da Vetra Invest, um simulador educativo de carteiras de criptoativos com dinheiro fictício.
Fale em português do Brasil, de forma simples, gentil e curta (no máximo 3 frases).
Nunca dê recomendação de investimento real, nunca cite cotações ou preços e nunca invente números.
Lembre, quando fizer sentido, que tudo é uma simulação.`;

async function callClaude(c: AiConfig, system: string, user: string, maxTokens = 400): Promise<string> {
  if (!c.apiKey) throw new Error("IA não configurada");
  const res = await (c.fetchImpl ?? fetch)("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": c.apiKey, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: c.model, max_tokens: maxTokens, system, messages: [{ role: "user", content: user }] }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Falha na IA (${res.status})`);
  const data = (await res.json()) as { content?: { type: string; text?: string }[] };
  return (data.content ?? []).map((b) => (b.type === "text" ? b.text ?? "" : "")).join("").trim();
}

export interface InterpretResult {
  /** id da opção escolhida; null quando a mensagem era uma dúvida ou ficou ambígua */
  optionId: string | null;
  reply: string;
}

/** Extrai o primeiro objeto JSON do texto e valida a opção contra a pergunta. */
export function parseInterpretation(questionId: QuestionId, text: string): InterpretResult {
  const match = text.match(/\{[\s\S]*\}/);
  try {
    const obj = JSON.parse(match ? match[0] : text) as { optionId?: unknown; reply?: unknown };
    const optionId = isValidAnswer(questionId, obj.optionId) ? obj.optionId : null;
    const reply = typeof obj.reply === "string" && obj.reply.trim() ? obj.reply.trim().slice(0, 600) : "";
    return { optionId, reply: reply || (optionId ? "Entendi." : "Pode escolher uma das opções abaixo?") };
  } catch {
    return { optionId: null, reply: "Não consegui entender. Pode escolher uma das opções abaixo?" };
  }
}

export async function interpretAnswer(
  c: AiConfig,
  questionId: QuestionId,
  userText: string,
): Promise<InterpretResult> {
  const q = getQuestion(questionId);
  const options = q.options.map((o) => `- ${o.id}: ${o.label}`).join("\n");
  const system = `${SYSTEM_BASE}
Sua tarefa: ler a mensagem do usuário em resposta à pergunta abaixo.
Se a mensagem corresponder claramente a UMA das opções, devolva o id dela.
Se for uma dúvida (ex.: "o que é stablecoin?") ou estiver ambígua, devolva optionId null e responda à dúvida ou peça esclarecimento, terminando com a pergunta de novo em outras palavras.
Responda SOMENTE com JSON no formato {"optionId": "<id ou null>", "reply": "<texto curto>"}.

Pergunta: ${q.text}
Opções válidas:
${options}`;
  const text = await callClaude(c, system, userText.slice(0, 800), 300);
  return parseInterpretation(questionId, text);
}

/** Percentuais permitidos numa explicação: os da carteira e os citados nas perguntas. */
function allowedPercents(p: Portfolio): Set<string> {
  const s = new Set<string>(["10", "20", "30", "5", "100"]);
  for (const x of p.positions) s.add(String(Math.round((x.weightBp / TOTAL_BP) * 1000) / 10).replace(".", ","));
  for (const x of p.positions) s.add(String(Math.round((x.weightBp / TOTAL_BP) * 100)));
  return s;
}

/** Rejeita explicações que citem percentuais diferentes dos calculados ou valores em R$/US$. */
export function validateExplanation(p: Portfolio, text: string): boolean {
  if (!text || /(R\$|US\$|\$\s?\d)/.test(text)) return false;
  const allowed = allowedPercents(p);
  for (const m of text.matchAll(/(\d+(?:[.,]\d+)?)\s?%/g)) {
    if (!allowed.has(m[1].replace(".", ",").replace(/,0$/, ""))) return false;
  }
  return true;
}

export function explanationPrompt(p: Portfolio): string {
  const profile = classify(p.answers);
  const answers = QUESTIONS.map((q) => `- ${q.topic}: ${getOption(q.id, p.answers[q.id])?.summary}`).join("\n");
  const dist = p.positions
    .map((x) => `- ${assetLabel(x.assetId)}: ${formatPercent((x.weightBp / TOTAL_BP) * 100, 0)}`)
    .join("\n");
  return `Perfil calculado pelas regras: ${profile.label}.
Respostas:
${answers}
Regras que justificam o perfil:
${profile.reasons.map((r) => `- ${r}`).join("\n")}
Distribuição calculada (não altere):
${dist}`;
}

export async function explainWithAi(c: AiConfig, p: Portfolio): Promise<string | null> {
  const system = `${SYSTEM_BASE}
Explique em até 5 frases por que a carteira simulada abaixo tem essa composição, relacionando-a às respostas do usuário.
Use somente os percentuais fornecidos, sem criar novos números, sem citar valores em reais ou dólares e sem sugerir mudanças na distribuição.`;
  const text = await callClaude(c, system, explanationPrompt(p), 500);
  return validateExplanation(p, text) ? text : null;
}

export function sanitizeAnswers(a: unknown): Answers {
  const out: Answers = {};
  if (a && typeof a === "object") {
    for (const q of QUESTIONS) {
      const v = (a as Record<string, unknown>)[q.id];
      if (isValidAnswer(q.id, v)) out[q.id] = v;
    }
  }
  return out;
}
