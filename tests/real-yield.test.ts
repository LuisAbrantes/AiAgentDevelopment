import assert from "node:assert/strict";
import test from "node:test";
import { compoundInterest } from "../lib/finance";
import { coinRadii, PRODUTOS, splitYield } from "../lib/real-yield";

const near = (a: number, b: number, eps = 0.005) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);
const rates = { cdi: 0.1365, ipca: 0.0482, poupanca: 0.0817, lciTax: 0 };

test("CDB de 100% do CDI por 1 ano: bruto, IR, inflação e real somam o rendimento", () => {
  const r = splitYield({ amount: 1000, days: 365, product: "cdb100", rates })!;
  near(r.gross, 136.5);
  near(r.tax, 23.89); // 17,5% de 136,50
  near(r.real, 61.45); // 1.112,61 / 1,0482 - 1.000
  near(r.tax + r.inflation + r.real, r.gross, 1e-9);
  near(r.share.tax + r.share.inflation + r.share.real, 1, 1e-9);
});

test("bate com compoundInterest, usado no resto do site", () => {
  const r = splitYield({ amount: 10_000, days: 365, product: "cdb100", rates })!;
  const c = compoundInterest({ initial: 10_000, monthly: 0, annualRate: rates.cdi, months: 12, annualInflation: rates.ipca });
  near(r.gross, c.grossProfit, 0.01);
  near(r.tax, c.tax, 0.01);
  near(r.real, c.realNetValue! - 10_000, 0.01);
});

test("LCI isenta não tem fatia de imposto; emitida a partir de 2027 paga 5%", () => {
  const antiga = splitYield({ amount: 1000, days: 365, product: "lci90", rates })!;
  const nova = splitYield({ amount: 1000, days: 365, product: "lci90", rates: { ...rates, lciTax: 0.05 } })!;
  assert.equal(antiga.tax, 0);
  near(nova.tax, nova.gross * 0.05, 1e-9);
  assert.ok(nova.real < antiga.real);
});

test("poupança rende pela taxa própria e é isenta", () => {
  const r = splitYield({ amount: 1000, days: 365, product: "poupanca", rates })!;
  near(r.gross, 81.7);
  assert.equal(r.tax, 0);
});

test("inflação maior que o rendimento: real negativo, fatias continuam entre 0 e 1", () => {
  const r = splitYield({ amount: 1000, days: 365, product: "poupanca", rates: { ...rates, ipca: 0.2 } })!;
  assert.ok(r.real < 0);
  assert.equal(r.share.real, 0);
  near(r.share.tax + r.share.inflation, 1, 1e-9);
});

test("sem a taxa da fonte não há conta (nunca estimar)", () => {
  assert.equal(splitYield({ amount: 1000, days: 365, product: "cdb100", rates: { ...rates, cdi: null } }), null);
  assert.equal(splitYield({ amount: 1000, days: 365, product: "cdb100", rates: { ...rates, ipca: null } }), null);
  assert.equal(splitYield({ amount: 1000, days: 365, product: "poupanca", rates: { ...rates, poupanca: null } }), null);
});

test("raios da moeda: a área de cada peça é a fatia dela", () => {
  const { r1, r2 } = coinRadii({ tax: 0.175, inflation: 0.375, real: 0.45 });
  near(r1 * r1, 0.45, 1e-9);
  near(1 - r2 * r2, 0.175, 1e-9);
});

test("todo produto da página tem nome e cálculo", () => {
  for (const p of PRODUTOS) assert.ok(splitYield({ amount: 1000, days: 365, product: p.id, rates }), p.nome);
});
