import { test } from "node:test";
import assert from "node:assert/strict";
import { scheduleOf, simulateCouponBond } from "../lib/coupon-bonds";

// Antes da validação, data vazia ou fora do formato deixava a contagem dos cupons semestrais em laço infinito
// (a comparação de texto com "NaN-NaN-NaN" nunca chegava a `start`) e travava a aba do navegador.
test("cupons: data vazia ou inválida devolve agenda vazia em vez de travar", () => {
  const bad: Array<[string, string]> = [
    ["2035-05-15", ""], ["", "2026-12-17"], ["NaN-05-15", "2026-12-17"], ["15/05/2035", "2026-12-17"],
    ["2035-5-15", "2026-12-17"], ["2035-13-45", "2026-12-17"], ["2035-05-15", "hoje"],
  ];
  for (const [maturity, start] of bad) {
    for (const kind of ["NTN-B", "NTN-F", "RENDA", "EDUCA"] as const) {
      assert.deepEqual(scheduleOf(kind, maturity, start), [], `${kind} ${JSON.stringify([maturity, start])}`);
    }
  }
  assert.equal(simulateCouponBond({ kind: "NTN-B", start: "", maturity: "2035-05-15", amount: 10000, rate: 0.075, ipca: 0.045, reinvest: null }), null);
});

test("cupons: datas válidas seguem iguais", () => {
  assert.equal(scheduleOf("NTN-B", "2035-05-15", "2026-12-17").length, 17);
  assert.equal(scheduleOf("RENDA", "2084-12-15", "2026-12-17").length, 240);
  assert.deepEqual(scheduleOf("NTN-F", "2027-01-01", "2026-12-17"), ["2027-01-01"]);
  assert.deepEqual(scheduleOf("NTN-F", "2026-01-01", "2026-12-17"), []); // já vencido
});
