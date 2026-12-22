# Monixing — Fix your pocket!

Site da consultoria financeira **Monixing**, com o agente de IA **FinAgent AI** integrado.

## O que tem no site

| Página | Conteúdo |
|---|---|
| `/` | Apresentação: o que a inflação tira do dinheiro parado, um exemplo de conta do FinAgent, aporte mensal, aviso da Lei 15.588/2026, notícias e newsletter |
| `/mercado` | Painel ao vivo de juros, dólar, bolsa e cripto, medo e ganância, bolsas do mundo e mapa da B3 |
| `/laboratorio` | Corrida de investimentos, máquina do tempo da inflação, alavanca da Selic, superfície 3D, terminal e metas |
| `/carteira` | Questionário de perfil → alocação de referência por classe de ativo, importação da carteira (CSV, Excel ou extrato em PDF da B3), simulador de juros compostos (bruto, líquido e real) e comparação à vista × parcelado |
| `/investimentos` | Renda fixa com filtros por indexador (Selic, CDI, IPCA+, prefixado, poupança), produto (Tesouro, CDB, LCI, LCA, LC, debêntures, CRI, CRA) e prazo (até 1 ano, 1–3, 3–5, mais de 5), com rentabilidade bruta, líquida e real; renda variável com ~700 ações, FIIs, ETFs, BDRs, Fiagro, FI-Infra e 30 criptos |
| `/noticias` | Principais notícias do InfoMoney, Bloomberg Línea e Google News, com filtros por fonte, tema e busca |
| `/oportunidades` | Radar: renda fixa comparada com o CDI do dia, ações, FIIs e criptos com cotação ao vivo |
| `/indicadores` | Estudos: painel macroeconômico (IPCA-15, INPC, IGP-M, TR, PIB, desemprego, Boletim Focus), cursos e glossário (Selic, CDI, IPCA, P/L, P/VP, ROE, DY, EV/EBITDA, vacância, Sharpe...) |
| `/newsletter` | **Monixing Daily**, newsletter diária escrita pelo agente com dados oficiais e as maiores notícias do dia, mais as manchetes ao vivo |
| `/agente` | Chat em tela cheia com o FinAgent AI (também disponível no botão flutuante em todas as páginas) |
| `/ferramentas` | Calculadoras: comparação de renda fixa, amortização, valuation, Monte Carlo e títulos com cupom |
| `/gestao` | Diagnóstico financeiro pessoal, familiar e de empresa |
| `/metodologia` | Metodologia de cálculo e tabela de fontes |
| `/entrar`, `/conta` | Login (e-mail, Google ou Apple, conforme os provedores ativados no Supabase) e central da conta |
| `/privacidade`, `/termos`, `/reembolso` | Páginas legais |

## FinAgent AI

Roda no servidor (`app/api/chat`). Com `GROQ_API_KEY` definida, usa o Groq; sem ela, usa a API do Claude (modelo
`claude-opus-5-5`). O prompt fica em `lib/agent/system-prompt.ts` e as ferramentas em `lib/agent/tools.ts`:

- `indicadores_macro` — Selic, CDI e IPCA oficiais (Banco Central, SGS)
- `calcular_juros_compostos` — com aportes, IR regressivo/isento e inflação
- `comparar_renda_fixa` — CDB, LCI/LCA, Tesouro, prefixado e IPCA+ no mesmo prazo
- `consultar_cotacao` — ações/FIIs/ETFs da B3 (brapi.dev)
- `consultar_cripto` — criptoativos em reais (CoinGecko)
- `produtos_renda_fixa` — Tesouro Direto, poupança e ofertas cadastradas, com os mesmos filtros do site
- `ultimas_noticias` — manchetes do InfoMoney, Bloomberg Línea e Google News
- `web_search` — fatos que não estejam nas outras ferramentas (ferramenta do servidor da Anthropic; só existe quando
  o agente roda no Claude, não no Groq)

## Fontes de dados

| Dado | Fonte | Atualização no site |
|---|---|---|
| Selic, CDI, IPCA, poupança | Banco Central (SGS) | 1 h (o BCB publica uma vez por dia) |
| Taxas e preços do Tesouro Direto | Tesouro Transparente (arquivo oficial) | 1 h |
| Ações, FIIs, ETFs, BDRs | Yahoo Finance (cotações, com atraso de 15 min) e brapi.dev (lista de ativos e reserva) | 15 s na API ao vivo; lista da brapi a cada 3 h |
| Criptos | CoinGecko | 1 min (faixa) / 2 min (lista) |
| Notícias | RSS do InfoMoney, Bloomberg Línea e Google News | 5 min |

As páginas abertas se atualizam sozinhas a cada minuto (com a aba visível), sem recarregar e sem perder filtros.
O plano gratuito da brapi dá 1.000 requisições a cada 30 dias; o site lê 3 listas a cada 3 h (cerca de 720 por mês).
As cotações da B3 chegam pelo Yahoo Finance com atraso de 15 minutos.

As notícias mostram só título, resumo curto e link para a matéria original.

Os cálculos são feitos por código (`lib/finance.ts`), não pelo modelo, e cada resultado traz as premissas usadas.
Quando uma fonte falha, o site e o agente mostram "indisponível" em vez de estimar.
No caminho do Claude, se o modelo recusar um pedido, a API tenta novamente em um modelo alternativo
(`fallbacks: "default"`).

## Rodando localmente

```bash
npm install
cp .env.example .env.local   # preencha GROQ_API_KEY (e BRAPI_TOKEN para cotações completas)
npm run dev
```

Acesse http://localhost:3000.

## Desenvolvimento

```bash
npm run check   # tipos + lint + testes; é o que o CI roda em todo pull request
```

- Regras do projeto e guia para agentes de código: `AGENTS.md`.
- Mapa do código (rotas, módulos, fluxo do agente, banco): `docs/ARQUITETURA.md`.
- `npm run build` aplica as migrações de `supabase/migrations` no banco apontado por `POSTGRES_URL_NON_POOLING`.
  Não rode o build local com variáveis de produção.

## Variáveis de ambiente

| Variável | Obrigatória | Uso |
|---|---|---|
| `GROQ_API_KEY` | Sim* | FinAgent AI e newsletter (Groq, prioridade) |
| `GROQ_MODEL` | Não | Modelo do Groq (padrão: o melhor disponível na conta) |
| `ANTHROPIC_API_KEY` | Sim* | Alternativa ao Groq (*basta uma das duas chaves) |
| `BRAPI_TOKEN` | Recomendada | Cotações da B3. Sem token, a brapi só responde PETR4, VALE3, ITUB4 e MGLU3 |
| `CRON_SECRET` | Para a newsletter | Protege `/api/newsletter`, chamado pelo agendamento diário |
| `NEXT_PUBLIC_SITE_URL` | Não | URL pública, para imagens de compartilhamento |
| `GROQ_BASE_URL` | Não | Endereço alternativo da API do Groq |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Para login e banco | Projeto Supabase (o navegador também lê as duas) |
| `SUPABASE_SERVICE_ROLE_KEY` | Para newsletter e exclusão de conta | Chave secreta do Supabase, lida só no servidor |
| `POSTGRES_URL_NON_POOLING` | Não | Com ela definida, o build aplica as migrações (`scripts/migrate.mjs`) |
| `NEWSLETTER_UNSUBSCRIBE_SECRET` | Não | Chave dos links de cancelamento; sem ela, é derivada da chave `service_role` |
| `NEXT_PUBLIC_LEGAL_*` | Antes de divulgar | Dados legais do rodapé e das páginas legais (lista em `content/site.ts`) |

## Newsletter diária

`vercel.json` agenda `GET /api/newsletter` em dias úteis às 06:13 (horário de Brasília). A edição do dia fica em
cache por 24h e é exibida em `/newsletter`.

As inscrições são gravadas na tabela `newsletter_subscribers` do Supabase (`lib/subscribers.ts`). Sem a chave
`SUPABASE_SERVICE_ROLE_KEY`, o código usa `data/subscribers.json`, que só funciona em servidor próprio.

**O site ainda não envia e-mails:** a edição só aparece em `/newsletter`. Para enviar, ligue um provedor (Resend,
Brevo...) e use `unsubscribeUrl()` e `listUnsubscribeHeaders()`, já prontas em `lib/unsubscribe.ts`.

## Personalização

- `content/produtos.ts` — guia dos produtos de renda fixa e **ofertas de bancos/corretoras** (CDB, LCI, LCA,
  debêntures, CRI, CRA). Não existe fonte pública gratuita dessas taxas: a equipe cadastra cada oferta com a data
  e a fonte, e ela aparece automaticamente nos filtros e no FinAgent
- `content/radar.ts` — ativos acompanhados no radar e na newsletter
- `content/indicadores.ts` — textos do glossário
- `content/site.ts` — WhatsApp, e-mail e Instagram exibidos no botão "Fale com um consultor"
- `components/PortfolioBuilder.tsx` — perguntas do perfil e carteiras de referência
- `app/globals.css` — cores e tipografia (paleta dos gráficos validada para daltonismo)

## Antes de ir ao ar

- Revise os textos e as carteiras de referência com o responsável técnico da consultoria (regras da CVM para
  consultoria e para comunicação com investidores).
- O limite de perguntas por IP (`lib/rate-limit.ts`) é em memória; com várias instâncias, use Redis/Upstash.
- Configure limites de gasto na sua conta da Anthropic.
- **Preencha `LEGAL` em `content/site.ts`** (razão social, CNPJ, endereço, e-mail, encarregado de dados/DPO, foro e,
  se houver, registro na CVM). Enquanto estiver vazio, Privacidade, Termos, Reembolso e rodapé mostram "(a informar)".
- **Newsletter:** as inscrições só são gravadas com o Supabase configurado (sem ele, na Vercel, o formulário responde
  com erro). O envio por e-mail ainda não existe: ligue um provedor antes de prometer a entrega por e-mail.
- Revise Privacidade (`app/privacidade`), Termos (`app/termos`) e Reembolso (`app/reembolso`) com um advogado.

## Privacidade e acessibilidade

- Sem cookies de rastreamento e sem scripts de terceiros; o login usa cookies de sessão do Supabase. Fontes
  hospedadas no próprio site (pacotes `@fontsource`).
- Armazenamento local (chaves `mx-*`): preferências (`mx-cookie-ok`, `mx-motion`, `mx-tools-mode`), conversa com o
  FinAgent (`mx-finagent-v1`), progresso das aulas (`mx-learn-v1`), carteira importada (`mx-wallet-v1`) e dados da
  gestão (`mx-gestao-v1`).
- Newsletter com consentimento explícito (caixa desmarcada), registro da data e da versão da política, e
  cancelamento em `/newsletter/cancelar`.
- Botão na faixa de cotações pausa animações e atualização automática (WCAG 2.2.2); atalho "Pular para o conteúdo";
  auditoria axe-core sem violações nas páginas principais.
