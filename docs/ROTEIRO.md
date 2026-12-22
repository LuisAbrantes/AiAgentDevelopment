# Roteiro do projeto

Prioridades em 18/12/2026. Esta é a lista curta do que fazer e em que ordem; o detalhe de cada frente fica no
documento indicado. Marque o item ao concluir e ajuste a ordem quando ela mudar. A lista da auditoria financeira
continua em `docs/PENDENCIAS.md`.

## Agora

### 1. Entender o projeto

- [x] Mapa do código: `docs/ARQUITETURA.md`
- [x] Regras e guia para agentes de código: `AGENTS.md`
- [x] Rodar o site na máquina com chaves próprias (Groq e brapi). Feito em 18/12/2026 com as chaves da empresa:
      o chat, as cotações e a renda fixa respondem. Sem Supabase local, login e banco aparecem como "em
      configuração" e `/api/health` devolve `ok: false`, como esperado

### 2. Centralizar tudo nas contas da empresa

Hoje hospedagem, banco, login e chaves estão em contas pessoais de quem criou o projeto. O passo a passo, com
verificação e forma de voltar atrás, está em `docs/MIGRACAO_CONTAS.md` (branch `LuisAbrantes/contas-empresa`).

- [x] Criar o e-mail da empresa (feito em 18/12/2026)
- [ ] Ligar a verificação em duas etapas nesse e-mail
- [x] Abrir com esse e-mail: organização `monixing` no GitHub, conta na Vercel, organização no Supabase, Groq e
      brapi (feito em 18/12/2026; todas vazias, com o dono atual do repositório convidado para a organização)
- [x] Enviar ao dono atual a lista do que só ele consegue fazer (seção 3 do documento de migração). Enviada
      por e-mail em 18/12/2026; aguardando as respostas e o aceite do convite do GitHub
- [ ] Transferir Supabase, depois Vercel, depois GitHub, com a `main` congelada durante a troca do banco
- [ ] Emitir chaves novas, recriar o login com Google e desligar o que ficou nas contas antigas

### 3. Cuidar da lógica

A lista completa, com evidência (32 achados: 2 altos, 13 médios, 17 baixos), está em `docs/MELHORIAS.md`
(branch `LuisAbrantes/melhorias`). Os itens estruturais estão no fim de `docs/ARQUITETURA.md`. Os mais importantes:

- [x] Redirecionamento aberto no login: o parâmetro `next` aceitava endereços de outro site. Corrigido na branch
- [x] B3SA3, BDRs e ETFs ficavam sem cotação ao vivo; IR negativo em simulação com prejuízo; laço infinito com
      data inválida em títulos com cupom. Corrigidos na branch, com teste
- [x] Chat do FinAgent: pergunta de definição que casava com a lista de palavras (ex.: "o que é a Selic?") era
      respondida e terminava com mensagem de erro, porque o Groq recusa o passo forçado sem ferramenta. Agora a
      resposta direta é entregue sem erro (achado em 18/12/2026 ao rodar localmente; não está em `MELHORIAS.md`)
- [ ] O chat do FinAgent aceita qualquer visitante e o limite por IP não se sustenta na Vercel: risco de custo.
      Trocar por um limite persistente e baixar o teto de tokens por pedido
- [ ] Inscrever um e-mail na newsletter devolve o token de cancelamento dele: qualquer pessoa cancela a inscrição
      de outra
- [ ] O aceite dos Termos é gravado sem a pessoa marcar, no login com Google ou Apple
- [ ] A página `/gestao` avisa "salvo na nuvem" mesmo quando a gravação não encontrou a linha
- [ ] A Política de Privacidade cita só a Anthropic, mas o chat usa a Groq primeiro. Texto jurídico: precisa de
      revisão humana

### 4. Organização do repositório

- [x] ESLint configurado (0 erros), comando único `npm run check` e CI em todo pull request
- [x] `README.md` corrigido onde não batia com o código
- [ ] Proteger a `main`: exigir pull request e CI verde. Precisa de permissão de administrador no repositório
- [ ] Escolher uma licença. O repositório é público e não tem nenhuma
- [ ] Trocar o nome do repositório, que hoje é `AiAgentDevelopment`
- [ ] Resolver os 5 avisos do lint (`AssetDossier.tsx`, `InvestRace.tsx`, `WalletStudio.tsx`, `lib/wallet.ts`)
- [ ] Atualizar o Next 15 para o 16. É o que remove o alerta do `postcss` no `npm audit`

## Depois

### Refazer o front-end

Em teste desde 22/12/2026: propostas de identidade e página inicial em branches separadas (a primeira é
`LuisAbrantes/rebrand-moeda-aberta`), para escolher uma. Para refazer as telas internas por completo, antes:

- As contas precisam estar migradas e a lógica estabilizada com testes, porque o front-end novo vai chamar o mesmo
  `lib/`.
- O acesso ao Supabase que hoje está dentro de `Gestao.tsx` e `AccountCenter.tsx` deve ir para `lib/` primeiro.
  Assim a troca de interface não mexe em regra de dados.
- O que a interface nova precisa manter: mostrar "indisponível" em vez de número estimado; o botão que pausa
  animações e atualização automática; o atalho "Pular para o conteúdo"; a fonte e a hora de cada dado; os textos
  legais; os endereços atuais das páginas.
- Dívidas que o redesenho resolve de uma vez, e que por isso não vale atacar antes: `app/globals.css` com 2.630
  linhas e os quatro componentes com mais de 540 linhas.

## Como as frentes estão separadas

Cada frente tem a própria branch, para poder ser revisada e mesclada sozinha. As três primeiras já entraram na
`main` do fork pelos pull requests #1, #3 e #2 (18/12/2026); a tabela fica como registro de quem mexeu em quê.

| Frente | Branch | Arquivos |
|---|---|---|
| Harness e organização | `LuisAbrantes/Monixing` | `AGENTS.md`, `CLAUDE.md`, `docs/ARQUITETURA.md`, `docs/ROTEIRO.md`, `eslint.config.mjs`, `.github/workflows/ci.yml`, `README.md`, `package.json` |
| Contas da empresa | `LuisAbrantes/contas-empresa` | `docs/MIGRACAO_CONTAS.md`, `.env.example`, `supabase/README.md`, uma linha de `lib/market.ts` |
| Melhorias de lógica | `LuisAbrantes/melhorias` | `docs/MELHORIAS.md`, correções em `lib/`, em cinco rotas de `app/api/`, em `app/auth/callback`, `AuthForm.tsx` e `scripts/migrate.mjs`, e testes novos em `tests/` |
| Chat: passo forçado | `LuisAbrantes/chat-ferramenta-obrigatoria` | `lib/agent/run.ts`, `docs/ROTEIRO.md`, `docs/MIGRACAO_CONTAS.md` |

Com as três primeiras na `main`, `npm run check` passa (18/12/2026: 0 erros de lint e 5 avisos, 59 de 59 testes).

## Convivência com o repositório original

- O original está no remote `upstream` (somente leitura). Para trazer o que mudou lá: `git fetch upstream` e
  mesclar `upstream/main`.
- Em 18/12/2026 o original tinha três branches com trabalho ainda não mesclado: leitura do extrato da B3
  (`lib/wallet.ts`, `lib/pdf-tables.ts`), páginas legais para pessoa física (`content/site.ts`, páginas legais,
  `Footer`, `README.md`) e a fonte Monixing Sans (`app/globals.css`, `app/layout.tsx`). Evite mexer nesses
  arquivos e mover pastas até elas entrarem na `main`.
- O `upstream/main` está um commit à frente do fork (`ec54973`, rótulos do gráfico 3D em
  `components/home/RateSurface.tsx` e duas linhas de `app/globals.css`). Só interface; trazer quando for
  conveniente com `git merge upstream/main`.
