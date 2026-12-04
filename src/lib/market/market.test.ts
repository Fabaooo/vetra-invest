import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { searchAssets } from "../assets/catalog";
import { formatPrice, formatSignedPercent, parseBrlInput } from "../format";
import { TtlCache } from "./cache";
import { createCoinGeckoProvider } from "./coingecko";
import { compareSeries } from "./comparison";
import { createDemoProvider } from "./demo";
import { handleHistory, handleQuotes, type ServiceDeps } from "./service";
import { MarketError, type MarketProvider } from "./types";

describe("catálogo", () => {
  it("'Bitcoin' e 'BTC' encontram o mesmo ativo", () => {
    assert.deepEqual(searchAssets("Bitcoin").map((a) => a.id), ["bitcoin"]);
    assert.deepEqual(searchAssets("btc").map((a) => a.id), ["bitcoin"]);
  });
  it("filtro de stablecoins traz USDT e USDC", () => {
    assert.deepEqual(searchAssets("", "stablecoin").map((a) => a.symbol), ["USDT", "USDC"]);
    assert.ok(searchAssets("", "crypto").every((a) => a.category === "crypto"));
  });
});

describe("formatação", () => {
  it("usa convenção brasileira e identifica a moeda", () => {
    assert.match(formatPrice(512345.67, "BRL"), /^R\$\s?512\.345,67$/);
    assert.match(formatPrice(1234.5, "USD"), /^US\$\s?1\.234,50$/);
  });
  it("preserva casas decimais em ativos de baixo preço", () => {
    assert.match(formatPrice(0.16234, "USD"), /0,1623/);
    assert.match(formatPrice(0.00001234, "USD"), /0,00001234/);
  });
  it("percentual com sinal", () => {
    assert.equal(formatSignedPercent(2.345), "+2,35%");
    assert.equal(formatSignedPercent(-1.2), "−1,20%");
    assert.equal(formatSignedPercent(0.001), "0,00%");
  });
  it("lê valores digitados em reais", () => {
    assert.equal(parseBrlInput("10.000"), 10000);
    assert.equal(parseBrlInput("R$ 10.000,50"), 10000.5);
    assert.equal(parseBrlInput("2500"), 2500);
    assert.equal(parseBrlInput("abc"), null);
  });
});

describe("comparação", () => {
  it("todas as curvas começam em 0% no mesmo instante", () => {
    const r = compareSeries({
      a: [[1000, 10], [2000, 11], [3000, 12]],
      b: [[1500, 100], [2500, 90], [3000, 80]],
    })!;
    assert.equal(r.start, 1500);
    assert.deepEqual(r.rows[0].values, { a: 0, b: 0 });
    assert.ok(Math.abs(r.totals.a - 20) < 1e-9);
    assert.ok(Math.abs(r.totals.b + 20) < 1e-9);
  });
  it("sem histórico suficiente → null", () => {
    assert.equal(compareSeries({ a: [[1, 1]], b: [[1, 1], [2, 2]] }), null);
  });
});

function failingProvider(err: MarketError): MarketProvider {
  return {
    name: "Falho",
    mode: "live",
    getQuotes: async () => {
      throw err;
    },
    getHistory: async () => {
      throw err;
    },
  };
}

function deps(live: MarketProvider, cache = new TtlCache()): ServiceDeps {
  return { live, demo: createDemoProvider(), forceDemo: false, cache };
}

describe("serviço de mercado", () => {
  it("provedor indisponível → 503 com mensagem, sem cotações", async () => {
    const r = await handleQuotes(new URLSearchParams("currency=BRL"), deps(failingProvider(new MarketError("unavailable", "fora"))));
    assert.equal(r.status, 503);
    assert.equal((r.body as { error: { code: string } }).error.code, "unavailable");
  });
  it("limite de requisições → 429", async () => {
    const r = await handleQuotes(new URLSearchParams(), deps(failingProvider(new MarketError("rate_limited", "limite"))));
    assert.equal(r.status, 429);
  });
  it("usa cache stale quando o provedor falha depois de um sucesso", async () => {
    let fail = false;
    let now = 0;
    const p: MarketProvider = {
      name: "X",
      mode: "live",
      getQuotes: async (ids) => {
        if (fail) throw new MarketError("rate_limited", "limite");
        return ids.map((id) => ({ id, price: 1, change24h: 0, volume24h: 0, marketCap: 0, lastUpdated: null }));
      },
      getHistory: async () => [],
    };
    const d = deps(p, new TtlCache(() => now));
    assert.equal((await handleQuotes(new URLSearchParams(), d)).status, 200);
    fail = true;
    now = 120_000;
    const r = await handleQuotes(new URLSearchParams(), d);
    assert.equal(r.status, 200);
    assert.equal((r.body as { stale?: boolean }).stale, true);
  });
  it("modo demo responde e identifica a fonte", async () => {
    const r = await handleQuotes(new URLSearchParams("currency=USD&mode=demo"), deps(failingProvider(new MarketError("unavailable", ""))));
    assert.equal(r.status, 200);
    const body = r.body as { mode: string; source: string; quotes: { price: number }[] };
    assert.equal(body.mode, "demo");
    assert.match(body.source, /demonstrativ/i);
    assert.equal(body.quotes.length, 6);
  });
  it("histórico: valida período e ativo", async () => {
    const d = deps(failingProvider(new MarketError("unavailable", "")));
    assert.equal((await handleHistory(new URLSearchParams("id=bitcoin&period=2d"), d)).status, 400);
    assert.equal((await handleHistory(new URLSearchParams("id=xyz&period=7d"), d)).status, 404);
    assert.equal((await handleHistory(new URLSearchParams("id=bitcoin&period=7d&mode=demo"), d)).status, 200);
  });
  it("CoinGecko: preço ausente vira null (indisponível) e 429 vira rate_limited", async () => {
    const ok = createCoinGeckoProvider({
      fetchImpl: (async () =>
        new Response(JSON.stringify([{ id: "bitcoin", current_price: 500000 }, { id: "ethereum", current_price: null }]))) as typeof fetch,
    });
    const q = await ok.getQuotes(["bitcoin", "ethereum", "solana"], "BRL");
    assert.deepEqual(q.map((x) => x.price), [500000, null, null]);
    const limited = createCoinGeckoProvider({ fetchImpl: (async () => new Response("", { status: 429 })) as typeof fetch });
    await assert.rejects(limited.getQuotes(["bitcoin"], "BRL"), (e: MarketError) => e.code === "rate_limited");
  });
});
