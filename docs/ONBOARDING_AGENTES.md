# Prompts de onboarding para agentes

Vercel e Supabase publicam guias para um agente de código se configurar sozinho (CLI, skills e MCP). Este arquivo
guarda o prompt de cada plataforma e as regras do projeto que valem ao segui-los. Os guias mudam com frequência:
o prompt aponta para a versão atual, por isso o conteúdo deles não é copiado para cá.

## Vercel

Prompt entregue pelo painel da Vercel em "Onboard Your Agent" (lá o link vem com `?user=<usuário>`):

```text
Set up Vercel for me. Fetch https://vercel.com/get-started.md and follow it.
```

O que o guia manda fazer:

1. Instalar o CLI (`npm install --global vercel@latest`) e conferir a conta com `vercel whoami`.
2. Instalar a orientação para o agente: o plugin (`vercel setup plugin`) ou as skills avulsas
   (`npx skills add vercel-labs/agent-skills --global`). Um ou outro, nunca os dois.
3. Conectar o MCP `https://mcp.vercel.com` e autorizar no navegador.

## Supabase

O Supabase não tem um guia único; o equivalente são duas páginas da documentação. Este prompt foi escrito por nós
a partir delas:

```text
Set up Supabase for me. Fetch https://supabase.com/docs/guides/getting-started/ai-skills.md and
https://supabase.com/docs/guides/getting-started/mcp.md and follow them. Connect the MCP in read-only mode,
scoped to a single project.
```

O que as páginas mandam fazer:

1. Instalar as skills: `npx skills add supabase/agent-skills` (`--global` para valer em todos os projetos).
2. Conectar o MCP `https://mcp.supabase.com/mcp`. Os parâmetros `?project_ref=<ref>` e `read_only=true` limitam
   o acesso a um projeto e a consultas de leitura.

Prompts para tarefas específicas ficam em https://supabase.com/docs/guides/getting-started/ai-prompts.

## Regras do projeto ao seguir esses guias

- **Não crie nem vincule projeto durante a configuração.** `vercel link` só quando uma tarefa precisar.
- **Cuidado com variáveis de produção na máquina.** `vercel pull` e `vercel env pull` gravam as variáveis do
  projeto em disco. Com elas presentes, `npm run build` e `vercel build` aplicam as migrações no banco de produção
  (regra 1 do `AGENTS.md`).
- **Deploy de preview também roda o build**, e portanto as migrações. Antes de usar `vercel deploy`, confira em
  quais ambientes da Vercel as variáveis de banco estão definidas.
- **MCP do Supabase sempre em modo leitura e restrito a um projeto.** Mudança de esquema entra por arquivo em
  `supabase/migrations/`, nunca por ferramenta do MCP.
- **A autorização (OAuth) é feita por uma pessoa**, na conta da empresa, não na conta pessoal de alguém.
- **Tokens e chaves ficam no gerenciador de senhas.** Nada disso entra no repositório (regra 5 do `AGENTS.md`).
