# Monixing: guia para agentes de código

Este arquivo é o ponto de entrada para qualquer agente (Claude, Codex, Gemini, Antigravity e outros) que for
trabalhar neste repositório. O `CLAUDE.md` apenas importa este arquivo. Mantenha-o curto e verdadeiro: se uma
regra daqui deixar de valer, corrija o arquivo no mesmo PR.

## O que é

Site de educação financeira para o público brasileiro (**Monixing**), com um chat de IA (**FinAgent**), cotações e
indicadores ao vivo, simuladores, importação de carteira e uma área de conta. Next.js 15 (App Router), React 19,
TypeScript estrito, Supabase (login e Postgres), publicado na Vercel. Interface, comentários e mensagens de commit
em português do Brasil.

## Comandos

| Comando | O que faz |
|---|---|
| `npm ci` | Instala as dependências |
| `npm run check` | Tipos + lint + testes. **Rode antes de dizer que terminou** |
| `npm run typecheck` / `npm run lint` / `npm test` | Cada verificação em separado |
| `npm run dev` | Servidor local em http://localhost:3000 (precisa de `.env.local`; veja `.env.example`) |

Testes: `tests/*.test.ts`, com o test runner do Node e `tsx`. A rota do chat é testada com um provedor de IA falso
(`tests/chat-route.test.ts`); não há testes de componente nem das outras rotas.

## Regras que não podem ser quebradas

1. **`npm run build` aplica migrações no banco.** O script de build roda `scripts/migrate.mjs`, que executa todo
   `supabase/migrations/*.sql` no Postgres apontado por `POSTGRES_URL_NON_POOLING`, `POSTGRES_URL` ou
   `DATABASE_URL`. Nunca rode o build com variáveis de produção na máquina local. Para conferir o código, use
   `npm run check`.
2. **Nunca invente números.** Toda função de dados devolve `{ ok: false, error }` quando a fonte falha, e a
   interface mostra "indisponível". Não substitua por estimativa, valor fixo ou dado de exemplo.
3. **Conta financeira é feita por código, não pelo modelo.** As fórmulas ficam em `lib/finance.ts` e
   `lib/tools.ts`, e as regras de imposto em `docs/REGRAS_TRIBUTARIAS.md`. Mudou uma fórmula ou regra: atualize o
   teste em `tests/` e o documento correspondente em `docs/` no mesmo PR.
4. **Migrações são idempotentes.** Não existe tabela de controle: todos os arquivos rodam em todo deploy. Crie um
   arquivo novo com o próximo número (`007_...sql`), use `if not exists` / `drop policy if exists`, e ative RLS em
   toda tabela nova. Não edite uma migração já publicada.
5. **O repositório é público.** Nada de chaves, `.env`, e-mails pessoais ou dados de usuários em código, docs,
   testes ou mensagens de commit. A chave `service_role` do Supabase só pode ser lida em código de servidor.
6. **Páginas legais** (`app/privacidade`, `app/termos`, `app/reembolso`) e os dados em `content/site.ts`: nunca
   preencha com dados fictícios. Mudança de texto jurídico precisa de revisão humana.
7. **Não faça commit direto na `main`.** Trabalhe em uma branch e abra um pull request; o CI
   (`.github/workflows/ci.yml`) precisa passar.

## Mapa rápido

| Pasta | Conteúdo |
|---|---|
| `app/` | Páginas e rotas de API (App Router). As páginas são públicas; a sessão é conferida no navegador |
| `app/api/` | 16 rotas: chat, newsletter, carteira, mercado, renda fixa, conta, health |
| `components/` | Componentes React. Subpastas por área (`wallet`, `gestao`, `tools`, `account`...) e vários soltos na raiz |
| `lib/` | Toda a lógica: dados de mercado, matemática financeira, agente, newsletter, Supabase |
| `lib/agent/` | FinAgent: escolha do provedor, ferramentas, prompt do sistema |
| `content/` | Textos e catálogos editáveis: cursos, glossário, produtos, radar, contatos |
| `supabase/migrations/` | Esquema do banco e políticas RLS |
| `scripts/` | `migrate.mjs` (migrações no build) e `copy-pdf-worker.mjs` |
| `tests/` | Testes de `lib/` (finanças, carteira, Gestão, dados do navegador) e da rota do chat |
| `docs/` | Documentação: veja o índice abaixo |

O mapa completo, com cada rota, cada módulo e o fluxo do FinAgent, está em `docs/ARQUITETURA.md`. Leia antes de
mexer em `lib/`.

## Nomes que confundem

| Arquivo | O que é de verdade |
|---|---|
| `lib/tools.ts` | Calculadoras da página `/ferramentas` (matemática pura). Não tem relação com o agente |
| `lib/agent/tools.ts` | As ferramentas que o FinAgent pode chamar |
| `lib/wallet.ts` | Importação e análise da carteira em `/carteira` (CSV, Excel, PDF da B3) |
| `lib/portfolio.ts` | Questionário de perfil do investidor e alocações de referência |
| `lib/pocket.ts` | Diagnóstico financeiro da página `/gestao` |
| `compareFixedIncome` | Existe duas vezes, com assinaturas diferentes: em `lib/finance.ts` e em `lib/tools.ts` |

## Convenções

- Arquivos de `lib/` em kebab-case; componentes em PascalCase; importe com o alias `@/`.
- Nomes de rota, de ferramentas do agente e textos de interface em português; identificadores de código podem
  ficar em inglês, como já estão.
- Mensagem de commit em português, no padrão já usado: `Área: o que mudou` (por exemplo
  `Newsletter: cancelamento só por link assinado`).
- Variável de ambiente nova: leia com `process.env`, documente em `.env.example` e no `README.md`.
- Dado externo novo: registre a fonte em `docs/FONTES_DE_DADOS.md` e em `app/metodologia/page.tsx`.

## Índice da documentação

| Documento | Use quando |
|---|---|
| `README.md` | Visão geral, como rodar, variáveis de ambiente |
| `docs/ROTEIRO.md` | Saber as prioridades atuais e o que está adiado (por exemplo, refazer o front-end) |
| `docs/ARQUITETURA.md` | Entender rotas, módulos, fluxo do agente, banco e dívidas de estrutura |
| `docs/FONTES_DE_DADOS.md` | Saber de onde vem cada série e com que frequência atualiza |
| `docs/FORMULAS_FINANCEIRAS.md` | Conferir ou alterar uma fórmula |
| `docs/REGRAS_TRIBUTARIAS.md` | Conferir ou alterar IR, IOF e isenções |
| `docs/TESTES_FINANCEIROS.md` | Ver o que cada teste financeiro cobre |
| `docs/AUDITORIA_FINANCEIRA.md` | Histórico da auditoria de 16/12/2026 |
| `docs/PENDENCIAS.md` | O que falta fazer e o que depende de credencial ou de advogado |
| `docs/ONBOARDING_AGENTES.md` | Configurar um agente para Vercel e Supabase (prompts, CLI, skills, MCP) |
| `supabase/README.md` | Configurar banco, login com Google e Apple |
