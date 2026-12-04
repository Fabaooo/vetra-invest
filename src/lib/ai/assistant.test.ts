import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createPortfolio } from "../portfolio/portfolio";
import type { Answers } from "../profile/questions";
import { parseInterpretation, validateExplanation } from "./assistant";
import { handleAssistantPost, handleAssistantStatus } from "./handler";

const answers: Answers = {
  experience: "markets",
  objective: "grow",
  horizon: "2y5y",
  liquidity: "none",
  lossCapacity: "medium",
  reaction: "hold",
};
const quotes = ["bitcoin", "ethereum", "solana", "usd-coin"].map((id) => ({
  id,
  price: 100,
  change24h: 0,
  volume24h: 0,
  marketCap: 0,
  lastUpdated: null,
}));
const { portfolio } = createPortfolio({ answers, initialBrl: 10_000, mode: "live", quotes, quoteSource: "t", quotesAt: "t" });

describe("IA: limites", () => {
  it("só aceita ids de opção válidos", () => {
    assert.equal(parseInterpretation("horizon", '{"optionId":"gt5y","reply":"ok"}').optionId, "gt5y");
    assert.equal(parseInterpretation("horizon", '{"optionId":"10anos","reply":"?"}').optionId, null);
    assert.equal(parseInterpretation("horizon", "texto sem json").optionId, null);
  });
  it("rejeita explicação com percentuais diferentes dos calculados ou com cotações", () => {
    assert.ok(validateExplanation(portfolio, "Bitcoin ficou com 40% por ser o mais consolidado."));
    assert.ok(!validateExplanation(portfolio, "Bitcoin ficou com 55% da carteira."));
    assert.ok(!validateExplanation(portfolio, "O Bitcoin custa R$ 500.000."));
  });
  it("sem chave, o assistente informa que está desativado", async () => {
    const cfg = { model: "x" };
    assert.deepEqual(handleAssistantStatus(cfg).body, { enabled: false });
    assert.equal((await handleAssistantPost({ action: "interpret" }, cfg)).status, 503);
  });
  it("explicação da IA usa a distribuição recalculada pelas regras", async () => {
    let prompt = "";
    const fetchImpl = (async (_url: string, init: RequestInit) => {
      prompt = JSON.parse(String(init.body)).messages[0].content;
      return new Response(JSON.stringify({ content: [{ type: "text", text: "Bitcoin tem 40% por ser consolidado." }] }));
    }) as unknown as typeof fetch;
    const tampered = { ...portfolio, positions: portfolio.positions.map((p) => ({ ...p, weightBp: 9999 })) };
    const r = await handleAssistantPost({ action: "explain", portfolio: tampered }, { apiKey: "k", model: "m", fetchImpl });
    assert.equal(r.status, 200);
    assert.match(prompt, /Bitcoin \(BTC\): 40%/);
    assert.doesNotMatch(prompt, /99,99%|100%/);
  });
});
