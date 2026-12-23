# Melhorias: caça a problemas de lógica

Levantamento de 18/12/2026 no branch `LuisAbrantes/melhorias` (base `b091d15`). Foco em lógica: correção, segurança,
confiabilidade e integridade de dados. Interface e CSS ficaram de fora de propósito (o front-end vai ser refeito).

## Resumo

- **32 achados** na tabela abaixo: 2 altos, 13 médios e 17 baixos. Nenhum crítico. Nenhum segredo no código.
- **7 correções pequenas neste branch**, todas com teste novo: redirecionamento aberto no login, código da B3 com dígito
  na raiz (B3SA3 não tinha cotação ao vivo), IR negativo nos juros compostos com prejuízo, laço infinito na agenda de
  cupons, `market_snapshots` fora da conferência do `/api/health` e do `migrate.mjs`, e duas fórmulas repetidas.
- **O que mais vale atacar em seguida** (pendente): o FinAgent aberto a abuso de custo (#2), a inscrição na newsletter
  que entrega o token de cancelamento de qualquer e-mail (#3), o aceite dos Termos gravado sem a pessoa marcar (#5) e o
  "salvo na nuvem" falso da Gestão (#6).
- **As duas `compareFixedIncome`** dão o mesmo valor em reais (diferença máxima de 1 centavo em 1.440 cenários) e o
  mesmo vencedor. Divergem na **taxa líquida anualizada** de valores pequenos em prazos curtos. Detalhe e números na
  seção própria. Nenhuma foi escolhida como a certa; as duas continuam no código.
- `npm run typecheck`: sem erros. `npm test`: **59 de 59** (eram 40; 19 novos em 5 arquivos).

Como cada achado foi verificado: leitura do caminho de código até a linha citada, e teste ou execução quando dava.
O que não deu para verificar está marcado como tal na seção "Não verificado".

## Achados, por ordem de valor

Severidade: crítico / alto / médio / baixo. Esforço: P (horas), M (1 a 3 dias), G (mais que isso).

| # | Achado | Evidência (arquivo:linha) | Severidade | Esforço | Situação | O que fazer |
|---|---|---|---|---|---|---|
| 1 | **Redirecionamento aberto depois do login.** O `next` só era conferido por "começa com `/` e não com `//`". `/\site.com` e `/<TAB>/site.com` passam nisso e o parser de URL os resolve para outro site. Um link `…/entrar?next=/%5Csite.com` levava quem já está logado (na hora) ou quem acabou de logar para um site de terceiros. | `app/auth/callback/route.ts:10`, `components/auth/AuthForm.tsx:35` (antes: linhas 9 e 34) | alto | P | **corrigido neste branch** | Feito: `lib/safe-redirect.ts`. |
| 2 | **FinAgent pode ser usado para gastar a conta de IA.** `/api/chat` não exige login; o limite (20 pedidos a cada 10 min por IP) fica na memória de cada instância, então na Vercel cada instância conta do zero e trocar de IP zera. Cada pedido leva à IA até 20 mensagens de 8.000 caracteres (eram 40 até 23/12/2026) e, no caminho da Anthropic, até 8 rodadas de 32.000 tokens de saída mais busca na web: pior caso perto de US$ 5 só de saída por pedido. O cliente também pode mandar falas "do assistente" inventadas. | `app/api/chat/route.ts:13-15,22`, `lib/rate-limit.ts:5`, `lib/agent/run.ts:7,42,52` | alto | M | pendente | Limite em armazenamento compartilhado (Upstash/Vercel KV ou tabela no Supabase), teto diário global de gasto, `max_tokens` menor (4 a 8 mil), e login ou desafio (Turnstile) para conversas longas. |
| 3 | **Inscrever um e-mail devolve o token de cancelamento dele.** Qualquer pessoa "inscreve" o e-mail de outra, recebe o token assinado e cancela a inscrição dela: anula a proteção do commit `b091d15`. A reinscrição também sobrescreve a data e a versão do consentimento de quem já estava na lista, e não há confirmação por e-mail (double opt-in). | `app/api/newsletter/subscribe/route.ts:24-26`, `lib/subscribers.ts:26-27` | médio | M | pendente | Inserir sem sobrescrever (`ignoreDuplicates`) e só devolver token quando a linha nasceu neste pedido; antes de enviar e-mails de verdade, confirmação por link. |
| 4 | **Código da B3 com dígito na raiz era recusado.** A validação exigia 4 letras: B3SA3 (a própria B3, do Ibovespa), BDRs (M1TA34) e ETFs (B5P211) ficavam sem `.SA` no Yahoo (sem cotação ao vivo, conferido no Yahoo), fora de `/api/mercado/cotacoes`, com "Código inválido" na ficha e fora da tabela de indicadores. | `lib/market.ts:87`, `app/api/mercado/cotacoes/route.ts:15`, `app/api/carteira/{ficha:13,ativos:17,desempenho:40}/route.ts`, `lib/fundamentals.ts:71` | médio | P | **corrigido neste branch** no servidor; pendente em `lib/wallet.ts:119-121,193,763` (arquivo de outra frente), `lib/news.ts:76`, `lib/newsletter.ts:164`, `lib/fundamentals.ts:93` | Trocar os padrões restantes por `isB3Ticker` de `lib/b3-ticker.ts`. Na carteira, B3SA3 importado de extrato ainda não é reconhecido. |
| 5 | **Aceite dos Termos gravado sem a pessoa ter marcado.** No modo "entrar", quem usa Google/Apple pela primeira vez cria conta sem ver a caixa de aceite; mesmo assim o formulário grava `mx-terms-pending` e a tela da conta registra `terms_version` e `terms_accepted_at`. Vira prova de um consentimento que não existiu. | `components/auth/AuthForm.tsx:71`, `components/account/AccountCenter.tsx:100-102` | médio | P | pendente | Só gravar `mx-terms-pending` quando a caixa estiver marcada; conta nova sem aceite deve cair numa tela de aceite antes de usar. |
| 6 | **Gestão diz "salvo na nuvem" sem ter salvo.** Se a linha do espaço foi apagada (outra aba, outro aparelho ou "apagar espaços" na conta), o `update` não acha linha, não dá erro e a tela marca como salvo. Além disso, vence o relógio do aparelho (`updated_at` vem do cliente) e não há trava de um espaço por modo: duas abas sem `id` criam duas linhas. | `components/gestao/Gestao.tsx:97-101,83-84`, `supabase/migrations/003_account_workspaces.sql:14-22` | médio | M | em parte (23/12/2026): `lib/gestao-store.ts` só mostra "salvo" com a linha confirmada e `update` sem linha vira `insert`; falta a trava no banco | `update` sem linha vira `insert`; índice único `(owner_id, mode)` e `upsert`; `updated_at` pelo banco (`now()`); passar isso para um módulo em `lib/` com teste. |
| 7 | **Juros compostos: IR negativo quando há prejuízo.** Com taxa negativa (o FinAgent aceita de −50% a 200% a.a.) o "imposto" saía negativo e o líquido ficava maior que o bruto: R$ 10.000 a −10% a.a. por 12 meses dava bruto 9.000 e líquido 9.175. | `lib/finance.ts:145` | médio | P | **corrigido neste branch** | Feito: prejuízo não gera IR, a mesma regra de `netYield`. |
| 8 | **Política de Privacidade cita só a Anthropic, mas o FinAgent usa a Groq primeiro.** Com `GROQ_API_KEY` definida, as mensagens do chat e a newsletter vão para a Groq, que não aparece na lista de operadores. | `lib/agent/run.ts:34`, `lib/newsletter.ts:227`, `app/privacidade/page.tsx:110` | médio | P | pendente (arquivo de outra frente; não editei) | Incluir a Groq na política ou tirar a Groq do caminho das mensagens de usuário. |
| 9 | **FinAgent compara IPCA+ com inflação zero quando o IPCA está fora do ar.** Os pós-fixados sem CDI devolvem erro, mas os IPCA+ sem IPCA são calculados só com a taxa real e ranqueados contra títulos nominais; o aviso vai nas premissas, a ordem fica injusta. | `lib/agent/tools.ts:313`, `lib/finance.ts:243` | médio | P | pendente | Devolver erro, como já é feito para o CDI, ou tirar os IPCA+ do ranking nesse caso. |
| 10 | **Newsletter gerada na visita de qualquer pessoa.** A chave do cache é o dia em Brasília; o agendamento roda às 06h13 de segunda a sexta e só chama o mesmo cache. Quem abre `/newsletter` entre 00h00 e 06h13 dispara a geração com as notícias de ontem e o agendamento vira um "já existe". Fim de semana não tem agendamento. A trava contra gerações simultâneas é por instância. | `lib/newsletter.ts:285-300`, `app/newsletter/page.tsx:11,21`, `vercel.json` | médio | M | pendente | A página só lê a edição pronta (gravada no Supabase); só o agendamento gera; decidir o que mostrar no fim de semana. |
| 11 | **Migrações rodam inteiras em todo build, sem controle.** Não há tabela de migrações aplicadas, a falha só gera aviso e o deploy segue, e a conexão usa `rejectUnauthorized: false`. A conferência final e o `/api/health` não olhavam `market_snapshots`. | `scripts/migrate.mjs:26,28-36,38`, `app/api/health/route.ts:9` | médio | M | lista de tabelas **corrigida neste branch**; o resto pendente | Tabela `schema_migrations`, falhar o build quando a migração falha, certificado da Supabase na conexão, tirar a migração do script de build. |
| 12 | **Cotação do FinAgent rotulada como B3 em reais para qualquer símbolo.** `consultar_cotacao` aceita `AAPL` ou `^GSPC`, repassa ao Yahoo e devolve `currency: "BRL"` e fonte "B3". Na reserva pela lista da brapi, o horário informado é o da leitura da lista (cache de 3 h), não o do negócio. (Correção do levantamento anterior: `getQuotes` usa o Yahoo primeiro, igual à página; a brapi é só reserva.) | `lib/market.ts:263,288,341`, `lib/agent/tools.ts:354` | médio | P | pendente | Aceitar só `isB3Ticker` nessa ferramenta ou devolver a moeda que o Yahoo informa; marcar a reserva como "lista, até 3 h". |
| 13 | **Debêntures incentivadas tratadas como tributadas.** Todas as debêntures da ANBIMA entram com IR regressivo; o arquivo da ANBIMA não diz quais são incentivadas (conferi o de 17/12/2026: os marcadores `(*)` e `(**)` aparecem em papéis DI+, não são esse sinal). A página afirma que as incentivadas são isentas, então o líquido delas sai menor que o real. | `lib/fixed-income-catalog.ts:107`, `lib/anbima.ts:33` | médio | M | pendente | Buscar o enquadramento na Lei 12.431 em outra fonte (ANBIMA Data) ou avisar na linha que o líquido supõe tributação. |
| 14 | **Acesso ao Supabase espalhado nos componentes.** Gestão e Conta consultam e gravam tabelas direto; só `investor_profiles` tem módulo em `lib/`. Regras como as dos itens 5 e 6 ficam sem teste. | `components/gestao/Gestao.tsx:72-100`, `components/account/AccountCenter.tsx:95-102,220,250,494,562-585` | médio | M | em parte (23/12/2026): os espaços da Gestão foram para `lib/gestao-store.ts`, com testes; falta a Conta | Um módulo por tabela em `lib/` (perfil, espaços, avatar), com testes. Bom momento: junto da reescrita do front-end. |
| 15 | **21 de 41 módulos de `lib/` sem teste**, entre eles as ferramentas do agente, a lista da newsletter e o limite de pedidos. | `tests/` | médio | G | pendente (este branch cobriu `safe-redirect`, `b3-ticker`, `yahooSymbol`, datas de cupons e as migrações) | Priorizar `lib/agent/tools.ts` (com rede simulada), `lib/subscribers.ts`, `lib/rate-limit.ts`, `lib/wallet.ts`. |
| 16 | **As duas `compareFixedIncome` divergem na taxa anualizada de valores pequenos.** Ver a seção abaixo. | `lib/finance.ts:245,253`, `lib/tools.ts:17-18` | baixo | P | pendente (documentado; nenhuma escolhida) | Decidir uma regra única (anualizar antes de arredondar) e fazer uma delegar à outra. |
| 17 | **Agenda de cupons entrava em laço infinito com data vazia ou inválida** e travava a aba. Hoje só acontece se o Tesouro publicar um vencimento malformado; os campos da tela já limitam os valores. | `lib/coupon-bonds.ts:37,44` | baixo | P | **corrigido neste branch** | Feito: data fora de `aaaa-mm-dd` devolve agenda vazia. |
| 18 | **Reserva velha esconde a segunda tentativa no Banco Central.** `getJson` devolve a última leitura guardada quando a fonte falha, então `sgsLatest` nunca chega à consulta por intervalo de datas; `fetchSgs` carimba `fetchedAt` de agora mesmo quando o dado veio da reserva. | `lib/market.ts:42-58,188-202,226` | baixo | M | pendente | Tentar a segunda consulta antes de cair na reserva; usar a data em que a reserva foi obtida. |
| 19 | **Reservas com data na URL crescem sem limpeza.** As chaves de `market_snapshots` são a URL; consultas com `dataInicial`/`dataFinal` criam uma chave nova por dia, que nunca serve de reserva e nunca é apagada. Chave acima de 300 caracteres falha em silêncio. | `lib/snapshots.ts:19`, `lib/market.ts:648,718,800`, `lib/macro.ts:22`, `supabase/migrations/005_market_snapshots.sql:5` | baixo | P | pendente | Chave estável por série (sem as datas) e limpeza periódica. |
| 20 | **Falhas ficam em cache por 6 horas.** `getDebentures` guarda `null` e `getMacroPanel` guarda painel parcial no `unstable_cache`. | `lib/anbima.ts:75-84`, `lib/macro.ts:88` | baixo | P | pendente | Lançar erro quando falha (o `unstable_cache` não guarda exceção) ou cache curto para resultado incompleto. |
| 21 | **Evidência de consentimento editável pelo próprio usuário.** A política de `update` de `profiles` cobre todas as colunas (`terms_version`, `terms_accepted_at`, `email`, `provider`, `created_at`); o `/auth/callback` grava qualquer `terms=dd/mm/aaaa` vindo da URL. | `supabase/migrations/001_monixing.sql:24`, `app/auth/callback/route.ts:16-19` | baixo | P | pendente | Limitar as colunas editáveis (`grant update (colunas)` ou gatilho) e gravar o aceite só no servidor. |
| 22 | **Qualquer pessoa lista as fotos de perfil.** O bucket `avatars` é público e ainda tem política de leitura para todos, o que permite listar as pastas e descobrir os identificadores dos usuários. A migração também força `public = true` a cada build e engole erros com `raise notice`. | `supabase/migrations/004_avatars_storage.sql:4-9,12-13` | baixo | P | pendente | Tirar a política de `select` (URL pública continua funcionando sem ela). |
| 23 | **Excluir conta deixa sobras.** Lista só 100 arquivos da pasta de fotos e ignora erros; a inscrição na newsletter com o mesmo e-mail continua. | `app/api/conta/excluir/route.ts:18-20` | baixo | P | pendente | Paginar e conferir erro; remover também o e-mail da lista. |
| 24 | **`/api/carteira/planilha` baixa o arquivo inteiro antes de conferir o tamanho** quando não vem `content-length`, e serve de ponte para qualquer planilha pública. Não é SSRF: o endereço é sempre `docs.google.com` e o ID é validado. | `app/api/carteira/planilha/route.ts:19,25-28` | baixo | P | pendente | Ler em fluxo com corte em 5 MB. |
| 25 | **Rotas de diagnóstico públicas e sem uso no site.** `/api/health` usa a chave de serviço e revela o que está configurado; `/api/renda-fixa` faz uma busca externa a cada pedido fora do cache e devolve o texto do erro dela; `/api/mercado/sentimento` não tem quem chame. | `app/api/health/route.ts:15-48`, `app/api/renda-fixa/route.ts:8`, `app/api/mercado/sentimento/route.ts:8` | baixo | P | pendente | Proteger com o `CRON_SECRET` ou remover. |
| 26 | **Uma chamada vira dezenas de buscas externas.** `/api/carteira/ativos` aceita 80 códigos e `/desempenho` 40 (duas buscas por código) mais 25 criptos, atrás do mesmo limite em memória. `/api/carteira/ficha` responde 404 para qualquer erro, inclusive fonte fora do ar. | `app/api/carteira/ativos/route.ts:17`, `app/api/carteira/desempenho/route.ts:40-48`, `app/api/carteira/ficha/route.ts:17-19` | baixo | P | pendente | Mesma solução do item 2 para o limite; 502 quando a fonte falha. |
| 27 | **`CRON_SECRET` comparado com `!==`** (tempo não constante); sem a variável, o agendamento responde 401 todo dia sem alarme. A proteção em si existe e falha fechada. | `app/api/newsletter/route.ts:12-14` | baixo | P | pendente | `timingSafeEqual` e um aviso no `/api/health` quando a variável faltar. |
| 28 | **No caminho da Groq, resultado de ferramenta é cortado em 5.000 caracteres**, o que parte o JSON de `produtos_renda_fixa` e `ultimas_noticias` no meio. O atraso de espera também deixa um ouvinte de `abort` pendurado. | `lib/agent/run.ts:129,149` | baixo | P | pendente | Reduzir os itens antes de serializar, em vez de cortar o texto. |
| 29 | **Duplicações que restam.** Fórmula Price dentro de `amortize` e em `pricePmt` (não são idênticas com prazo zero); feriados em dois lugares (não são iguais: a B3 inclui 24/12 e 31/12 e os nomes mudam); URL do SGS montada em 6 lugares; User-Agent repetido. | `lib/tools.ts:100,254`, `lib/market-hours.ts:41`, `lib/calendar.ts:30`, `lib/market.ts:189,648,718,800`, `lib/macro.ts:22`, `app/api/indices/cdi-mensal/route.ts:12` | baixo | M | `toMonthly`/`toAnnual` e `breakeven` **corrigidos neste branch**; o resto pendente | `sgsUrl(código, intervalo)` em um lugar só; `b3Holidays` derivar de `nationalHolidays`. |
| 30 | **Código sem uso.** `components/MacroTiles.tsx`; `presentValue`, `ipcaPlusNominal`, `dailyRate` em `lib/finance.ts`; `ir5Equivalente` e constantes em `lib/ir-isentos.ts`. (`monthlyToAnnual` passou a ser usada por `tools.toAnnual`; as funções de `lib/unsubscribe.ts` estão guardadas para o envio de e-mails.) | `lib/finance.ts:78,80,83`, `lib/ir-isentos.ts:53` | baixo | P | pendente | Apagar. |
| 31 | **Bordas de cálculo.** `irRate(NaN)` lança `TypeError` em vez de devolver `NaN`; `netOf` usa aproximação linear para a alíquota de 5% (0,13 p.p. a menos em 5 anos a 13% a.a.; sem efeito hoje porque `OFERTAS` está vazio); `cleanAnswers` limita em 1e10 valores que o banco guarda em `smallint`; `businessDaysBetween` anda dia a dia (Renda+ com 240 parcelas até 2084 pesa no navegador). | `lib/finance.ts:17-19`, `lib/fixed-income-catalog.ts:56`, `lib/investorProfile.ts:13`, `lib/calendar.ts:57` | baixo | P | pendente | Tratar caso a caso, cada um com teste. |
| 32 | **`next@15.5.29` com alerta alto do `postcss`** e ferramenta de busca do agente em versão anterior (`web_search_20260209`; existe a `20260318`). | `package.json`, `lib/agent/run.ts:52` | baixo | M | pendente (fora do escopo desta rodada) | Atualização maior do Next em branch próprio. |

## As duas `compareFixedIncome`

- `lib/finance.ts:232`: usada pelo FinAgent (`comparar_renda_fixa`) e por `/oportunidades`. Arredonda bruto, IOF e IR em centavos e calcula a taxa anual a partir do valor já arredondado.
- `lib/tools.ts:17`: usada pelas ferramentas da página. Não arredonda.

O teste `tests/fixed-income-compare.test.ts` alimenta as duas com 1.440 cenários (8 valores de R$ 100 a R$ 10 milhões, 18 prazos de 1 a 3.650 dias, 5 pares de taxas, LCI isenta e com 5%), com CDI de 13,65% e IPCA de 4,82%:

| O que foi comparado | Resultado |
|---|---|
| Rendimento líquido em reais | Igual até o centavo. Maior diferença: R$ 0,00996 (R$ 5.000, 29 dias, CDB a 115% do CDI). |
| Vencedor (CDB ou LCI/LCA) | Igual nos 1.440 cenários. |
| Taxa líquida anualizada, de R$ 1.000 e 30 dias para cima | Diferença máxima de 0,0102 p.p. (R$ 1.000, 31 dias, CDB a 120%: 12,6658% × 12,6555%). |
| Taxa líquida anualizada, valores pequenos em prazo curto | **Diverge.** R$ 100 por 2 dias a 110% do CDI: `finance.ts` 1,84% a.a. × `tools.ts` 0,77% a.a. R$ 100 por 1 dia: 0,00% × 0,44%. R$ 100 por 15 dias: 5,49% × 5,62%. |
| Prazo de 0 dia | `tools.ts` calcula um dia de rendimento sem IOF; `finance.ts` devolve rendimento zero e taxa `NaN`. Não chega a acontecer: o agente exige prazo de 1 dia ou mais. |

A causa é uma só: `finance.ts` anualiza depois de arredondar em centavos. Quem pergunta ao FinAgent por R$ 100 em poucos dias pode ver uma taxa anual diferente da ferramenta da página. Nenhuma das duas foi alterada.

## Corrigido neste branch

| Mudança | Arquivos | Teste que cobre |
|---|---|---|
| Destino pós-login validado por `safeNextPath`: recusa barra invertida, TAB, CR, LF e caminho que resolve para `//…`. | novo `lib/safe-redirect.ts`; `app/auth/callback/route.ts`; `components/auth/AuthForm.tsx` | `tests/safe-redirect.test.ts` (5 testes; um deles prova que as entradas escapavam na regra antiga) |
| Código da B3 com dígito na raiz aceito em um validador único, `isB3Ticker`. | novo `lib/b3-ticker.ts`; `lib/market.ts` (`yahooSymbol`); `lib/fundamentals.ts`; `app/api/mercado/cotacoes/route.ts`; `app/api/carteira/ficha/route.ts`; `app/api/carteira/ativos/route.ts`; `app/api/carteira/desempenho/route.ts` | `tests/b3-ticker.test.ts` (4 testes) |
| `compoundInterest`: prejuízo não gera IR negativo. | `lib/finance.ts` | `tests/fixed-income-compare.test.ts` ("juros compostos: prejuízo não gera IR negativo") |
| `scheduleOf`: data vazia ou inválida devolve agenda vazia. | `lib/coupon-bonds.ts` | `tests/coupon-dates.test.ts` (2 testes) |
| `market_snapshots` na lista do `/api/health` e na conferência final das migrações. | `app/api/health/route.ts`; `scripts/migrate.mjs` | `tests/migrations.test.ts` (3 testes; também garante RLS ligado em toda tabela criada) |
| `toMonthly`/`toAnnual` passam a ser as funções de `lib/finance.ts`; `breakeven` passa a ser `breakevenInflation`. Resultado idêntico bit a bit. | `lib/tools.ts` | `tests/fixed-income-compare.test.ts` ("fórmulas repetidas…") |

Efeito colateral a saber: o `/api/health` passa a responder `ok: false` se a tabela `market_snapshots` não existir em produção. É o sinal correto, mas é novo.

## Conferido e sem problema

Para não repetir a auditoria:

- RLS ligado nas 5 tabelas. `newsletter_subscribers` e `market_snapshots` não têm política: só a chave de serviço lê e grava. Nas demais, cada pessoa só alcança as próprias linhas.
- A chave de serviço só aparece em módulos de servidor (`lib/supabase/server.ts`, `lib/subscribers.ts`, `lib/snapshots.ts`, `lib/unsubscribe.ts`, `/api/health`, `/api/conta/excluir`). Nenhum componente `"use client"` importa valor desses módulos, só tipos.
- `/api/conta/excluir` apaga apenas o usuário da sessão. `/api/newsletter` exige `CRON_SECRET` e recusa quando a variável não existe. O cancelamento da newsletter exige token assinado ou sessão.
- Não há cache de dado pessoal no servidor: o `unstable_cache` e os `s-maxage` guardam só dados de mercado; perfil e gestão vão do navegador direto ao Supabase.
- O Markdown não aceita HTML cru e os links de notícia precisam começar com `http`.
- Tabela regressiva do IR (180, 360 e 720 dias) e tabela do IOF (dias 1 a 29) batem com `docs/REGRAS_TRIBUTARIAS.md`.
- Integração com a Anthropic: modelo e parâmetros válidos.

## Não verificado

- Quais variáveis existem em produção (`GROQ_API_KEY`, `CRON_SECRET`, `POSTGRES_URL` nos ambientes de Preview). Disso depende o peso dos itens 2, 8 e 27, e se um build de Preview aplicaria migrações de um branch no banco de produção.
- Se a confirmação de e-mail está ligada no projeto Supabase. Se estiver desligada, criar conta com o e-mail de outra pessoa permite cancelar a newsletter dela pelo caminho "minha conta".
- Quantas debêntures da lista da ANBIMA são incentivadas (item 13): o código foi lido, a proporção não foi medida.
- Se o Yahoo atende códigos com "B" final (`XXXX11B.SA`). `yahooSymbol` continua sem tratar esse caso.
- As correções em rotas e no formulário de login foram cobertas pelo teste das funções puras e pelo `typecheck`; não subi o site (`npm run dev` e `npm run build` estavam vedados nesta rodada).

## Fora de escopo agora

Itens de front-end vistos de passagem, sem análise:

- `components/gestao/Gestao.tsx` e `components/account/AccountCenter.tsx` são componentes únicos muito grandes, com estado, regra e acesso a dados juntos.
- `components/MacroTiles.tsx` não é importado por ninguém.
- Estilos em linha em várias páginas (ex.: `app/newsletter/page.tsx`).
- A caixa de aceite dos Termos só existe no modo "criar conta" do formulário de login.
- `/conta` e `/gestao` decidem no navegador se a pessoa está logada (redirecionam depois de carregar).
- A simulação de Renda+ recalcula tudo a cada tecla no `CouponTool`.
