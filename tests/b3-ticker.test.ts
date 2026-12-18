import { test } from "node:test";
import assert from "node:assert/strict";
import { isB3Ticker } from "../lib/b3-ticker";
import { yahooSymbol } from "../lib/market";

test("código da B3: raiz com dígito também vale (B3SA3, BDRs, ETFs)", () => {
  for (const t of ["PETR4", "VALE3", "HGLG11", "TAEE11", "B3SA3", "M1TA34", "A1MD34", "B5P211"]) assert.ok(isB3Ticker(t), t);
});

test("código da B3: rejeita o que não tem o formato", () => {
  for (const t of ["", "PETR", "petr4", "12345", "123456", "ABCDE12", "PETR4F", "PETR4.SA", "PETR 4", "^BVSP", "USDBRL=X", "AAPL", "BTC-USD", "ES=F", "PETR4;DROP"]) {
    assert.ok(!isB3Ticker(t), t);
    assert.ok(!isB3Ticker(t, { balcao: true }), `${t} (balcão)`);
  }
});

test("código da B3: o B final (balcão organizado) só vale quando pedido", () => {
  assert.ok(!isB3Ticker("ABCD11B"));
  assert.ok(isB3Ticker("ABCD11B", { balcao: true }));
  assert.ok(isB3Ticker("HGLG11", { balcao: true }));
  assert.ok(!isB3Ticker("ABCD11BB", { balcao: true }));
});

test("símbolo do Yahoo: todo código da B3 ganha .SA; índices, moedas, futuros e cripto passam direto", () => {
  assert.equal(yahooSymbol("PETR4"), "PETR4.SA");
  assert.equal(yahooSymbol("HGLG11"), "HGLG11.SA");
  assert.equal(yahooSymbol("B3SA3"), "B3SA3.SA"); // antes saía "B3SA3", que o Yahoo não conhece: sem cotação ao vivo
  assert.equal(yahooSymbol("M1TA34"), "M1TA34.SA");
  assert.equal(yahooSymbol("B5P211"), "B5P211.SA");
  for (const s of ["^BVSP", "USDBRL=X", "EURBRL=X", "BRL=X", "AAPL", "BTC-USD", "ES=F"]) assert.equal(yahooSymbol(s), s, s);
});
