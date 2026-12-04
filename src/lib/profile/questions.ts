/**
 * Perguntas do perfil do investidor. Cada opção tem um id estável usado pelas
 * regras de classificação (classify.ts) — a IA só pode escolher entre estes ids.
 */

export type QuestionId = "experience" | "objective" | "horizon" | "liquidity" | "lossCapacity" | "reaction";

export interface Option {
  id: string;
  label: string;
  /** Texto curto usado no resumo do perfil. */
  summary: string;
}

export interface Question {
  id: QuestionId;
  /** Dimensão avaliada, mostrada no resumo. */
  topic: string;
  text: string;
  help?: string;
  options: Option[];
}

export const QUESTIONS: Question[] = [
  {
    id: "experience",
    topic: "Experiência",
    text: "Para começar: qual é a sua familiaridade com investimentos e criptoativos?",
    help: "Não existe resposta certa — isso só ajuda a calibrar as explicações e a carteira.",
    options: [
      { id: "none", label: "Nunca investi", summary: "nunca investiu" },
      { id: "basic", label: "Já investi em poupança ou renda fixa", summary: "conhece renda fixa" },
      { id: "markets", label: "Já investi em ações, fundos ou outros ativos de risco", summary: "já investiu em ativos de risco" },
      { id: "crypto", label: "Já invisto ou investi em criptoativos", summary: "já investe em criptoativos" },
    ],
  },
  {
    id: "objective",
    topic: "Objetivo",
    text: "Qual é o principal objetivo desta simulação?",
    options: [
      { id: "learn", label: "Aprender como o mercado funciona", summary: "aprender" },
      { id: "preserve", label: "Proteger o valor do dinheiro", summary: "preservar o valor" },
      { id: "grow", label: "Fazer o dinheiro crescer com risco moderado", summary: "crescer com risco moderado" },
      { id: "maximize", label: "Buscar o maior retorno possível, mesmo com muito risco", summary: "buscar o maior retorno" },
    ],
  },
  {
    id: "horizon",
    topic: "Prazo",
    text: "Se este dinheiro fosse real, em quanto tempo você poderia precisar dele?",
    options: [
      { id: "lt6m", label: "Em menos de 6 meses", summary: "menos de 6 meses" },
      { id: "6m2y", label: "Entre 6 meses e 2 anos", summary: "de 6 meses a 2 anos" },
      { id: "2y5y", label: "Entre 2 e 5 anos", summary: "de 2 a 5 anos" },
      { id: "gt5y", label: "Daqui a mais de 5 anos", summary: "mais de 5 anos" },
    ],
  },
  {
    id: "liquidity",
    topic: "Disponibilidade",
    text: "Você precisaria ter esse valor disponível para usar a qualquer momento?",
    help: "Pense em contas do mês, reserva de emergência ou uma compra planejada.",
    options: [
      { id: "all", label: "Sim, todo o valor pode ser necessário a qualquer momento", summary: "precisa de todo o valor disponível" },
      { id: "part", label: "Só uma parte precisaria estar disponível", summary: "precisa de parte disponível" },
      { id: "none", label: "Não, não vou precisar desse valor no prazo que indiquei", summary: "não precisa do valor disponível" },
    ],
  },
  {
    id: "lossCapacity",
    topic: "Capacidade de absorver perdas",
    text: "Se você perdesse parte desse dinheiro, como isso afetaria sua vida financeira?",
    help: "Aqui a pergunta é sobre o seu orçamento, não sobre o que você sentiria.",
    options: [
      { id: "none", label: "Não posso perder nada: afetaria contas ou compromissos", summary: "não pode absorver perdas" },
      { id: "low", label: "Aguento perder até 10% sem mudar meus planos", summary: "absorve perdas de até 10%" },
      { id: "medium", label: "Aguento perder até 30% sem mudar meus planos", summary: "absorve perdas de até 30%" },
      { id: "high", label: "Mesmo perder a maior parte não mudaria minha vida", summary: "absorve perdas grandes" },
    ],
  },
  {
    id: "reaction",
    topic: "Disposição para oscilações",
    text: "Imagine que sua carteira fictícia de R$ 1.000 caiu para R$ 800 em um mês. O que você faria?",
    options: [
      { id: "sellAll", label: "Venderia tudo para não perder mais", summary: "venderia tudo após a queda" },
      { id: "sellPart", label: "Ficaria preocupado e venderia uma parte", summary: "venderia parte após a queda" },
      { id: "hold", label: "Manteria e esperaria a recuperação", summary: "manteria após a queda" },
      { id: "buyMore", label: "Aproveitaria para comprar mais", summary: "compraria mais na queda" },
    ],
  },
];

export type Answers = Partial<Record<QuestionId, string>>;

export function getQuestion(id: QuestionId): Question {
  const q = QUESTIONS.find((x) => x.id === id);
  if (!q) throw new Error(`Pergunta desconhecida: ${id}`);
  return q;
}

export function getOption(qid: QuestionId, optionId: string | undefined): Option | undefined {
  return getQuestion(qid).options.find((o) => o.id === optionId);
}

export function isValidAnswer(qid: QuestionId, optionId: unknown): optionId is string {
  return typeof optionId === "string" && !!getOption(qid, optionId);
}

export function isComplete(a: Answers): a is Record<QuestionId, string> {
  return QUESTIONS.every((q) => isValidAnswer(q.id, a[q.id]));
}

export function nextUnanswered(a: Answers): Question | undefined {
  return QUESTIONS.find((q) => !isValidAnswer(q.id, a[q.id]));
}
