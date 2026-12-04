# Vetra Invest

**Sua visão do mercado. Sua carteira.**

Plataforma web para acompanhar o mercado de criptoativos e simular uma carteira com dinheiro fictício, montada de acordo com o perfil do usuário. Next.js (App Router), TypeScript e Tailwind CSS.

## Como rodar

Requer Node.js 20 ou superior.

```bash
npm install
cp .env.example .env.local   # opcional
npm run dev                  # http://localhost:3000
```

Outros comandos:

| Comando | O que faz |
| --- | --- |
| `npm test` | Testes das regras de perfil, alocação, arredondamento, carteira, mercado e IA |
| `npm run typecheck` | Verificação de tipos |
| `npm run build && npm start` | Build e servidor de produção |
| `npm run dev:demo` | Desenvolvimento usando só dados demonstrativos |

## Variáveis de ambiente

Todas são opcionais e ficam apenas no servidor. Nenhuma chave chega ao navegador.

| Variável | Padrão | Uso |
| --- | --- | --- |
| `MARKET_PROVIDER` | `coingecko` | Use `demo` para forçar dados demonstrativos |
| `COINGECKO_API_KEY` | — | Chave Demo/Pro da CoinGecko (aumenta o limite de requisições) |
| `COINGECKO_PLAN` | `demo` | `pro` para usar `pro-api.coingecko.com` |
| `ANTHROPIC_API_KEY` | — | Ativa o assistente com IA. Sem ela, o perfil usa o questionário guiado |
| `ANTHROPIC_MODEL` | `claude-sonnet-5-5` | Modelo usado pelo assistente |

## Modo demonstrativo

Use-o para explorar o site sem o provedor de cotações. Ele pode ser ativado de três formas:

- Quando o provedor falha, clique em **“Explorar com dados demonstrativos”** no aviso de erro.
- Use o link no rodapé, em qualquer página.
- Inicie com `MARKET_PROVIDER=demo` (ou `npm run dev:demo`).

No modo demonstrativo, os preços são gerados localmente de forma determinística e **não são cotações reais**. Selos “Dados demonstrativos” aparecem em todas as telas desse modo. A carteira demonstrativa fica salva separadamente da carteira com cotações reais. Para sair, use “sair” no cabeçalho.

## Organização

```
src/
  app/                 páginas (Mercado, /ativo/[id], /perfil, /carteira) e rotas /api
  components/          interface (gráficos SVG próprios em components/charts)
  lib/
    assets/catalog.ts  catálogo de ativos — novo ativo = nova entrada aqui
    market/            provedores (CoinGecko, demo), cache, serviço HTTP, comparação
    profile/           perguntas, classificação e detecção de conflitos
    allocation/        regras de alocação e arredondamento
    portfolio/         criação, avaliação, evolução e armazenamento local
    ai/                integração com IA (somente servidor)
```

Interface, dados de mercado, regras de perfil e alocação e IA evoluem de forma independente. As regras ficam documentadas no topo de `profile/classify.ts` e `allocation/allocate.ts`. A IA interpreta respostas livres, escolhendo apenas entre as opções válidas, e explica uma carteira já calculada. A explicação é rejeitada se trouxer percentuais diferentes dos calculados ou valores em moeda.

Perfil e carteira ficam no `localStorage` do navegador. Não há conta, banco de dados nem autenticação.

**Fase futura (bot para a B3):** fica fora desta versão. O ponto de extensão natural é a interface `MarketProvider` (`lib/market/types.ts`), ao lado de um novo módulo `lib/trading/` para estratégia, backtest e ordens simuladas.
