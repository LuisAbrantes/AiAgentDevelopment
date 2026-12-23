import { test } from "node:test";
import assert from "node:assert/strict";
import { assumesNewIssue, fixedTaxRate, mergeHoldings, netAnnual, registerHoldings, reinvestOptions, type Holding } from "../lib/wallet";

const CDI = 0.1365, IPCA = 0.0482;
const lci = (p: Partial<Holding> = {}): Holding => ({ id: "a", kind: "lci", name: "LCI Banco X", indexer: "cdi", rate: 95, value: 10_000, ...p });
const pct = (v: number) => (v * 100).toFixed(2);

test("LCI já salva, sem nenhuma data, continua isenta (12,93% líquido, e não 12,28%)", () => {
  assert.equal(fixedTaxRate(lci()), 0);
  assert.equal(pct(netAnnual(lci(), 365, CDI, IPCA)), "12.93");
  assert.equal(assumesNewIssue(lci()), false);
});

test("sem data de compra, vale a data do cadastro: até 31/12/2026 isenta, de 1º/01/2027 em diante 5%", () => {
  for (const kind of ["lci", "lca", "cri", "cra"] as const) {
    assert.equal(fixedTaxRate(lci({ kind, addedAt: "2026-12-31" })), 0, kind);
    assert.equal(fixedTaxRate(lci({ kind, addedAt: "2027-01-01" })), 0.05, kind);
  }
  assert.equal(pct(netAnnual(lci({ addedAt: "2027-01-01" }), 365, CDI, IPCA)), "12.28");
});

test("os 5% sem data de compra são uma suposição, e a tela precisa saber disso", () => {
  assert.equal(assumesNewIssue(lci({ addedAt: "2027-01-01" })), true);
  assert.equal(assumesNewIssue(lci({ addedAt: "2027-01-01", buyDate: "2027-01-01" })), false);
  assert.equal(assumesNewIssue(lci({ addedAt: "2026-12-31" })), false);
  assert.equal(assumesNewIssue(lci({ kind: "cdb", addedAt: "2027-01-01" })), false);
});

test("a data de compra informada decide, qualquer que seja a data do cadastro", () => {
  assert.equal(fixedTaxRate(lci({ buyDate: "2026-12-31", addedAt: "2027-03-01" })), 0);
  assert.equal(fixedTaxRate(lci({ buyDate: "2027-01-01", addedAt: "2027-03-01" })), 0.05);
  assert.equal(fixedTaxRate(lci({ buyDate: "2027-01-01" })), 0.05);
});

test("CDB, poupança e debêntures não mudam com a data do cadastro", () => {
  for (const addedAt of ["2026-12-31", "2027-01-01", undefined]) {
    assert.equal(fixedTaxRate(lci({ kind: "cdb", addedAt })), null);
    assert.equal(fixedTaxRate(lci({ kind: "debenture", addedAt })), null);
    assert.equal(fixedTaxRate(lci({ kind: "debenture", incentivada: true, addedAt })), 0);
    assert.equal(fixedTaxRate(lci({ kind: "poupanca", addedAt })), 0);
  }
});

test("cadastrar guarda o dia em Brasília; reimportar não transforma título antigo em novo", () => {
  const virada = new Date("2027-01-01T01:30:00Z"); // 31/12/2026, 22h30 em Brasília
  assert.equal(registerHoldings([lci()], virada)[0].addedAt, "2026-12-31");
  const jan = new Date("2027-01-15T15:00:00Z");
  const { list } = mergeHoldings([lci(), lci({ id: "b", name: "LCI Banco Y", addedAt: "2026-11-10" })],
    [lci({ id: "c" }), lci({ id: "d", name: "LCI Banco Y" }), lci({ id: "e", name: "LCI Banco Z" })], jan);
  assert.deepEqual(list.map((h) => [h.name, fixedTaxRate(h)]), [["LCI Banco X", 0], ["LCI Banco Y", 0], ["LCI Banco Z", 0.05]]);
});

test("reinvestir continua sendo título novo: quem vence em 2027 vê os 5%, mesmo com a posição atual isenta", () => {
  const same = (maturity: string) => reinvestOptions(lci({ maturity }), 365, [], CDI, IPCA, new Date("2026-12-23T15:00:00Z")).find((o) => o.id === "same")!;
  assert.equal(pct(same("2027-01-20").net), "12.28");
  assert.equal(pct(same("2026-12-30").net), "12.93");
});
