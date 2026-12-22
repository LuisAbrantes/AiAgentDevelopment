# Arquitetura do Monixing

Mapa do código como ele está em 18/12/2026 (commit `b091d15`). Foi montado lendo o código, não a documentação
anterior. Se você mudar uma rota, um módulo de `lib/` ou uma tabela, atualize a seção correspondente.

## Visão geral

```
Fontes externas ──► lib/ (busca, valida, calcula) ──► app/ (páginas e rotas de API) ──► navegador
        │                    │
        │                    └──► Supabase: guarda a última resposta boa de cada fonte (market_snapshots)
        └── quando uma fonte cai, lib/ devolve a última resposta guardada ou { ok: false }
```

- **Sem servidor próprio.** Tudo roda como funções da Vercel. As páginas são geradas no servidor e ficam em cache
  por um intervalo (`revalidate`); o navegador busca atualizações ao vivo em `/api/mercado/ao-vivo`.
- **Regra central:** nenhuma função inventa número. Toda leitura externa devolve `Result<T>`
  (`{ ok: true, data, source, fetchedAt }` ou `{ ok: false, error, source }`, definido em `lib/market.ts`).
- **Login é opcional.** Todas as páginas são públicas. Quem entra ganha perfil salvo, carteira e áreas de
  trabalho no Supabase; sem login, os dados ficam no `localStorage` do navegador.

## Páginas

Nenhuma página é bloqueada no servidor: a sessão é conferida no navegador. O `middleware.ts` só renova o cookie
de sessão do Supabase em `/conta`, `/gestao`, `/entrar`, `/auth` e `/api/conta`.

| Rota | O que mostra | Módulos de `lib/` | Cache |
|---|---|---|---|
| `/` | Página inicial: a moeda 3D que separa imposto, inflação e ganho real, comparação de produtos, mercado do dia, manchetes | `live-snapshot`, `real-yield`, `coin/*`, `finance`, `news` | 30 s |
| `/mercado` | Painel ao vivo, pulso, medo e ganância, mapa do mercado, superfície de juros, laboratório e aulas (saíram da página inicial) | seções que buscam dados por conta própria | 30 s |
| `/carteira` | Questionário de perfil, importação da carteira, juros compostos, à vista × parcelado | `market`, `tesouro`, `finance` | 120 s |
| `/investimentos` | Exploradores de renda fixa e renda variável, mapa do mercado | `fixed-income-catalog`, `market` | 120 s |
| `/oportunidades` | "Radar": renda fixa contra o CDI, ações, FIIs e criptos | `market`, `tesouro`, `fundamentals`, `fundamentals-score`, `finance` | 60 s |
| `/indicadores` | Painel macro, glossário, cursos, medo e ganância | `live-snapshot`, `macro` | 30 s |
| `/ferramentas` | Calculadoras e fluxo de mercado | `market`, `tesouro`, `finance`, `tools` | 120 s |
| `/gestao` | Diagnóstico financeiro pessoal, familiar e de empresa | `market`, `pocket` | 900 s |
| `/noticias` | Notícias com filtros | `news` | 120 s |
| `/newsletter` | Edição do dia escrita pelo agente, mais manchetes | `newsletter`, `news` | dinâmica (veja as dívidas) |
| `/newsletter/cancelar` | Cancelamento da inscrição | `unsubscribe` | dinâmica |
| `/agente` | Chat em tela cheia | nenhum (cliente) | estática |
| `/conta`, `/conta/senha`, `/entrar` | Central da conta, nova senha, login | cliente do Supabase no navegador | estática |
| `/metodologia` | Metodologia e tabela de fontes | `market` | 3600 s |
| `/termos`, `/privacidade`, `/reembolso` | Páginas legais | `content/site.ts` (`LEGAL`) | estática |

## Rotas de API

Limite por IP via `lib/rate-limit.ts` em quase todas; as exceções estão marcadas.

| Rota | Faz | Autenticação | Observação |
|---|---|---|---|
| `POST /api/chat` | Resposta do FinAgent em fluxo (SSE) | nenhuma | 20 pedidos a cada 10 min por IP; até 300 s |
| `GET /api/newsletter` | Agendamento diário: gera a edição do dia | `Authorization: Bearer CRON_SECRET` | sem limite por IP |
| `POST /api/newsletter/subscribe` | Grava o inscrito e devolve o token de cancelamento | nenhuma | |
| `POST /api/newsletter/unsubscribe` | Cancela por token HMAC, link `?t=` ou sessão da conta | token ou sessão | |
| `POST /api/conta/excluir` | Apaga a própria conta e as fotos | sessão | usa a chave `service_role` |
| `GET /api/carteira/ativos` | Fundamentos e cotações de uma lista de tickers | nenhuma | |
| `GET /api/carteira/desempenho` | Retorno, volatilidade e proventos da carteira | nenhuma | |
| `GET /api/carteira/ficha` | Ficha completa de um ativo | nenhuma | |
| `GET /api/carteira/planilha` | Baixa uma planilha pública do Google Sheets informada pelo usuário | nenhuma | busca um endereço fornecido pelo usuário |
| `GET /api/mercado/ao-vivo` | Instantâneo ao vivo, consultado pelo `useLive` | nenhuma | sem limite por IP; cache de 15 s |
| `GET /api/mercado/cotacoes` | Cotações ao vivo (até 40 tickers) | nenhuma | cache de 15 s |
| `GET /api/mercado/sentimento` | Medo e ganância em JSON | nenhuma | sem limite; nada no site chama |
| `GET /api/renda-fixa` | Diagnóstico da ANBIMA | nenhuma | sem limite; nada no site chama |
| `GET /api/renda-fixa/debentures` | Debêntures com taxa estimada | nenhuma | sem limite |
| `GET /api/indices/cdi-mensal` | CDI mensal direto do Banco Central | nenhuma | sem limite; busca feita dentro da rota, fora de `lib/` |
| `GET /api/health` | Confere tabelas e provedores de login do Supabase | nenhuma | diagnóstico; a interface não usa |
| `GET /auth/callback` | Troca o código do login (OAuth ou e-mail) por sessão | n/a | grava `profiles.terms_version` |

## A camada `lib/`

| Domínio | Arquivos | Responsabilidade | Fala com |
|---|---|---|---|
| Dados de mercado | `market.ts` (842 linhas), `live-snapshot.ts`, `live-types.ts`, `tesouro.ts`, `macro.ts`, `sentiment.ts`, `news.ts`, `news-types.ts`, `market-hours.ts` | Cotações, índices, câmbio, criptos, Tesouro, painel macro, notícias, horário do pregão | Banco Central (SGS, PTAX, Focus), Yahoo Finance, brapi.dev, CoinGecko, Tesouro Transparente, CNN, alternative.me, RSS |
| Fundamentos | `fundamentals.ts`, `fundamentals-score.ts`, `asset-dossier.ts` | Indicadores por empresa, nota de ações e FIIs, ficha do ativo | Fundamentus, B3 |
| Renda fixa | `fixed-income-catalog.ts`, `anbima.ts`, `coupon-bonds.ts`, `ir-isentos.ts` | Catálogo de produtos, debêntures, fluxo de títulos com cupom, regra dos isentos | ANBIMA |
| Matemática financeira | `finance.ts`, `tools.ts`, `installments.ts`, `calendar.ts` | IR, IOF, juros compostos, comparação de renda fixa, amortização, Monte Carlo, dias úteis | nada (funções puras) |
| Carteira e perfil | `wallet.ts` (830 linhas), `pdf-tables.ts`, `portfolio.ts`, `investorProfile.ts`, `pocket.ts` | Importação de extratos, perfil do investidor, diagnóstico da `/gestao` | Supabase (`investorProfile.ts`) |
| Agente | `agent/run.ts`, `agent/groq.ts`, `agent/tools.ts`, `agent/system-prompt.ts` | FinAgent | Groq, Anthropic |
| Newsletter | `newsletter.ts`, `subscribers.ts`, `unsubscribe.ts` | Edição diária, lista de inscritos, tokens de cancelamento | Groq ou Anthropic, Supabase |
| Infraestrutura | `supabase/*`, `snapshots.ts`, `rate-limit.ts`, `site-url.ts`, `format.ts`, `money.ts` | Clientes do Supabase, cópia de segurança das fontes, limite por IP, formatação | Supabase |

A lista de séries, endpoints e periodicidade de cada fonte está em `docs/FONTES_DE_DADOS.md`.

## Como o FinAgent responde

1. `components/Chat.tsx` envia as últimas 20 mensagens para `POST /api/chat`. O mesmo componente serve a página
   `/agente` e o botão flutuante (`ChatWidget`) presente em todas as páginas.
2. `app/api/chat/route.ts` responde 503 se não houver `GROQ_API_KEY` nem `ANTHROPIC_API_KEY`, aplica o limite por
   IP, valida o corpo com zod e abre um fluxo de eventos `text`, `tool`, `done` e `error`.
3. `runAgent` (`lib/agent/run.ts`) escolhe o provedor: **Groq sempre que `GROQ_API_KEY` existir**; a Anthropic
   (modelo `claude-opus-5-5`) só entra quando não há chave do Groq.
   - Groq: chamada HTTP direta, lista de modelos preferidos com troca automática em erro 429 ou 5xx, histórico
     cortado para 10 mensagens, e uso obrigatório de ferramenta quando a pergunta envolve número ou mercado.
   - Anthropic: fluxo do SDK com cache de prompt e a busca na web do próprio provedor (até 3 usos). A busca na
     web não existe no caminho do Groq.
4. O modelo pode chamar as ferramentas de `lib/agent/tools.ts` (`indicadores_macro`, `calcular_juros_compostos`,
   `comparar_renda_fixa`, `consultar_cotacao`, `consultar_cripto`, `ultimas_noticias`, `produtos_renda_fixa`). As
   entradas são validadas com zod e as contas são feitas por `lib/finance.ts`. O ciclo roda no máximo 8 vezes.

## Onde os dados ficam

| Local | Criado em | Quem grava | Quem lê |
|---|---|---|---|
| `profiles` | migrações 001 e 003 | gatilho `handle_new_user`, `/auth/callback`, `AccountCenter` | `AccountCenter`, `Gestao` |
| `investor_profiles` | 002 | `lib/investorProfile.ts` | `PortfolioBuilder`, `WalletStudio`, `AccountCenter` |
| `workspaces` | 003 | `components/gestao/Gestao.tsx` | `Gestao`, `AccountCenter` |
| `newsletter_subscribers` | 001 | `lib/subscribers.ts`, com a chave `service_role` | ninguém ainda |
| `market_snapshots` | 005 | `lib/snapshots.ts` | os módulos de dados, quando a fonte cai |
| bucket `avatars` | 004 | `AccountCenter`, `/api/conta/excluir` | público |
| `localStorage` | navegador | carteira e dados da `/gestao` de quem não entrou, preferências | o próprio navegador |

- **Migrações:** `scripts/migrate.mjs` roda antes de todo build e executa todos os arquivos `.sql` em ordem. Não há
  tabela de controle; a segurança vem de os arquivos serem idempotentes. Uma migração que falha só gera aviso no
  log e o deploy continua.
- **Newsletter:** os inscritos vão para o Supabase; sem a chave `service_role`, o código cai para
  `data/subscribers.json`, que não funciona na Vercel. **Nenhum código envia e-mail.** A edição só aparece em
  `/newsletter`. As funções `unsubscribeUrl` e `listUnsubscribeHeaders` já existem para quando o envio for criado.

## Como `components/` está organizado

- **Subpastas por área:** `account` (`/conta`), `auth` (`/entrar`), `wallet` (`/carteira`), `gestao` (`/gestao`),
  `tools` (`/ferramentas`), `landing` (página inicial), `home`, `lab`, `pulse` e `learn` (`/mercado`), `sentiment`,
  `fx` (fundos animados) e `brand` (marca, faixa de cotações, `useLive`).
- **Soltos na raiz, por função:** estrutura (`Header`, `Footer`, `CookieNotice`, `RouteTransitions`,
  `ChatWidget`), chat (`Chat`, `Markdown`), mercado (`MarketDashboard`, `MarketMap`, `MarketHeatmap`,
  `NewsBrowser`), investimentos (`FixedIncomeExplorer`, `VariableIncomeExplorer`, `AssetSheet`, `AssetDossier`),
  carteira (`PortfolioBuilder`, `CompoundSimulator`), indicadores (`IndicatorFolders`, `MacroPanel`), newsletter
  (`NewsletterForm`, `NewsletterLetter`, `UnsubscribePanel`) e legal (`LegalPage`).

## Identidade "moeda aberta"

- **Ideia:** uma moeda em três peças com área proporcional ao rendimento do dia. Cobre é imposto, níquel é inflação e
  latão é ganho real; esse significado vale para o site inteiro. O símbolo é um "m" com três pernas (bruto, líquido, real).
- **Moeda ao vivo:** `lib/real-yield.ts` faz a conta, `lib/coin/*` modela, grava o relevo e ilumina (three.js, carregado só
  no navegador) e `components/landing/Stage.tsx` anima com a rolagem. Sem WebGL aparece `public/marca/moeda.webp`, que tem
  "?" no lugar do valor para nunca mostrar número velho.
- **Objetos:** renderizados no Blender e salvos em `public/marca/` como folhas 4 × 4 de 16 quadros, tocadas pela rolagem em CSS.
  O último quadro é o objeto montado, usado quando as animações estão pausadas.
- **Estilos:** cores e fontes (Anybody e Archivo) em `:root` de `app/globals.css`; a página inicial tem folha própria, `app/landing.css`.

## Dívidas de estrutura, por ordem de valor

1. **Matemática financeira duplicada.** `compareFixedIncome` existe em `lib/finance.ts` (usada pelo agente e por
   `/oportunidades`) e em `lib/tools.ts` (usada pelas calculadoras e pelos testes), com assinaturas diferentes: o
   chat e a calculadora podem dar números diferentes para a mesma pergunta. Também estão repetidos a conversão de
   taxa mensal e anual, a inflação de equilíbrio, a fórmula da parcela Price e os feriados (`market-hours.ts` e
   `calendar.ts`). O endereço do SGS do Banco Central é montado em 6 lugares.
2. **Módulos grandes demais.** `lib/market.ts` cobre cinco provedores e `lib/wallet.ts` mistura leitura de
   arquivos, catálogo de corretoras e análise. `app/globals.css` é um arquivo único de 2.630 linhas. Quatro
   componentes passam de 540 linhas (`Gestao`, `AccountCenter`, `WalletStudio`, `PortfolioBuilder`).
3. **Acesso ao Supabase espalhado.** `Gestao` e `AccountCenter` consultam as tabelas direto do componente; só
   `investor_profiles` tem uma camada em `lib/`.
4. **Limite por IP em memória.** `lib/rate-limit.ts` usa um `Map` por instância. Na Vercel cada instância tem o
   seu, então o limite do chat (que custa dinheiro) não se sustenta sob carga.
5. **`/newsletter` pode gerar a edição durante uma visita.** A página é dinâmica; se o agendamento não rodou, o
   primeiro visitante dispara a geração pelo modelo.
6. **Toda cotação sai rotulada como BRL e B3.** `getQuotes` (`lib/market.ts`) aceita índices e símbolos de fora
   da B3, mas devolve sempre `currency: "BRL"`. A ordem das fontes é a mesma no chat e na interface: Yahoo
   primeiro, brapi só para o que faltar.
7. **Falha de migração é silenciosa** e a conferência final (como a de `/api/health`) não inclui
   `market_snapshots`.
8. **Código sem uso:** `components/MacroTiles.tsx`; em `lib/finance.ts`, `presentValue`, `ipcaPlusNominal`,
   `dailyRate` e `monthlyToAnnual`; em `lib/ir-isentos.ts`, `ir5Equivalente`; em `components/brand/`, `MonixingLogo`,
   `FinAgentLogo`, `AgentIntro`, `LogoShowcase`, `FinAgentShowcase`, `HeroPlot` e `PocketCard` (identidade anterior).
9. **Cobertura de testes só na matemática.** 21 dos 41 módulos de `lib/` não têm teste, entre eles o leitor de
   extrato da B3 (`wallet.ts`, `pdf-tables.ts`), as ferramentas do agente e a newsletter. Não há testes de rota.
10. **O mapa do site está escrito em três lugares:** `app/sitemap.ts`, os links do `Header` e o `SITE_CONTEXT` de
    `lib/agent/system-prompt.ts`. Página nova precisa entrar nos três.
