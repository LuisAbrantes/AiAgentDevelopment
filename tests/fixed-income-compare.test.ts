/**
 * As duas implementações de compareFixedIncome recebem o mesmo cenário:
 *  - lib/finance.ts: usada pelo FinAgent (comparar_renda_fixa) e por /oportunidades; arredonda em centavos.
 *  - lib/tools.ts: usada pelas ferramentas da página; não arredonda.
 * Este arquivo mostra onde elas concordam e onde não (ver docs/MELHORIAS.md). Nenhuma foi escolhida como a certa.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import * as F from "../lib/finance";
import * as T from "../lib/tools";

const CDI = 0.1365, IPCA = 0.0482;

function both(amount: number, days: number, cdbPct: number, lciPct: number, lciTax = 0) {
  const tools = T.compareFixedIncome({ amount, days, cdi: CDI, cdbPct, lciPct, ipca: IPCA, lciTax });
  const finance = F.compareFixedIncome(amount, days, [
    { name: "CDB", kind: "pos_cdi", rate: cdbPct, taxExempt: false },
    { name: "LCI/LCA", kind: "pos_cdi", rate: lciPct, taxExempt: true, taxRate: lciTax || undefined },
  ], { cdi: CDI, ipca: IPCA });
  const cdb = finance.results.find((r) => r.name === "CDB")!, lci = finance.results.find((r) => r.name === "LCI/LCA")!;
  return { tools, finance, cdb, lci };
}

const AMOUNTS = [100, 500, 1000, 5000, 10000, 123456.78, 1e6, 1e7];
const DAYS = [1, 2, 5, 15, 29, 30, 31, 90, 180, 181, 360, 361, 365, 720, 721, 1095, 1825, 3650];
const PCTS = [[1, 0.9], [1.1, 0.95], [1.2, 0.85], [1.0, 0.8], [1.15, 0.92]] as const;

test("compareFixedIncome × 2: o rendimento líquido em reais bate até o centavo e o vencedor é o mesmo", () => {
  let n = 0;
  for (const amount of AMOUNTS) for (const days of DAYS) for (const [cdbPct, lciPct] of PCTS) for (const lciTax of [0, 0.05]) {
    const { tools, finance, cdb, lci } = both(amount, days, cdbPct, lciPct, lciTax);
    const where = `R$ ${amount}, ${days} dias, CDB ${cdbPct}, LCI ${lciPct}, IR LCI ${lciTax}`;
    // finance.ts arredonda bruto, IOF e IR em centavos; tools.ts não: a diferença nunca passa de 1 centavo
    assert.ok(Math.abs(cdb.netValue - amount - tools.cdb.net) <= 0.01 + 1e-9, `CDB ${where}`);
    assert.ok(Math.abs(lci.netValue - amount - tools.lci.net) <= 0.01 + 1e-9, `LCI ${where}`);
    // Empate em centavos em finance.ts não conta como divergência de vencedor
    if (cdb.netValue !== lci.netValue) assert.equal(finance.results[0].name, tools.winner, `vencedor ${where}`);
    n++;
  }
  assert.equal(n, AMOUNTS.length * DAYS.length * PCTS.length * 2);
});

test("compareFixedIncome × 2: a taxa líquida anualizada bate em valores e prazos usuais (≥ R$ 1.000 e ≥ 30 dias)", () => {
  for (const amount of AMOUNTS.filter((a) => a >= 1000)) for (const days of DAYS.filter((d) => d >= 30)) for (const [cdbPct, lciPct] of PCTS) {
    const { tools, cdb } = both(amount, days, cdbPct, lciPct);
    assert.ok(Math.abs(cdb.netAnnualRate - tools.cdb.netAnnual) < 0.0002, `R$ ${amount}, ${days} dias, CDB ${cdbPct}`); // < 0,02 p.p.
  }
});

test("compareFixedIncome × 2: DIVERGÊNCIA conhecida na taxa anualizada de valores pequenos em prazos curtos", () => {
  // finance.ts anualiza o valor já arredondado em centavos. Com R$ 100 por 2 dias a 110% do CDI o líquido é
  // R$ 0,0021: tools.ts anualiza isso (0,77% a.a.); finance.ts arredonda para R$ 0,01 e anualiza (1,84% a.a.).
  const a = both(100, 2, 1.1, 0.95);
  assert.ok(Math.abs(a.tools.cdb.netAnnual - 0.007667) < 1e-5);
  assert.ok(Math.abs(a.cdb.netAnnualRate - 0.018417) < 1e-5);
  // Com R$ 100 por 1 dia o líquido (R$ 0,0012) some no arredondamento: finance.ts mostra 0% a.a.
  const b = both(100, 1, 1.1, 0.95);
  assert.equal(b.cdb.netAnnualRate, 0);
  assert.ok(Math.abs(b.tools.cdb.netAnnual - 0.004373) < 1e-5);
  // Se este teste falhar porque as duas foram unificadas, ótimo: atualize docs/MELHORIAS.md e apague este bloco.
});

test("juros compostos: prejuízo não gera IR negativo", () => {
  // Taxa negativa (o FinAgent aceita de −50% a 200% a.a.): antes o "imposto" saía negativo e o líquido ficava MAIOR que o bruto
  const reg = F.compoundInterest({ initial: 10000, monthly: 0, annualRate: -0.1, months: 12 });
  assert.equal(reg.grossValue, 9000);
  assert.equal(reg.tax, 0);
  assert.equal(reg.netValue, reg.grossValue);
  const fixed = F.compoundInterest({ initial: 10000, monthly: 100, annualRate: -0.2, months: 24, tax: 0.15 });
  assert.equal(fixed.tax, 0);
  assert.equal(fixed.netValue, fixed.grossValue);
  assert.ok(fixed.netValue < fixed.invested);
  // Com ganho nada muda: R$ 10.000 a 12% a.a. por 12 meses (365 dias → 17,5%) paga R$ 210 de IR
  const gain = F.compoundInterest({ initial: 10000, monthly: 0, annualRate: 0.12, months: 12 });
  assert.ok(Math.abs(gain.tax - 210) < 0.005);
  assert.ok(Math.abs(gain.netValue - 10990) < 0.005);
});

test("fórmulas repetidas agora têm uma fonte só e continuam dando a fórmula fechada", () => {
  for (const r of [-0.5, -0.02, 0, 0.0001, 0.1365, 0.5, 2]) {
    assert.equal(T.toMonthly(r), Math.pow(1 + r, 1 / 12) - 1);
    assert.equal(T.toMonthly(r), F.annualToMonthly(r));
    assert.equal(T.toAnnual(r / 12), Math.pow(1 + r / 12, 12) - 1);
    assert.equal(T.toAnnual(r / 12), F.monthlyToAnnual(r / 12));
    assert.equal(T.breakeven(r, 0.0751), (1 + r) / 1.0751 - 1);
    assert.equal(T.breakeven(r, 0.0751), T.breakevenInflation(r, 0.0751));
  }
});
