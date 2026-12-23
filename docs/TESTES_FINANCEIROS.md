# Testes financeiros

Rodar: `npm test` (Node test runner + tsx). Arquivos: `tests/*.test.ts`. Resultado em 17/12/2026: **36 testes, 36 aprovados, 0 reprovados**.

| Teste | Esperado | Obtido |
|---|---|---|
| 01 Juros compostos | R$ 17.623,42 | 17.623,4168 |
| 02 CDB 100% CDI | bruto 1.365,00; líquido 1.126,125 | 1.365,00; 1.126,125 |
| 03 CDB 110% CDI, 504 du | 13.251,03 / 12.763,38 | 13.251,03 / 12.763,38 |
| 04 Equivalência LCI 90% | ≈107,83% | 107,8326%; reinserida, líquidos iguais (1e-6) |
| 05 Juro real | ≈8,52% | 8,519% |
| 06 Renda passiva | ≈950.264,26 | 950.264,26 |
| 07 Graham | 50,82 | 50,823 |
| 08 Bazin | 40,00 | 40,00 |
| 09 SAC / Price | 3.567,07 / 2.842,24 | 3.567,07 / 2.842,24 |
| 10 À vista × parcelado | VP 954,66; vantagem 4,66 | 954,664 / 4,664 |
| 11 Acumulado | −1% | −1% |
| 12 Marcação a mercado | −512,71 | −512,708 |
| 13 DCF | 14,55 | 14,550 |
| 14 Gestão | 850 | 850 |
| 15 Inflação implícita | ≈6,16% | 6,158% |

Adicionais aprovados: IR nas fronteiras, IOF (1/15/29/30/31 dias, NaN), ordem IOF→IR, prejuízo sem IR, 110% do CDI = 15,11%, taxa zero, taxa negativa, inflação negativa, NaN/infinito, aportes no início, valores extremos, equivalência com IOF e com IR de 5%, relógio das bolsas (B3 dez/jul, feriados, Thanksgiving, intervalos, Cinzas), Raio-X com CDI histórico, classificação de notícias.

Não cobertos ainda: datas reais com calendário de feriados no à vista × parcelado, resgates parciais, mudanças tributárias por data de emissão em fluxos longos, falhas de API simuladas (mock de rede).

## Ciclo de 17/12/2026 (11 testes novos)
- `calendar.test.ts`: feriados nacionais 2026 por regra (Carnaval 16–17/02, Sexta-feira Santa 03/04, Corpus Christi 04/06, Consciência Negra nacional só a partir de 2024, 24/12 não é feriado bancário); dias úteis início inclusivo/fim exclusivo; 31/01 + 1 mês = 28/02 ou 29/02; fator líquido com IOF do 25º dia (16%) e IR 22,5%; à vista × parcelado com datas (vencimento em domingo vai para segunda, saldo final, CDI de equilíbrio devolve VP = preço à vista, entrada e cashback).
- `coupon.test.ts`: cupons semestrais NTN-F 4,88088% e NTN-B 2,95630%; datas a partir do vencimento; Renda+ 240 e Educa+ 60 parcelas terminando no vencimento (Educa+ 2027 da vitrine: 15/01/2027 a 15/12/2031); soma dos custos dos lotes = valor aplicado; IR do 1º cupom.
- `montecarlo.test.ts`: Cholesky reconstrói a correlação e rejeita matriz inválida; sem volatilidade reproduz a conta determinística rebalanceada; 10.000 trajetórias com erro padrão < 0,6 p.p. e metade das trajetórias a menos de 2 p.p.
- `profile.test.ts`: 5.000 respostas aleatórias — pontuações em 0..100, classes e subclasses somam 100%, sem pesos negativos, sem cripto/exterior quando recusados, teto de renda variável respeitado. **Achou e corrigiu** um arredondamento que mostrava 25,1% de renda variável num teto de 25%.

## Ciclo de 18/12/2026 (19 testes novos)

Resultado em 18/12/2026: **59 testes, 59 aprovados, 0 reprovados**.

- `fixed-income-compare.test.ts`: as duas `compareFixedIncome` (`lib/finance.ts` e `lib/tools.ts`) dão o mesmo rendimento líquido em reais e o mesmo vencedor; a taxa anualizada bate em valores e prazos usuais e a divergência conhecida em valores pequenos de prazo curto fica registrada; juros compostos com prejuízo não geram IR negativo; as conversões de taxa têm uma fonte só.
- `coupon-dates.test.ts`: data vazia ou inválida devolve agenda de cupons vazia em vez de travar; datas válidas seguem iguais.
- `b3-ticker.test.ts`: código da B3 com dígito na raiz (B3SA3, BDRs, ETFs); formatos recusados; sufixo de balcão; símbolo do Yahoo.
- `safe-redirect.test.ts`: destino depois do login sempre dentro do site (barra invertida, TAB, quebra de linha e `//`).
- `migrations.test.ts`: tabelas esperadas existem, toda tabela pública tem RLS, e `/api/health` e `scripts/migrate.mjs` conferem todas. Não é teste financeiro; fica aqui por ser o único registro dos testes.

## Ciclo de 23/12/2026 (correções de chat, Gestão, carteira e dados no navegador)

- `wallet-ir5.test.ts`: LCI, LCA, CRI e CRA sem data da aplicação em 31/12/2026 e 01/01/2027; a data informada decide; CDB, poupança e debêntures não mudam; reimportar mantém o dia do cadastro; reinvestir em 2027 continua com 5%.
- `b3-trades.test.ts`: extrato de negociação e de movimentação dá a mesma carteira em qualquer ordem de linhas; venda total; compra e venda no mesmo dia; venda sem compra anterior; linha sem data; datas do Excel; desdobramento e bonificação; transferência entre corretoras.
- `chat-route.test.ts`: rota do chat com um provedor de IA falso, da 1ª à 60ª pergunta; resposta antiga longa encurtada; pergunta grande demais recusada com o motivo. Não é teste financeiro.
- `gestao-store.test.ts`: junção dos dados da Gestão entre navegador e conta, com banco e navegador em memória (`tests/fakes.ts`): envio depois do login, escolha entre versões, falha do banco, espaço apagado em outro lugar, edição durante o envio e separação entre contas. Não é teste financeiro.
- `browser-data.test.ts`: o que sai do navegador ao sair ou excluir a conta, envio do que faltava antes de sair, e falha se surgir uma chave `mx-*` sem classificação. Não é teste financeiro.
