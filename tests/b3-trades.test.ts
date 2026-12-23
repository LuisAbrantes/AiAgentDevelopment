import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeTrades, readTrades, tradesNotice, type Holding } from "../lib/wallet";

const NEG = ["Data do Negócio", "Tipo de Movimentação", "Mercado", "Prazo/Vencimento", "Instituição", "Código de Negociação", "Quantidade", "Preço", "Valor"];
const neg = (date: unknown, type: string, code: string, qty: number, price: number) => [date, type, "Mercado à Vista", "-", "CORRETORA X", code, qty, price, qty * price];
const MOV = ["Entrada/Saída", "Data", "Movimentação", "Produto", "Instituição", "Quantidade", "Preço unitário", "Valor da Operação"];
const mov = (dir: string, date: string, type: string, product: string, qty: number, price: number | "-") => [dir, date, type, product, "CORRETORA X", qty, price, price === "-" ? "-" : qty * price];
const short = (r: ReturnType<typeof readTrades>) => r.list.map((h) => [h.name, h.qty, h.avgPrice]).sort();

const BUY1 = neg("05/01/2026", "Compra", "PETR4", 100, 30), BUY2 = neg("10/02/2026", "Compra", "PETR4", 100, 40), SELL = neg("15/03/2026", "Venda", "PETR4", 150, 50);

test("negociação: a carteira é a mesma em qualquer ordem de linhas (50 PETR4 a R$ 35,00)", () => {
  for (const rows of [[BUY1, BUY2, SELL], [SELL, BUY2, BUY1], [BUY2, SELL, BUY1]]) {
    const r = readTrades([NEG, ...rows]);
    assert.deepEqual(short(r), [["PETR4", 50, 35]]);
    assert.deepEqual([r.incomplete, r.undated], [[], false]);
  }
});

test("quem vendeu tudo não vê o ativo, nem com o extrato do mais novo para o mais antigo", () => {
  const all = neg("20/03/2026", "Venda", "PETR4", 100, 50);
  for (const rows of [[BUY1, all], [all, BUY1]]) assert.deepEqual(readTrades([NEG, ...rows]), { list: [], ops: 2, closed: ["PETR4"], incomplete: [], undated: false });
});

test("arquivo que não é extrato de operações não conta como lido", () => {
  assert.equal(readTrades([["Produto", "Quantidade"], ["PETR4", 100]]).ops, 0);
});

test("compra e venda no mesmo dia: a venda conta, mesmo listada antes", () => {
  const r = readTrades([NEG, neg("05/01/2026", "Venda", "VALE3", 40, 60), neg("05/01/2026", "Compra", "VALE3", 100, 50)]);
  assert.deepEqual([short(r), r.incomplete], [[["VALE3", 60, 50]], []]);
});

test("venda maior que as compras do extrato: sem posição negativa, e o código vai para a conferência", () => {
  const r = readTrades([NEG, neg("05/01/2026", "Venda", "ITUB4", 80, 30), neg("06/02/2026", "Compra", "ITUB4", 10, 35), BUY1]);
  assert.deepEqual(r.incomplete, ["ITUB4"]);
  assert.deepEqual(short(r), [["ITUB4", 10, 35], ["PETR4", 100, 30]]);
  assert.match(tradesNotice(r), /ITUB4/);
  assert.doesNotMatch(tradesNotice(r), /PETR4/);
});

test("sem data legível em alguma linha: mantém a ordem do arquivo e avisa", () => {
  const r = readTrades([NEG, BUY1, neg("sem data", "Compra", "PETR4", 100, 40), SELL]);
  assert.deepEqual([short(r), r.undated], [[["PETR4", 50, 35]], true]);
  assert.match(tradesNotice(r), /data/);
  const noCol = [NEG, BUY1, SELL].map((l) => l.slice(1));
  assert.equal(readTrades(noCol).undated, true);
  assert.equal(tradesNotice(readTrades([NEG, BUY1])), "");
});

test("datas do Excel (data ou número de série) ordenam igual às escritas", () => {
  const d = (r: unknown[], v: unknown) => [v, ...r.slice(1)];
  assert.deepEqual(short(readTrades([NEG, d(SELL, new Date(2026, 2, 15)), d(BUY2, new Date(2026, 1, 10)), d(BUY1, new Date(2026, 0, 5))])), [["PETR4", 50, 35]]);
  assert.deepEqual(short(readTrades([NEG, d(SELL, 46096), d(BUY2, 46063), d(BUY1, 46027)])), [["PETR4", 50, 35]]);
});

test("movimentação: desdobramento e bonificação entram sem custo; dividendos não mudam a quantidade", () => {
  const rows = [
    mov("Credito", "05/01/2026", "Transferência - Liquidação", "PETR4 - PETROBRAS PN", 100, 30),
    mov("Credito", "10/02/2026", "Desdobro", "PETR4 - PETROBRAS PN", 100, "-"),
    mov("Credito", "12/02/2026", "Dividendo", "PETR4 - PETROBRAS PN", 200, 1),
    mov("Debito", "10/02/2026", "Transferência - Liquidação", "PETR4 - PETROBRAS PN", 50, 16),
    mov("Credito", "15/03/2026", "Bonificação em Ativos", "PETR4 - PETROBRAS PN", 50, "-"),
  ];
  for (const l of [rows, [...rows].reverse()]) assert.deepEqual(short(readTrades([MOV, ...l])), [["PETR4", 200, 11.25]]);
});

test("transferência entre corretoras: a quantidade fica, e o preço médio vira desconhecido em vez de cair pela metade", () => {
  const rows = [
    mov("Credito", "05/01/2026", "Transferência - Liquidação", "PETR4 - PETROBRAS PN", 100, 30),
    mov("Credito", "10/02/2026", "Transferência", "PETR4 - PETROBRAS PN", 100, "-"),
    mov("Debito", "10/02/2026", "Transferência", "PETR4 - PETROBRAS PN", 100, "-"),
  ];
  for (const l of [rows, [...rows].reverse()]) assert.deepEqual(short(readTrades([MOV, ...l])), [["PETR4", 100, null]]);
});

const at = (r: unknown[], broker: string) => r.map((v) => (v === "CORRETORA X" ? broker : v));
const held = (p: Partial<Holding>): Holding => ({ id: "h", kind: "acao", name: "PETR4", qty: 100, ...p });
const after = (cur: Holding[], ...sheets: unknown[][][]) => mergeTrades(cur, readTrades(...sheets)).list.map((h) => [h.name, h.qty, h.avgPrice ?? null]);

test("reimportar o extrato atualiza a posição em vez de dobrar, com compras em duas corretoras e em qualquer ordem", () => {
  const rows = [at(BUY1, "ALFA"), at(BUY2, "BETA"), at(SELL, "ALFA")];
  for (const first of [rows, [...rows].reverse()]) for (const again of [rows, [...rows].reverse()]) {
    const cur = mergeTrades([], readTrades([NEG, ...first])).list;
    assert.deepEqual(after(cur, [NEG, ...again]), [["PETR4", 50, 35]]);
  }
  // posições salvas antes desta correção: com a corretora da primeira linha, a quantidade errada e o preço médio errado
  for (const broker of ["ALFA", "BETA"]) assert.deepEqual(after([held({ qty: 200, avgPrice: 30, broker })], [NEG, ...rows]), [["PETR4", 50, 35]]);
});

test("reimportar encontra o ativo mesmo depois de o site corrigir o tipo (TAEE11 é unit, não FII)", () => {
  const buy = neg("05/01/2026", "Compra", "TAEE11", 10, 35);
  assert.deepEqual(after([held({ name: "TAEE11", kind: "acao", qty: 5, broker: "CORRETORA X" })], [NEG, buy]), [["TAEE11", 10, 35]]);
});

test("quem já tem o ativo separado por corretora mantém as posições: o extrato só sabe o total", () => {
  const cur = [held({ broker: "ALFA" }), held({ id: "i", broker: "BETA", qty: 50 })];
  const r = mergeTrades(cur, readTrades([NEG, BUY1, BUY2]));
  assert.deepEqual([r.list, r.added, r.updated, r.kept], [cur, 0, 0, ["PETR4"]]);
});

test("extrato dividido em abas é somado junto; negociação e movimentação no mesmo arquivo não contam em dobro", () => {
  assert.deepEqual(short(readTrades([NEG, SELL], [NEG, BUY1, BUY2])), [["PETR4", 50, 35]]);
  const same = [MOV, mov("Credito", "05/01/2026", "Transferência - Liquidação", "PETR4 - PETROBRAS PN", 100, 30)];
  assert.deepEqual(short(readTrades(same, [NEG, BUY1])), [["PETR4", 100, 30]]);
});

test("ativo que o extrato mostra todo vendido é apontado, mas não apagado: pode haver compras de antes do período", () => {
  const r = readTrades([NEG, BUY1, neg("20/03/2026", "Venda", "PETR4", 100, 50), neg("20/03/2026", "Compra", "VALE3", 1, 50)]);
  assert.deepEqual(r.closed, ["PETR4"]);
  assert.match(tradesNotice(r, [held({})]), /PETR4/);
  assert.equal(tradesNotice(r, []), "");
});

test("extrato incompleto não sobrescreve a posição que a pessoa já tem", () => {
  const cur = [held({ name: "ITUB4", qty: 300, avgPrice: 28 })];
  const r = mergeTrades(cur, readTrades([NEG, neg("05/01/2026", "Venda", "ITUB4", 80, 30), neg("06/02/2026", "Compra", "ITUB4", 10, 35), BUY1]));
  assert.deepEqual([r.list.map((h) => [h.name, h.qty, h.avgPrice]), r.kept], [[["ITUB4", 300, 28], ["PETR4", 100, 30]], ["ITUB4"]]);
});
