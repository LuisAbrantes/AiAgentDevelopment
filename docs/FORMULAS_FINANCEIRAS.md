# Fórmulas financeiras (implementação única em `lib/finance.ts` e `lib/tools.ts`)

| Conceito | Fórmula | Função |
|---|---|---|
| Mensal equivalente | (1 + i_a)^(1/12) − 1 | `annualToMonthly`, `toMonthly` |
| Diária útil | (1 + i_a)^(1/252) − 1 | `dailyRate` |
| Anual equivalente | (1 + i_m)^12 − 1 | `monthlyToAnnual`, `toAnnual` |
| Real (Fisher) | (1 + nominal)/(1 + inflação) − 1 | `realRate` |
| IPCA+ nominal | (1 + IPCA)(1 + real) − 1 | `ipcaPlusNominal` |
| VF com aportes | VP(1+i)^n + PMT((1+i)^n − 1)/i (×(1+i) se no início) | `futureValue` |
| VP | VF/(1+i)^n | `presentValue` |
| Acumulado | Π(1 + r) − 1 | `accumulated` |
| CAGR | (VF/VP)^(1/anos) − 1 | `cagr` |
| % do CDI | (1 + d·%)^du − 1, d = (1+CDI)^(1/252) − 1 | `cdiGross`, `cdiPctAnnual` |
| Inverso | ((1 + bruto)^(1/du) − 1)/d | `cdiPctForGross`, `cdiPctFor` |
| Líquido | bruto − IOF(bruto) − IR(bruto − IOF) | `netYield` |
| IR nos juros compostos | Σ alíquota × max(0, lucro do aporte): prejuízo não gera IR | `compoundInterest` |
| Equivalência CDB×LCI | %CDB = cdiPctForGross(líquido_LCI/((1−IR)(1−IOF))) | `cdiEquivalence` |
| Price | PV·i/(1 − (1+i)^−n) | `amortize`, `pricePmt` |
| Graham | √(22,5·LPA·VPA), LPA e VPA > 0 | `graham` |
| Bazin | D/yield | `bazin` |
| Gordon | D0(1+g)/(k − g), k > g | `gordon` |
| DCF | Σ FCF_t/(1+r)^t + FCF_n(1+g)/(r−g)/(1+r)^n − dívida líquida | `dcf2` |
| Inflação implícita | (1+pré)/(1+real) − 1 | `breakevenInflation`, `breakeven` |

### O ano em dias úteis (`lib/ano-util.ts`)

| Conta | Fórmula | Função |
|---|---|---|
| CDI | Π(1 + CDI_dia); a taxa de um dia útil rende até o dia útil seguinte (SGS 12) | `fatorCdi` |
| Poupança | Π(1 + taxa do período), creditada só no aniversário mensal; dias 29 a 31 passam para o dia 1º (SGS 195) | `fatorPoupanca` |
| Bolsa e dólar | preço do dia / preço da partida; aceita no máximo 7 dias sem cotação | `fatorCotacao` |
| Nível de preços | (1 + IPCA_mês)^(1/dias úteis do mês) por dia útil; mês não publicado não anda, e mais de 2 meses sem publicação anula a série | `nivelDePrecos` |
| Valor real | fator / nível de preços | `valoresDaFaixa` |
| Símbolo do dia | valor real do dia / valor real de 21 dias úteis antes − 1 | `simbolosDoDia` |

Tudo antes de imposto, sem proventos nem custos. Série incompleta vira `null` e a tela mostra "indisponível".

## Antes × depois
- Equivalência: `LCI/(1−IR)` → solução exata pelos líquidos (109,1% → 107,83%).
- Oferta em % do CDI: `CDI × %` → capitalização diária (15,015% → 15,11%).
- Raio-X: CDI constante → CDI realizado mês a mês.
- Juros compostos com taxa negativa: IR negativo, com líquido maior que o bruto → prejuízo não gera IR (18/12/2026).
- Conversão de taxas e inflação implícita: fórmulas repetidas em `lib/tools.ts` → uma fonte só (`toMonthly`, `toAnnual` e
  `breakeven` apontam para `annualToMonthly`, `monthlyToAnnual` e `breakevenInflation`).
