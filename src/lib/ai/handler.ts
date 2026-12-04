import { allocate } from "../allocation/allocate";
import { PORTFOLIO_VERSION, type Portfolio } from "../portfolio/portfolio";
import { classify } from "../profile/classify";
import { isComplete, QUESTIONS, type QuestionId } from "../profile/questions";
import { aiConfig, aiEnabled, explainWithAi, interpretAnswer, sanitizeAnswers, type AiConfig } from "./assistant";
import type { JsonResponse } from "../market/service";

/** Lógica das rotas /api/assistant, independente do Next.js. */

export function handleAssistantStatus(c: AiConfig = aiConfig()): JsonResponse {
  return { status: 200, body: { enabled: aiEnabled(c) } };
}

export async function handleAssistantPost(raw: unknown, c: AiConfig = aiConfig()): Promise<JsonResponse> {
  if (!aiEnabled(c)) return { status: 503, body: { error: { code: "ai_disabled", message: "Assistente com IA não configurado." } } };
  const body = (raw ?? {}) as Record<string, unknown>;
  try {
    if (body.action === "interpret") {
      const qid = body.questionId as QuestionId;
      const text = typeof body.text === "string" ? body.text.trim() : "";
      if (!QUESTIONS.some((q) => q.id === qid) || !text) {
        return { status: 400, body: { error: { code: "bad_request", message: "Requisição inválida." } } };
      }
      return { status: 200, body: await interpretAnswer(c, qid, text) };
    }
    if (body.action === "explain") {
      const p = body.portfolio as Portfolio | undefined;
      const answers = sanitizeAnswers(p?.answers);
      if (!p || p.version !== PORTFOLIO_VERSION || !Array.isArray(p.positions) || !isComplete(answers)) {
        return { status: 400, body: { error: { code: "bad_request", message: "Carteira inválida." } } };
      }
      // Recalcula a distribuição pelas regras: a IA recebe apenas o resultado oficial.
      const { weights } = allocate(classify(answers).level, answers);
      const positions = Object.entries(weights)
        .sort((a, b) => b[1] - a[1])
        .map(([assetId, weightBp]) => ({ assetId, weightBp, amountCents: 0, entryPrice: 0, quantity: 0 }));
      const text = await explainWithAi(c, { ...p, answers, positions });
      return { status: 200, body: { text } };
    }
    return { status: 400, body: { error: { code: "bad_request", message: "Ação desconhecida." } } };
  } catch {
    return { status: 502, body: { error: { code: "ai_failed", message: "O assistente não respondeu. Use as opções abaixo." } } };
  }
}
