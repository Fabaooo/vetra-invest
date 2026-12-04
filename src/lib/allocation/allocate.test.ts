import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CASH_ID } from "../assets/catalog";
import { classify, findConflicts, type Level } from "../profile/classify";
import { QUESTIONS, type Answers } from "../profile/questions";
import { allocate, largestRemainder, splitAmount, TEMPLATES, TOTAL_BP } from "./allocate";

const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

/** Todas as combinações possíveis de respostas (4*4*4*3*4*4 = 3072). */
function* allAnswers(): Generator<Answers> {
  const walk = function* (i: number, acc: Answers): Generator<Answers> {
    if (i === QUESTIONS.length) return yield { ...acc };
    for (const o of QUESTIONS[i].options) yield* walk(i + 1, { ...acc, [QUESTIONS[i].id]: o.id });
  };
  yield* walk(0, {});
}

const base: Answers = {
  experience: "crypto",
  objective: "maximize",
  horizon: "gt5y",
  liquidity: "none",
  lossCapacity: "high",
  reaction: "buyMore",
};

describe("modelos base", () => {
  it("cada modelo soma 100%", () => {
    for (const l of [0, 1, 2, 3] as Level[]) assert.equal(sum(TEMPLATES[l]), TOTAL_BP);
  });
});

describe("classificação", () => {
  it("perfil mais arrojado quando todas as dimensões permitem", () => {
    assert.equal(classify(base).level, 3);
  });

  it("precisa de todo o valor no curto prazo e não pode perder → 100% em reais", () => {
    const a: Answers = { ...base, horizon: "lt6m", liquidity: "all", lossCapacity: "none", objective: "preserve", reaction: "sellAll" };
    const p = classify(a);
    assert.equal(p.level, 0);
    assert.deepEqual(allocate(p.level, a).weights, { [CASH_ID]: TOTAL_BP });
  });

  it("experiência não aumenta a capacidade: experiente com prazo curto fica cauteloso", () => {
    const p = classify({ ...base, horizon: "lt6m", liquidity: "all" });
    assert.equal(p.experience, 3);
    assert.equal(p.capacity, 0);
    assert.equal(p.level, 0);
  });

  it("disposição e capacidade são avaliadas separadamente; prevalece a menor", () => {
    const p = classify({ ...base, reaction: "sellAll" });
    assert.equal(p.tolerance, 0);
    assert.equal(p.capacity, 3);
    assert.equal(p.level, 0);
  });

  it("quem nunca investiu fica limitado a Moderado e sem DOGE", () => {
    const a = { ...base, experience: "none" };
    const p = classify(a);
    assert.equal(p.level, 2);
    const w = allocate(p.level, a).weights;
    assert.equal(w.dogecoin, undefined);
    assert.ok((w.solana ?? 0) <= 500);
  });
});

describe("conflitos", () => {
  it("detecta objetivo agressivo sem capacidade de perda", () => {
    const c = findConflicts({ ...base, lossCapacity: "none" });
    assert.ok(c.some((x) => x.id === "maximize-vs-noloss"));
  });
  it("detecta prazo longo com necessidade total de liquidez", () => {
    assert.ok(findConflicts({ ...base, liquidity: "all" }).some((x) => x.id === "liquidity-vs-horizon"));
  });
  it("cada opção de esclarecimento resolve ou reconhece o conflito", () => {
    for (const a of allAnswers()) {
      for (const c of findConflicts(a)) {
        for (const o of c.options) {
          const patched = { ...a, ...o.patch };
          const ack = Object.keys(o.patch).length ? [] : [c.id];
          assert.ok(!findConflicts(patched, ack).some((x) => x.id === c.id), `${c.id} / ${o.label}`);
        }
      }
    }
  });
  it("respostas coerentes não geram conflito", () => {
    assert.deepEqual(findConflicts(base), []);
  });
});

describe("alocação", () => {
  it("para qualquer combinação de respostas, os pesos somam 100% e são positivos", () => {
    let n = 0;
    for (const a of allAnswers()) {
      const { weights } = allocate(classify(a).level, a);
      assert.equal(sum(weights), TOTAL_BP);
      assert.ok(Object.values(weights).every((v) => Number.isInteger(v) && v > 0));
      n++;
    }
    assert.equal(n, 3072);
  });

  it("parte do valor disponível → saldo em reais de pelo menos 20%", () => {
    const a = { ...base, liquidity: "part" };
    const { weights, appliedRules } = allocate(classify(a).level, a);
    assert.ok(weights[CASH_ID] >= 2000);
    assert.ok(appliedRules.includes("liquidity"));
  });

  it("saldo em reais e stablecoin são categorias distintas", () => {
    const w = TEMPLATES[1];
    assert.ok(w[CASH_ID] > 0 && w["usd-coin"] > 0);
  });
});

describe("arredondamento", () => {
  it("R$ 10.000 é distribuído somando exatamente 1.000.000 centavos", () => {
    for (const l of [0, 1, 2, 3] as Level[]) {
      const cents = splitAmount(1_000_000, TEMPLATES[l]);
      assert.equal(sum(cents), 1_000_000);
    }
  });
  it("valores que não dividem exatamente fecham o total (maiores restos)", () => {
    const parts = largestRemainder(100, { a: 1, b: 1, c: 1 });
    assert.equal(sum(parts), 100);
    assert.deepEqual(parts, { a: 34, b: 33, c: 33 });
    const odd = splitAmount(1_234_567, TEMPLATES[3]);
    assert.equal(sum(odd), 1_234_567);
  });
  it("rejeita capital inválido", () => {
    assert.throws(() => splitAmount(0, TEMPLATES[1]));
    assert.throws(() => splitAmount(10.5, TEMPLATES[1]));
  });
});
