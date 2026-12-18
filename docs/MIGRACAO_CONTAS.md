# Migração das contas para a empresa

Roteiro para tirar cada serviço do Monixing das contas pessoais do Cauã e colocá-lo em contas da empresa,
abertas com o e-mail `<email-da-empresa>` (criado em 18/12/2026). Escrito em 18/12/2026.

**Como ler:** "Luis" é quem está assumindo a operação; "Cauã" é o dono atual das contas. O repositório é público:
não escreva aqui chaves, senhas nem e-mails pessoais.

**O que foi conferido:** os passos de transferência do Supabase, da Vercel e do GitHub foram conferidos na
documentação oficial em 18/12/2026 (links no fim). O que não foi possível confirmar está marcado com
**(confirmar na documentação)**. Os procedimentos desses serviços mudam: releia a página antes de executar.

**O que o repositório não mostra** (o Cauã precisa responder antes de começar; ver a seção 3):
plano e tipo da conta na Vercel, se o banco foi mesmo criado pela aba Storage da Vercel (o `supabase/README.md`
manda fazer assim), a qual repositório do GitHub o projeto da Vercel está ligado, se os logins com Google e Apple
estão ativos e quais chaves (Groq, brapi, Anthropic) estão em uso.

## 1. Serviços e destino

| Serviço | Para que serve | Onde está hoje | Destino | Quem executa | Risco |
|---|---|---|---|---|---|
| E-mail da empresa | Dono de todas as outras contas; contato legal do site | Não existe | `<email-da-empresa>`, com verificação em duas etapas | Luis | Baixo |
| GitHub | Código; origem dos deploys | Repositório `AiAgentDevelopment` na conta pessoal do Cauã (o do Luis é um fork) | Organização da empresa, com o repositório renomeado | Cauã transfere; Luis cria a organização | Baixo: o GitHub redireciona os endereços antigos |
| Vercel | Hospedagem, agendamento da newsletter, variáveis de ambiente, migrações no build | Projeto `monixing` na conta do Cauã | Time da Vercel da empresa | Cauã inicia; Luis aceita | Médio: integrações não acompanham o projeto |
| Supabase | Banco, login, fotos de perfil | Projeto criado pela integração da Vercel (organização gerenciada pela Vercel), plano Free | Organização do Supabase da empresa | Cauã transfere; Luis cria a organização | Alto: é o único passo sem volta garantida |
| Google Cloud (login com Google) | Cliente OAuth usado pelo Supabase | Projeto na conta Google do Cauã, se o login estiver ativo | Projeto com a conta da empresa como dona | Cauã dá acesso, ou Luis recria | Médio |
| Apple (login com Apple) | Services ID, chave `.p8` | Só existe se alguém pagou o Apple Developer Program; provavelmente não está ativo | Conta de desenvolvedor da empresa | Cauã informa; depois Luis | Alto se estiver ativo |
| Groq | FinAgent e newsletter (provedor principal) | Chave da conta do Cauã | Chave nova da conta da empresa | Luis | Baixo |
| Anthropic | Alternativa ao Groq | Chave do Cauã, se houver | Chave nova, com limite de gasto | Luis | Baixo |
| brapi.dev | Lista de ativos e reserva de cotações | Token do Cauã | Token novo da conta da empresa | Luis | Baixo |
| Domínio | Endereço próprio | Não existe: o site usa o endereço `.vercel.app` do projeto | Registrado em nome da empresa | Luis | Baixo |
| Envio de e-mail | Confirmação de cadastro e troca de senha (enviados pelo Supabase); a newsletter ainda não é enviada | Configuração só no painel do Supabase | Remetente da empresa (SMTP próprio) | Luis, depois da transferência | Baixo |
| Fontes sem conta | Banco Central, Tesouro, Yahoo, CoinGecko, ANBIMA, RSS etc. | Sem credencial | Nada a migrar | — | — |

## 2. Passos, na ordem

A ordem foi escolhida para que cada passo deixe a produção funcionando e para que as chaves novas da empresa
nunca passem pelas contas pessoais.

**Verificação padrão**, usada em vários passos:

- Abrir `https://<site>/api/health`. Deve responder `"ok": true`, com `publicKeys`, `serverKey` e `database`
  verdadeiros, as quatro tabelas verdadeiras e `avatarStorage` verdadeiro. O campo `loginProviders` mostra se
  e-mail, Google e Apple estão ativos.
- Entrar no site com uma conta de teste (e-mail e senha) e abrir `/conta`.
- Abrir `/newsletter` e conferir que a edição do dia aparece.

### Passo 0. Fotografar o estado atual (Cauã, 10 min)

1. Abrir `/api/health` e guardar a resposta. Ela diz se Google e Apple estão ativos.
2. Responder às perguntas da seção 3.
3. Anotar o deploy de produção atual na Vercel: é para ele que se volta se algo der errado.

Nada muda neste passo.

### Passo 1. Fundação da empresa (Luis)

1. Criar `<email-da-empresa>`, ligar a verificação em duas etapas e guardar senha e códigos de recuperação num
   gerenciador de senhas ao qual os responsáveis pelo projeto tenham acesso.
2. Com esse e-mail, abrir: organização no GitHub, conta e time na Vercel, organização no Supabase (plano Free,
   criada direto em supabase.com, não pela Vercel), conta no Groq, conta na brapi e, se for usar, na Anthropic.
3. Em cada serviço, deixar a conta da empresa como dona e a conta pessoal de cada responsável como membro. A conta da
   empresa não deve ser o login do dia a dia.

Verificação: cada conta abre com o e-mail da empresa. Nada em produção mudou; não há o que reverter.

**Situação em 18/12/2026: contas criadas, todas vazias.**

| Serviço | O que existe | Falta |
|---|---|---|
| E-mail | Conta Google da empresa | Ligar a verificação em duas etapas |
| GitHub | Organização `monixing` (plano Free), criada pela conta pessoal do Luis, com o e-mail da empresa como contato | O Cauã aceitar o convite de dono, enviado em 18/12/2026; receber o repositório (passo 4) |
| Vercel | Conta no plano Hobby, time "Monixing", login pela conta Google da empresa | Receber o projeto (passo 3) |
| Supabase | Organização "Monixing" no plano Free, login por e-mail e senha, sem projeto | Receber o projeto (passo 2) |
| Groq | Conta e chave `monixing-site`, testada | Colocar na Vercel (passo 5) |
| brapi | Conta no plano gratuito e token, testado | Colocar na Vercel (passo 5) |

Senhas, chave e token estão no gerenciador de senhas do Luis, não no repositório. A conta na Anthropic não foi
criada: só é necessária se o Groq deixar de ser usado.

### Passo 2. Supabase: transferir o projeto (Cauã executa; Luis prepara)

É o passo mais delicado. Pela documentação, a transferência não copia dados: o projeto continua na mesma
infraestrutura e mantém o identificador (`<ref>`), a URL, as chaves `anon` e `service_role`, o segredo JWT, as
strings de conexão, os usuários, as sessões e os arquivos. Entre duas organizações Free não há indisponibilidade.

Pré-requisitos conferidos na documentação:

- Só um **Owner** da organização de origem transfere. O suporte do Supabase não faz isso por ninguém. Numa
  organização gerenciada pela Vercel, o papel de Owner vem do time da Vercel.
- A mesma conta precisa ter um papel na organização de destino (Owner, Administrator ou Developer).
- O projeto não pode ter conexão com o GitHub nem papéis restritos a um projeto.
- No plano Free, cada Owner ou Administrator do destino pode ter dois projetos Free ativos, contados por pessoa.
  Convide o Cauã como **Developer** para a conta dele não entrar nessa conta.

Execução:

1. Luis: na organização da empresa, convidar a conta do Supabase do Cauã como Developer. Cauã aceita.
   Se a conta dele só existir pelo acesso via Vercel, o painel mostrará o bloqueio ao tentar transferir
   **(confirmar na documentação)**.
2. Combinar uma janela e **não publicar nada na `main`** até o fim deste passo (ver o aviso abaixo).
3. Cauã: no painel do Supabase, abrir o projeto e transferir para a organização da empresa, seguindo
   "Transfer a project". O painel só libera o botão quando todos os requisitos passam.
4. A transferência remove do projeto da Vercel o recurso de armazenamento ligado a ele. Quem controla o projeto
   da Vercel nesse momento precisa garantir as quatro variáveis em **Settings → Environment Variables**
   (Production e Preview): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY` e `POSTGRES_URL_NON_POOLING`. Os valores são os mesmos de antes e ficam em
   Project Settings do Supabase. O caminho descrito na documentação é reinstalar a integração pela organização
   de destino (**Integrations → Install Vercel integration → Add new project connection**); colar as quatro
   variáveis à mão dá o mesmo resultado para este projeto.
5. Fazer um novo deploy e rodar a verificação padrão.

> **Aviso.** O deploy que já está no ar continua funcionando com as variáveis com que foi construído
> (a documentação da Vercel afirma isso para a desconexão de integrações). Mas um deploy **novo**, feito
> sem as quatro variáveis, não falha no build: publica o site sem login e sem banco, porque o código trata a
> ausência delas como "em configuração" e `scripts/migrate.mjs` pula as migrações. Por isso o congelamento da `main`.

Verificação: verificação padrão; em `/api/health`, `database: true`; no log do build, `[migrate] ok:` para os
seis arquivos.

Como voltar: a documentação diz que a transferência não tem "desfazer". Dá para transferir de volta, mas a
entrada em organização gerenciada pela Vercel tem informação contraditória na própria documentação
**(confirmar na documentação)**. Trate como passo sem volta: se o site quebrar, promova o deploy anotado no
passo 0 e corrija as variáveis.

Depois da transferência, no painel (Luis): conferir **Authentication → URL Configuration**, os modelos de e-mail
(a documentação avisa que podem voltar ao padrão em transferências para o plano Free) e ligar
"Allow manual linking". A proteção contra senhas vazadas não está disponível no plano Free.

**Se a transferência for bloqueada**, o plano B é criar um projeto novo e migrar: novo `<ref>` e novas chaves,
exportar e importar usuários, perfis, espaços, inscritos e fotos, reescrever as URLs de foto gravadas em
`profiles.avatar_url`, atualizar os endereços de retorno no Google e na Apple, e todas as sessões caem. Só
siga por aí depois de esgotar a transferência.

### Passo 3. Vercel: transferir o projeto (Cauã inicia; Luis aceita)

Conferido na documentação: a transferência não derruba o site e leva deploys, variáveis de ambiente, domínios
e apelidos, nome do projeto, ligação com o repositório Git e agendamentos (cron). **Não** leva integrações,
registros de log nem o uso acumulado.

1. Há dois caminhos:
   - **Painel** (Settings → General → Transfer Project): exige que a mesma pessoa seja dona do time de origem
     e membro do time de destino. Serve se o Luis puder incluir a conta do Cauã no time da empresa.
   - **Entre contas de donos diferentes**: o time de origem cria um pedido de transferência pela API
     (`POST /projects/{idOrName}/transfer-request`), recebe um código válido por 24 horas e o destino aceita
     abrindo `https://vercel.com/claim-deployment?code=<código>`. Ver a referência da API antes de executar.
2. Se o time de destino já tiver um projeto com o mesmo nome, é preciso escolher outro. O nome define o
   endereço `.vercel.app` **(confirmar na documentação se o apelido atual acompanha o projeto neste caso)**.
3. Luis: no projeto já transferido, conferir as variáveis de ambiente uma a uma contra o `.env.example` e a
   aba Cron Jobs.

Verificação: verificação padrão; um deploy novo a partir da `main` conclui; no dia útil seguinte, a edição da
newsletter aparece às 06:13 (horário de Brasília).

Como voltar: transferir o projeto de volta pelo mesmo caminho.

### Passo 4. GitHub: organização e novo nome (Cauã transfere)

Conferido na documentação: ao transferir, os forks continuam ligados ao repositório, os endereços antigos são
redirecionados e quem transfere precisa de permissão para criar repositórios na organização de destino. A
organização não pode ter um repositório com o mesmo nome nem um fork da mesma rede: o Luis **não** deve mover
o fork dele para a organização antes.

1. Luis: convidar o Cauã para a organização com permissão para criar repositórios.
2. Cauã: no repositório, **Settings → Danger Zone → Transfer**, para a organização.
3. Renomear o repositório (hoje `AiAgentDevelopment`, nome que não descreve o produto) e ajustar a descrição.
4. Proteger a `main` (exigir pull request) e decidir a visibilidade (ver a seção 5).
5. Na Vercel, conferir a ligação do projeto com o repositório no novo endereço e instalar o aplicativo da
   Vercel na organização, se pedir **(confirmar na documentação)**.

Verificação: um commit de teste numa branch gera deploy de preview; `git fetch` funciona no endereço novo.

Como voltar: transferir o repositório de volta.

### Passo 5. Chaves novas, da empresa (Luis)

Feito depois do passo 3 para que as chaves da empresa só existam no time da empresa.

1. Gerar chave no Groq, token na brapi e, se for usar, chave na Anthropic (com limite de gasto).
2. Na Vercel, trocar `GROQ_API_KEY`, `BRAPI_TOKEN` e `ANTHROPIC_API_KEY`; gerar um `CRON_SECRET` novo; criar
   `NEWSLETTER_UNSUBSCRIBE_SECRET` antes de qualquer envio de e-mail.
3. Fazer um novo deploy.

Verificação: uma pergunta ao FinAgent em `/agente` responde; `/investimentos` lista ativos; a newsletter do
dia seguinte é gerada.

Como voltar: promover o deploy anterior, que guarda as chaves antigas. Por isso o Cauã só revoga as chaves
dele no passo 8.

### Passo 6. Login com Google (e Apple, se existir)

Só se `loginProviders.google` estiver `true` no `/api/health`.

**Situação em 18/12/2026:** o `/api/health` de produção responde `google: false` e `apple: false`. Não há nada
a migrar neste passo; ele só volta a valer se um dos dois logins for ligado antes do fim da migração.

- **Caminho A:** o Cauã inclui a conta Google da empresa como proprietária do projeto no Google Cloud e depois
  sai. Client ID e segredo não mudam, e nada muda no Supabase **(confirmar na documentação)**.
- **Caminho B:** o Luis cria projeto e cliente OAuth novos com a conta da empresa, usando o mesmo endereço de
  retorno (`https://<ref>.supabase.co/auth/v1/callback`, que não mudou), e troca Client ID e segredo em
  **Authentication → Sign In / Providers → Google**. Passo a passo em `supabase/README.md`.
- Nos dois, trocar o e-mail de suporte da tela de consentimento para `<email-da-empresa>`.

Verificação: entrar com Google numa conta que já existia e cair na mesma conta do site.

Como voltar: recolocar Client ID e segredo antigos no Supabase.

**Apple:** se `loginProviders.apple` estiver `true`, não mexa antes de ler a documentação da Apple sobre
transferência entre times: o identificador do usuário depende do time, e trocar de conta pode desligar as
pessoas das contas delas **(confirmar na documentação)**.

### Passo 7. Identidade pública (Luis)

1. Preencher na Vercel as variáveis `NEXT_PUBLIC_LEGAL_*` com os dados reais (o e-mail passa a ser
   `<email-da-empresa>`) e fazer um novo deploy: elas entram no build.
2. Quando houver domínio: adicionar na Vercel, apontar o DNS, definir `NEXT_PUBLIC_SITE_URL`, incluir o
   domínio no Supabase (Site URL e Redirect URLs, mantendo o endereço antigo durante a troca) e na tela de
   consentimento do Google.
3. No Supabase, configurar SMTP próprio com remetente da empresa.

Verificação: rodapé, Privacidade e Termos sem "(a informar)"; e-mail de confirmação chega com o remetente novo.

### Passo 8. Desligar o que ficou para trás (Cauã)

Só depois de uma semana com tudo verificado:

1. Revogar as chaves antigas de Groq, brapi e Anthropic.
2. **Só depois de confirmar que o projeto do Supabase já está na organização da empresa**, desinstalar a
   integração do Supabase na Vercel antiga. A documentação avisa: desinstalar apaga todo projeto que ainda
   estiver na organização gerenciada pela Vercel.
3. Apagar o cliente OAuth antigo (se foi recriado) e sair dos times e organizações da empresa onde não
   deva ficar como dono.

## 3. Lista para o Cauã

Tudo que só o dono atual consegue fazer, na ordem. Cada item leva poucos minutos.

**Situação em 18/12/2026:** a lista foi enviada ao Cauã por e-mail, com o e-mail da empresa em cópia. Ainda sem
resposta. O `/api/health` é público e foi conferido pelo Luis, o que respondeu três das perguntas.

**Responder antes de começar**

- [x] Abrir `/api/health` no site e enviar a resposta. Conferido em 18/12/2026: `ok: true`, `publicKeys`,
      `serverKey` e `database` verdadeiros, quatro tabelas e `avatarStorage` verdadeiros,
      `loginProviders`: e-mail ligado, Google e Apple desligados.
- [ ] A Vercel está em conta pessoal (Hobby) ou em time pago?
- [ ] O banco foi criado pela aba Storage da Vercel ou direto em supabase.com?
- [ ] Com que e-mail o Cauã entra no painel do Supabase? É o que falta para o convite do passo 2.
- [ ] A qual repositório do GitHub o projeto da Vercel está ligado?
- [x] Login com Google está ativo? Não (ver o `/api/health` acima).
- [x] Login com Apple está ativo? Não (ver o `/api/health` acima).
- [ ] Quais chaves estão configuradas na Vercel (Groq, Anthropic, brapi)? Não envie os valores.
- [ ] Há alguma configuração feita só no painel do Supabase (modelos de e-mail, SMTP, URLs)?

**Executar**

- [ ] Aceitar o convite para a organização do Supabase da empresa.
- [ ] Transferir o projeto do Supabase para a organização da empresa (passo 2).
- [ ] Conferir ou recolocar as quatro variáveis do Supabase no projeto da Vercel e fazer um deploy (passo 2).
- [ ] Transferir o projeto da Vercel para o time da empresa, ou criar o pedido de transferência e enviar o
      código, que vale 24 horas (passo 3).
- [ ] Aceitar o convite da organização no GitHub e transferir o repositório (passo 4).
- [x] Incluir a conta Google da empresa como proprietária do projeto no Google Cloud (passo 6). Não se aplica:
      o login com Google está desligado.
- [ ] Depois de tudo verificado: revogar as chaves antigas e desinstalar a integração antiga, nessa ordem
      e com o cuidado do passo 8.

## 4. O que muda no repositório

| Quando | Mudança |
|---|---|
| Já feito nesta branch | `.env.example` lista todas as variáveis que o código lê; `supabase/README.md` usa `<ref>` no lugar do identificador do projeto; o User-Agent de `lib/market.ts` passa a usar `SITE_URL` em vez do endereço fixo |
| Passo 2 | Nenhuma, se a transferência funcionar. No plano B: reescrever as URLs de foto gravadas no banco |
| Passo 4 | Atualizar os remotos locais (`git remote set-url`) e qualquer link para o repositório |
| Passo 5 | Nenhuma: só variáveis na Vercel |
| Passo 7 | Nenhuma: `NEXT_PUBLIC_SITE_URL` e `NEXT_PUBLIC_LEGAL_*` são variáveis |
| Fora desta branch | As páginas de Privacidade e Termos citam só a Anthropic como operadora de IA, mas o provedor principal é o Groq: corrigir com revisão jurídica. O `README.md` ainda descreve inscrições em arquivo e não cita o Supabase |

## 5. Decisões em aberto

1. **Domínio.** Qual, e em que registrador. Enquanto não houver, o endereço público é o `.vercel.app`.
2. **E-mail.** Começar com uma conta gratuita resolve a posse das contas; com domínio, vale migrar para um
   endereço próprio e deixar o gratuito como recuperação.
3. **GitHub.** Nome da organização e do repositório. O repositório é público e não tem licença: decidir
   entre torná-lo privado ou publicar uma licença.
4. **Login com Apple.** Resolvido em 18/12/2026: está desligado em produção, assim como o do Google.
5. **Planos.** Conferir se o plano gratuito da Vercel permite uso comercial e se o plano Free do Supabase
   atende (pausa por inatividade, sem backups) **(confirmar na documentação)**. A conta da empresa na Vercel
   foi aberta no Hobby, que é individual: para ter uma segunda pessoa com acesso (decisão 6) é preciso o plano
   pago ou compartilhar o login da empresa.
6. **Quem é dono de quê.** Em cada serviço, a conta da empresa como dona e ao menos uma segunda pessoa com
   acesso de administração, para ninguém ficar trancado para fora.
7. **Responsável legal.** Com a mudança de titularidade, quem aparece como controlador dos dados nas páginas
   legais (`NEXT_PUBLIC_LEGAL_*`).

## Fontes consultadas em 18/12/2026

- Supabase, requisitos de transferência: https://supabase.com/docs/guides/platform/project-transfer/requirements
- Supabase, o que muda depois da transferência: https://supabase.com/docs/guides/platform/project-transfer/what-changes
- Supabase, projeto gerenciado pela Vercel: https://supabase.com/docs/guides/platform/project-transfer/vercel-marketplace
- Supabase, passos da transferência: https://supabase.com/docs/guides/platform/project-transfer
- Vercel, transferência de projeto: https://vercel.com/docs/projects/transferring-projects
- Vercel, transferência de integração: https://vercel.com/docs/integrations/install-an-integration/transferring-an-integration
- Vercel, pedido de transferência pela API: https://vercel.com/docs/rest-api/projects/create-project-transfer-request
- GitHub, transferência de repositório: https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository

Não conferidos em documentação oficial (conhecimento geral): reemissão de chaves no Groq, na brapi e na
Anthropic; troca de proprietário no Google Cloud; transferência do login com Apple; regras de uso comercial e
limites dos planos gratuitos.
