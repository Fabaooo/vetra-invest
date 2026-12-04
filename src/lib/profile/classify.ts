import { getOption, isComplete, type Answers, type QuestionId } from "./questions";

/**
 * Regras explícitas de classificação do perfil.
 *
 * Três dimensões são avaliadas separadamente, cada uma de 0 a 3:
 *  - experiência (familiaridade com investimentos);
 *  - disposição para oscilações (reação à queda, limitada pelo objetivo);
 *  - capacidade de absorver perdas (prazo, disponibilidade e orçamento).
 *
 * Nível final = menor valor entre disposição e capacidade; quem nunca investiu
 * fica limitado ao nível Moderado. Experiência não aumenta a capacidade: uma
 * pessoa experiente que precisa do dinheiro logo continua com capacidade baixa.
 */

export type Level = 0 | 1 | 2 | 3;

export const LEVEL_LABEL: Record<Level, string> = {
  0: "Preservação",
  1: "Conservador",
  2: "Moderado",
  3: "Arrojado",
};

export const LEVEL_DESCRIPTION: Record<Level, string> = {
  0: "Prioridade total a manter o valor disponível, sem exposição a oscilações.",
  1: "Maior parte em reserva e stablecoin, com pequena exposição a criptoativos consolidados.",
  2: "Equilíbrio entre reserva e criptoativos, concentrado nos mais consolidados.",
  3: "Maior exposição a criptoativos, aceitando oscilações fortes em busca de retorno.",
};

const EXPERIENCE: Record<string, Level> = { none: 0, basic: 1, markets: 2, crypto: 3 };
const REACTION: Record<string, Level> = { sellAll: 0, sellPart: 1, hold: 2, buyMore: 3 };
/** Teto que o objetivo impõe à disposição. */
const OBJECTIVE_CAP: Record<string, Level> = { preserve: 1, learn: 2, grow: 2, maximize: 3 };
const HORIZON: Record<string, Level> = { lt6m: 1, "6m2y": 1, "2y5y": 2, gt5y: 3 };
const LOSS: Record<string, Level> = { none: 0, low: 1, medium: 2, high: 3 };
/** Teto que a necessidade de liquidez impõe à capacidade (a necessidade parcial é tratada na alocação, Regra 3). */
const LIQUIDITY_CAP: Record<string, Level> = { all: 1, part: 3, none: 3 };

export interface ProfileResult {
  level: Level;
  label: string;
  experience: Level;
  tolerance: Level;
  capacity: Level;
  /** Regras que determinaram o resultado, em linguagem simples. */
  reasons: string[];
}

const min = (...xs: Level[]) => Math.min(...xs) as Level;

export function classify(answers: Answers): ProfileResult {
  if (!isComplete(answers)) throw new Error("Perfil incompleto");
  const a = answers;
  const experience = EXPERIENCE[a.experience];
  const tolerance = min(REACTION[a.reaction], OBJECTIVE_CAP[a.objective]);
  let capacity = min(HORIZON[a.horizon], LOSS[a.lossCapacity], LIQUIDITY_CAP[a.liquidity]);
  // Precisa de todo o valor em menos de 6 meses: sem espaço para oscilação.
  if (a.horizon === "lt6m" && a.liquidity === "all") capacity = 0;

  let level = min(tolerance, capacity);
  const reasons: string[] = [];
  const s = (q: QuestionId) => getOption(q, a[q])?.summary ?? "";

  reasons.push(`Disposição para oscilações: ${LEVEL_LABEL[tolerance].toLowerCase()} — você ${s("reaction")} e tem como objetivo ${s("objective")}.`);
  reasons.push(
    `Capacidade de absorver perdas: ${LEVEL_LABEL[capacity].toLowerCase()} — prazo de ${s("horizon")}, ${s("liquidity")} e ${s("lossCapacity")}.`,
  );
  if (tolerance !== capacity) {
    reasons.push(
      `Prevalece a dimensão mais cautelosa (${tolerance < capacity ? "disposição" : "capacidade"}), para que a carteira não exija mais do que você aceita ou suporta.`,
    );
  }
  if (experience === 0 && level > 2) {
    level = 2;
    reasons.push("Como você nunca investiu, o perfil foi limitado a Moderado.");
  }
  if (experience === 0) reasons.push("Sem experiência prévia, ativos mais especulativos ficam de fora da carteira.");

  return { level, label: LEVEL_LABEL[level], experience, tolerance, capacity, reasons };
}

/* ---------- Respostas conflitantes ---------- */

export interface ConflictOption {
  label: string;
  /** Alteração aplicada às respostas. Vazio = manter respostas (reconhecer). */
  patch: Answers;
}

export interface Conflict {
  id: string;
  message: string;
  options: ConflictOption[];
}

const KEEP = "Manter minhas respostas";

export function findConflicts(answers: Answers, acknowledged: string[] = []): Conflict[] {
  const a = answers;
  const out: Conflict[] = [];
  if (a.objective === "maximize" && a.lossCapacity === "none") {
    out.push({
      id: "maximize-vs-noloss",
      message:
        "Você quer buscar o maior retorno possível, mas também disse que não pode perder nada. Retornos altos vêm junto com risco de perda. O que pesa mais para você?",
      options: [
        { label: "Prefiro proteger o dinheiro", patch: { objective: "preserve" } },
        { label: "Na verdade, aguento perder até 10%", patch: { lossCapacity: "low" } },
        { label: KEEP, patch: {} },
      ],
    });
  }
  if (a.reaction === "buyMore" && a.lossCapacity === "none") {
    out.push({
      id: "buymore-vs-noloss",
      message:
        "Você compraria mais numa queda, mas disse que qualquer perda afetaria suas contas. Comprar mais aumenta a exposição. Qual opção descreve melhor sua situação?",
      options: [
        { label: "Pensando melhor, eu manteria sem comprar mais", patch: { reaction: "hold" } },
        { label: "Consigo absorver perdas de até 10%", patch: { lossCapacity: "low" } },
        { label: KEEP, patch: {} },
      ],
    });
  }
  if (a.liquidity === "all" && (a.horizon === "2y5y" || a.horizon === "gt5y")) {
    out.push({
      id: "liquidity-vs-horizon",
      message:
        "Você indicou que só precisaria do dinheiro daqui a alguns anos, mas também que todo o valor pode ser necessário a qualquer momento. Qual situação é a mais provável?",
      options: [
        { label: "Posso precisar dele a qualquer momento", patch: { horizon: "lt6m" } },
        { label: "Só uma parte pode ser necessária antes", patch: { liquidity: "part" } },
        { label: "Não vou precisar antes do prazo", patch: { liquidity: "none" } },
      ],
    });
  }
  return out.filter((c) => !acknowledged.includes(c.id));
}
