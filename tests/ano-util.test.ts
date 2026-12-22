import { test } from "node:test";
import assert from "node:assert/strict";
import { aniversarioPoupanca, eixoDiasUteis, fatorCdi, fatorCotacao, fatorPoupanca, nivelDePrecos, valoresDaFaixa, simbolosDoDia } from "../lib/ano-util";
import { businessDaysBetween } from "../lib/calendar";

const perto = (a: number, b: number, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);

test("eixo: partida mais 252 dias úteis, sem fim de semana nem feriado", () => {
  const d = eixoDiasUteis("2026-12-21");
  assert.equal(d.length, 253);
  assert.equal(d.at(-1), "2026-12-21");
  assert.equal(businessDaysBetween(d[0], "2026-12-21"), 252);
  assert.ok(!d.includes("2026-11-20") && !d.includes("2026-12-20"));
});

test("CDI: a taxa do dia rende até o próximo dia útil e buraco na série invalida", () => {
  const dias = ["2026-12-17", "2026-12-18", "2026-12-21"];
  const t = new Map([["2026-12-17", 0.05], ["2026-12-18", 0.05]]);
  const f = fatorCdi(dias, t)!;
  perto(f[2], 1.0005 ** 2);
  assert.equal(fatorCdi(dias, new Map([["2026-12-17", 0.05]])), null);
});

test("preços: o mês inteiro acumula exatamente o IPCA publicado; mês sem dado fica parado", () => {
  const dias = eixoDiasUteis("2026-12-21", 40);
  const r = nivelDePrecos(dias, new Map([["2026-10", 0.14], ["2026-11", 0.36]]))!;
  assert.equal(r.ate, "11/2026");
  const fimOut = dias.findLastIndex((d) => d.startsWith("2026-10")), fimNov = dias.findLastIndex((d) => d.startsWith("2026-11"));
  perto(r.valores[fimNov] / r.valores[fimOut], 1.0036);
  assert.equal(r.valores.at(-1), r.valores[fimNov]); // dezembro ainda não saiu
  assert.equal(nivelDePrecos(dias, new Map()), null);
});

test("poupança: só anda no aniversário e dias 29 a 31 viram dia 1º", () => {
  assert.equal(aniversarioPoupanca("2026-01-30"), "2026-02-01");
  assert.equal(aniversarioPoupanca("2026-01-28"), "2026-01-28");
  const dias = ["2026-10-15", "2026-11-13", "2026-11-16", "2026-12-15"];
  const f = fatorPoupanca(dias, new Map([["2026-10-15", 0.67], ["2026-11-15", 0.66]]))!;
  assert.equal(f[1], 1);
  perto(f[2], 1.0067);
  perto(f[3], 1.0067 * 1.0066);
  assert.equal(fatorPoupanca(dias, new Map([["2026-10-15", 0.67]])), null);
});

test("cotação: repete o último preço conhecido e recusa série velha ou que não cobre a partida", () => {
  const dias = ["2026-12-17", "2026-12-18", "2026-12-21"];
  assert.deepEqual(fatorCotacao(dias, [{ dia: "2026-12-17", v: 5 }, { dia: "2026-12-21", v: 6 }]), [1, 1, 1.2]);
  assert.equal(fatorCotacao(dias, [{ dia: "2026-12-18", v: 5 }]), null);
  assert.equal(fatorCotacao(dias, [{ dia: "2026-12-01", v: 5 }]), null);
});

test("descontar a inflação: o dinheiro parado fica reto no nominal e cai no real", () => {
  const f = { id: "parado" as const, nome: "Parado", valores: [1, 1], fonte: "" };
  assert.deepEqual(valoresDaFaixa(f, [1, 1.05], false), [1, 1]);
  perto(valoresDaFaixa(f, [1, 1.05], true)![1], 1 / 1.05);
  assert.equal(valoresDaFaixa(f, null, true), null);
});

test("símbolo do dia: retorno real na janela, null sem IPCA e por destino sem dado", () => {
  const dias = Array.from({ length: 5 }, (_, i) => `2026-03-0${i + 2}`);
  const faixas = [
    { id: "cdi" as const, nome: "CDI", valores: [1, 1.01, 1.02, 1.03, 1.04], fonte: "" },
    { id: "bolsa" as const, nome: "Bolsa", valores: null, fonte: "" },
    { id: "parado" as const, nome: "Parado", valores: [1, 1, 1, 1, 1], fonte: "" },
  ];
  const ano = { dias, precos: [1, 1, 1.02, 1.02, 1.04], precosAte: "03/2026", faixas, atualizadoEm: "" };
  const s = simbolosDoDia(ano, 2, 2)!;
  assert.deepEqual(s.map((x) => x.dia), ["2026-03-05", "2026-03-06"]);
  assert.equal(s[1].mov.bolsa, null);
  assert.ok(Math.abs(s[1].mov.parado! - (1.02 / 1.04 - 1)) < 1e-9);
  assert.ok(Math.abs(s[1].mov.cdi! - ((1.04 / 1.04) / (1.02 / 1.02) - 1)) < 1e-9);
  assert.equal(simbolosDoDia({ ...ano, precos: null }), null);
});
