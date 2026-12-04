import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CASH_ID } from "../assets/catalog";
import { createDemoProvider } from "../market/demo";
import type { Quote } from "../market/types";
import type { Answers } from "../profile/questions";
import { createPortfolio, evolution, valuePortfolio } from "./portfolio";

const answers: Answers = {
  experience: "markets",
  objective: "grow",
  horizon: "2y5y",
  liquidity: "none",
  lossCapacity: "medium",
  reaction: "hold",
};

const quotes: Quote[] = [
  { id: "bitcoin", price: 500_000, change24h: 1, volume24h: 1, marketCap: 1, lastUpdated: null },
  { id: "ethereum", price: 17_000, change24h: 1, volume24h: 1, marketCap: 1, lastUpdated: null },
  { id: "solana", price: 750.33, change24h: 1, volume24h: 1, marketCap: 1, lastUpdated: null },
  { id: "usd-coin", price: 5.41, change24h: 0, volume24h: 1, marketCap: 1, lastUpdated: null },
];

function make(initialBrl = 10_000) {
  return createPortfolio({
    answers,
    initialBrl,
    mode: "live",
    quotes,
    quoteSource: "teste",
    quotesAt: "2026-12-01T12:00:00.000Z",
    now: new Date("2026-12-01T12:00:00.000Z"),
  }).portfolio;
}

describe("carteira simulada", () => {
  it("R$ 10.000: percentuais somam 100% e valores somam R$ 10.000", () => {
    const p = make();
    assert.equal(p.positions.reduce((s, x) => s + x.weightBp, 0), 10_000);
    assert.equal(p.positions.reduce((s, x) => s + x.amountCents, 0), 1_000_000);
  });

  it("registra preço de entrada e quantidade", () => {
    const p = make();
    const btc = p.positions.find((x) => x.assetId === "bitcoin")!;
    assert.equal(btc.entryPrice, 500_000);
    assert.ok(Math.abs(btc.quantity * btc.entryPrice - btc.amountCents / 100) < 1e-9);
  });

  it("valor atual com as mesmas cotações é igual ao inicial", () => {
    const p = make();
    const v = valuePortfolio(p, quotes);
    assert.equal(v.currentValue, 10_000);
    assert.equal(v.change, 0);
  });

  it("valor atual segue as quantidades registradas", () => {
    const p = make();
    const up = quotes.map((q) => (q.id === "bitcoin" ? { ...q, price: 550_000 } : q));
    const v = valuePortfolio(p, up);
    const btcAmount = p.positions.find((x) => x.assetId === "bitcoin")!.amountCents / 100;
    assert.equal(v.currentValue, Math.round((10_000 + btcAmount * 0.1) * 100) / 100);
  });

  it("cotação ausente → valor atual indisponível, nunca zero", () => {
    const p = make();
    const missing = quotes.map((q) => (q.id === "ethereum" ? { ...q, price: null } : q));
    const v = valuePortfolio(p, missing);
    assert.equal(v.currentValue, null);
    assert.equal(v.changePct, null);
    assert.deepEqual(v.missing, ["ethereum"]);
    const eth = v.positions.find((x) => x.position.assetId === "ethereum")!;
    assert.equal(eth.currentValue, null);
    assert.ok(eth.position.quantity > 0, "a quantidade registrada é preservada");
  });

  it("provedor fora do ar (sem cotações) → indisponível", () => {
    const v = valuePortfolio(make(), null);
    assert.equal(v.currentValue, null);
  });

  it("não gera carteira sem cotação de um ativo necessário", () => {
    assert.throws(() =>
      createPortfolio({
        answers,
        initialBrl: 10_000,
        mode: "live",
        quotes: quotes.filter((q) => q.id !== "solana"),
        quoteSource: "t",
        quotesAt: "t",
      }),
    );
  });

  it("carteira 100% em reais não depende de cotações", () => {
    const { portfolio } = createPortfolio({
      answers: { ...answers, horizon: "lt6m", liquidity: "all", lossCapacity: "none" },
      initialBrl: 10_000,
      mode: "live",
      quotes: [],
      quoteSource: "t",
      quotesAt: "t",
    });
    assert.deepEqual(
      portfolio.positions.map((x) => x.assetId),
      [CASH_ID],
    );
    assert.equal(valuePortfolio(portfolio, null).currentValue, 10_000);
  });

  it("valor fora do limite é recusado", () => {
    assert.throws(() => make(50));
  });

  it("evolução começa no valor inicial e usa o histórico", () => {
    const p = make();
    const created = new Date(p.createdAt).getTime();
    const hist = (price: number) => [
      [created - 1000, price],
      [created + 3_600_000, price * 1.1],
    ] as [number, number][];
    const e = evolution(p, {
      bitcoin: hist(500_000),
      ethereum: hist(17_000),
      solana: hist(750.33),
      "usd-coin": hist(5.41),
    })!;
    assert.equal(e[0][1], 10_000);
    const cash = p.positions.find((x) => x.assetId === CASH_ID)!.amountCents / 100;
    assert.ok(Math.abs(e[e.length - 1][1] - (cash + (10_000 - cash) * 1.1)) < 1e-6);
  });

  it("modo demonstrativo gera carteira válida e separada", async () => {
    const demo = createDemoProvider(() => Date.UTC(2026, 11, 1));
    const q = await demo.getQuotes(["bitcoin", "ethereum", "solana", "usd-coin"], "BRL");
    const { portfolio } = createPortfolio({ answers, initialBrl: 10_000, mode: "demo", quotes: q, quoteSource: "demo", quotesAt: "t" });
    assert.equal(portfolio.mode, "demo");
    assert.equal(valuePortfolio(portfolio, q).currentValue, 10_000);
  });
});
