/**
 * Catálogo de ativos da Vetra Invest.
 *
 * Para incluir um novo ativo basta acrescentar uma entrada aqui: a interface,
 * a busca, os filtros e o provedor de mercado leem tudo deste catálogo.
 * O `id` é o identificador estável usado em URLs, no armazenamento local e
 * nas regras de alocação — não o altere depois de publicado.
 */

export type AssetCategory = "crypto" | "stablecoin";

export interface Asset {
  /** Identificador estável interno (slug). */
  id: string;
  symbol: string;
  name: string;
  category: AssetCategory;
  /** Identificador do ativo na CoinGecko. */
  coingeckoId: string;
  /** Cor da entidade nos gráficos (a cor segue o ativo, nunca a posição). */
  color: string;
  /** Preço aproximado em USD, usado apenas pelo modo demonstrativo. */
  demoPriceUsd: number;
  /** Volatilidade diária aproximada do modo demonstrativo. */
  demoDailyVol: number;
  description: string;
}

export const ASSETS: readonly Asset[] = [
  {
    id: "bitcoin",
    symbol: "BTC",
    name: "Bitcoin",
    category: "crypto",
    coingeckoId: "bitcoin",
    color: "#e76624",
    demoPriceUsd: 92000,
    demoDailyVol: 0.025,
    description: "Primeiro e maior criptoativo em valor de mercado, com oferta limitada a 21 milhões de unidades.",
  },
  {
    id: "ethereum",
    symbol: "ETH",
    name: "Ethereum",
    category: "crypto",
    coingeckoId: "ethereum",
    color: "#338ced",
    demoPriceUsd: 3100,
    demoDailyVol: 0.032,
    description: "Rede de contratos inteligentes; o ETH paga as taxas de uso da rede.",
  },
  {
    id: "solana",
    symbol: "SOL",
    name: "Solana",
    category: "crypto",
    coingeckoId: "solana",
    color: "#9887ef",
    demoPriceUsd: 140,
    demoDailyVol: 0.045,
    description: "Rede de alta velocidade e baixo custo por transação, com oscilações de preço mais intensas.",
  },
  {
    id: "dogecoin",
    symbol: "DOGE",
    name: "Dogecoin",
    category: "crypto",
    coingeckoId: "dogecoin",
    color: "#d28e05",
    demoPriceUsd: 0.16,
    demoDailyVol: 0.055,
    description: "Criptoativo surgido como meme; o preço costuma reagir fortemente a notícias e redes sociais.",
  },
  {
    id: "tether",
    symbol: "USDT",
    name: "Tether",
    category: "stablecoin",
    coingeckoId: "tether",
    color: "#00a888",
    demoPriceUsd: 1,
    demoDailyVol: 0.0004,
    description: "Stablecoin que busca manter paridade de 1 para 1 com o dólar americano.",
  },
  {
    id: "usd-coin",
    symbol: "USDC",
    name: "USD Coin",
    category: "stablecoin",
    coingeckoId: "usd-coin",
    color: "#e24d8b",
    demoPriceUsd: 1,
    demoDailyVol: 0.0003,
    description: "Stablecoin lastreada em dólar, emitida pela Circle, com reservas auditadas.",
  },
];

/** Saldo fictício em reais — categoria própria, distinta de stablecoin. */
export const CASH_ID = "brl-cash";
export const CASH_LABEL = "Saldo em reais";
export const CASH_COLOR = "#8b9bb4";

const byId = new Map(ASSETS.map((a) => [a.id, a]));

export function getAsset(id: string): Asset | undefined {
  return byId.get(id);
}

/** Normaliza texto para busca: sem acentos, minúsculas e sem espaços extras. */
export function normalizeSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

export type CategoryFilter = "all" | AssetCategory;

/** Busca por nome ou símbolo e filtra por categoria. */
export function searchAssets(
  query: string,
  filter: CategoryFilter = "all",
  assets: readonly Asset[] = ASSETS,
): Asset[] {
  const q = normalizeSearch(query);
  return assets.filter((a) => {
    if (filter !== "all" && a.category !== filter) return false;
    if (!q) return true;
    return normalizeSearch(a.name).includes(q) || normalizeSearch(a.symbol).includes(q);
  });
}
