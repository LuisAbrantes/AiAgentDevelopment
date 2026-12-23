import { test } from "node:test";
import assert from "node:assert/strict";
import { GESTAO_KEY, chooseSpace, editSpace, hasUnsent, openAccount, readStore, saveUnsent, visible } from "../lib/gestao-store";
import { emptyData, type WorkspaceData } from "../lib/pocket";
import { fakeCloud, fakeStorage, type Row } from "./fakes";

const ANA = "conta-ana", BIA = "conta-bia";
const T = (day: number) => Date.UTC(2026, 11, day, 12);
/** Dados reconhecíveis pelo valor da reserva. */
const BASE = emptyData("pessoal"); // os ids dos itens são sorteados: uma base só para comparar versões
const data = (reserve: number): WorkspaceData => ({ ...BASE, reserve });
const space = (reserve: number, day: number, extra: object = {}) => ({ name: "Meu bolso", data: data(reserve), savedAt: T(day), ...extra });
const local = (spaces: object, extra: object = {}) => ({ [GESTAO_KEY]: { v: 1, mode: "pessoal", spaces, ...extra } });
const row = (id: string, owner: string, reserve: number, day: number, mode = "pessoal"): Row =>
  ({ id, owner_id: owner, mode, name: "Meu bolso", data: data(reserve), updated_at: new Date(T(day)).toISOString() });
const reserves = (rows: Row[]) => rows.map((r) => [r.owner_id, r.mode, (r.data as WorkspaceData).reserve]).sort();

test("preenchi sem login e entrei em uma conta vazia: os dados sobem sozinhos", async () => {
  const kv = fakeStorage(local({ pessoal: space(500, 10) })), cloud = fakeCloud();
  const r = await openAccount(kv, cloud.sb, ANA);
  assert.equal(r.ok, true);
  assert.deepEqual(r.conflicts, {});
  assert.deepEqual(reserves(cloud.rows), [[ANA, "pessoal", 500]]);
  const s = readStore(kv)!;
  assert.equal(s.owner, ANA);
  assert.equal(s.spaces.pessoal!.pending, undefined);
  assert.equal(s.spaces.pessoal!.id, cloud.rows[0].id);
});

test("sem dono, e a conta já tem o mesmo modo: pergunta, e nada muda até a escolha", async () => {
  const kv = fakeStorage(local({ pessoal: space(500, 20) })), cloud = fakeCloud([row("a1", ANA, 900, 10)]);
  const r = await openAccount(kv, cloud.sb, ANA);
  assert.equal(r.conflicts.pessoal?.data.reserve, 900);
  assert.deepEqual(reserves(cloud.rows), [[ANA, "pessoal", 900]]);
  assert.equal(readStore(kv)!.spaces.pessoal!.data.reserve, 500);
  assert.equal(hasUnsent(kv, ANA), true);
  // recarregar a página pergunta de novo
  assert.equal((await openAccount(kv, cloud.sb, ANA)).conflicts.pessoal?.data.reserve, 900);
});

test("a escolha vale: ficar com a do navegador substitui a da conta; ficar com a da conta descarta a do navegador", async () => {
  for (const [keep, final] of [["local", 500], ["cloud", 900]] as const) {
    const kv = fakeStorage(local({ pessoal: space(500, 20) })), cloud = fakeCloud([row("a1", ANA, 900, 10)]);
    const { conflicts } = await openAccount(kv, cloud.sb, ANA);
    chooseSpace(kv, "pessoal", conflicts.pessoal!, keep);
    assert.equal(await saveUnsent(kv, cloud.sb, ANA), true);
    assert.deepEqual(reserves(cloud.rows), [[ANA, "pessoal", final]]);
    assert.equal(readStore(kv)!.spaces.pessoal!.data.reserve, final);
    assert.equal(hasUnsent(kv, ANA), false);
  }
});

test("as duas versões são iguais: não há o que perguntar", async () => {
  const kv = fakeStorage(local({ pessoal: space(500, 20) })), cloud = fakeCloud([row("a1", ANA, 500, 10)]);
  assert.deepEqual((await openAccount(kv, cloud.sb, ANA)).conflicts, {});
  assert.equal(cloud.rows.length, 1);
  assert.equal(hasUnsent(kv, ANA), false);
});

test("conflito em um modo não trava os outros", async () => {
  const kv = fakeStorage(local({ pessoal: space(500, 20), familia: space(70, 20) })), cloud = fakeCloud([row("a1", ANA, 900, 10)]);
  const r = await openAccount(kv, cloud.sb, ANA);
  assert.deepEqual(Object.keys(r.conflicts), ["pessoal"]);
  assert.deepEqual(reserves(cloud.rows), [[ANA, "familia", 70], [ANA, "pessoal", 900]]);
});

test("da mesma conta, com alteração que não subiu: envia na próxima visita, exista ou não a linha", async () => {
  for (const rows of [[row("a1", ANA, 900, 10)], []]) {
    const kv = fakeStorage(local({ pessoal: space(500, 20, { id: "a1", pending: true }) }, { owner: ANA })), cloud = fakeCloud(rows);
    assert.deepEqual((await openAccount(kv, cloud.sb, ANA)).conflicts, {});
    assert.deepEqual(reserves(cloud.rows), [[ANA, "pessoal", 500]]);
    assert.equal(hasUnsent(kv, ANA), false);
  }
});

test("alteração que não subiu, mas a conta mudou depois em outro aparelho: pergunta em vez de sobrescrever", async () => {
  const kv = fakeStorage(local({ pessoal: space(500, 10, { id: "a1", pending: true }) }, { owner: ANA })), cloud = fakeCloud([row("a1", ANA, 900, 20)]);
  assert.equal((await openAccount(kv, cloud.sb, ANA)).conflicts.pessoal?.data.reserve, 900);
  assert.deepEqual(reserves(cloud.rows), [[ANA, "pessoal", 900]]);
});

test("da mesma conta e sem pendência: vale a conta, e o que foi apagado em outro aparelho não volta", async () => {
  const kv = fakeStorage(local({ pessoal: space(500, 20, { id: "a1" }), familia: space(70, 20, { id: "a2" }) }, { owner: ANA }));
  const cloud = fakeCloud([row("a1", ANA, 900, 10)]);
  assert.deepEqual((await openAccount(kv, cloud.sb, ANA)).conflicts, {});
  const s = readStore(kv)!.spaces;
  assert.equal(s.pessoal!.data.reserve, 900);
  assert.equal(s.familia, undefined);
  assert.deepEqual(reserves(cloud.rows), [[ANA, "pessoal", 900]]);
});

test("registro de outra conta: a segunda pessoa não vê, e nada vai para a conta dela", async () => {
  const kv = fakeStorage(local({ pessoal: space(500, 20, { id: "a1", pending: true }), empresa: space(1, 20, { pending: true }) }, { owner: ANA }));
  assert.deepEqual(visible(readStore(kv), BIA), { store: { v: 1, mode: "pessoal", spaces: {} }, locked: false });
  const cloud = fakeCloud([row("a1", ANA, 900, 10), row("b1", BIA, 30, 5, "familia")]);
  await openAccount(kv, cloud.sb, BIA);
  assert.deepEqual(Object.keys(readStore(kv)!.spaces), ["familia"]);
  assert.deepEqual(reserves(cloud.rows), [[ANA, "pessoal", 900], [BIA, "familia", 30]]);
});

test("registro antigo, sem dono: se a linha é da conta, vale o mais recente; se não é, sai do navegador", async () => {
  const old = (day: number) => fakeStorage(local({ pessoal: space(500, day, { id: "a1" }) }));
  const newer = old(20), c1 = fakeCloud([row("a1", ANA, 900, 10)]);
  await openAccount(newer, c1.sb, ANA);
  assert.deepEqual(reserves(c1.rows), [[ANA, "pessoal", 500]]);
  const older = old(5), c2 = fakeCloud([row("a1", ANA, 900, 10)]);
  await openAccount(older, c2.sb, ANA);
  assert.equal(readStore(older)!.spaces.pessoal!.data.reserve, 900);
  const other = old(20), c3 = fakeCloud([row("a1", ANA, 900, 10)]);
  await openAccount(other, c3.sb, BIA);
  assert.deepEqual(readStore(other)!.spaces, {});
  assert.deepEqual(reserves(c3.rows), [[ANA, "pessoal", 900]]);
});

test("sem sessão: dados de uma conta ficam escondidos; os de quem nunca entrou aparecem", () => {
  const see = (spaces: object, extra?: object) => visible(readStore(fakeStorage(local(spaces, extra))), null);
  assert.deepEqual([see({ pessoal: space(500, 1) }, { owner: ANA }).locked, see({ pessoal: space(500, 1) }, { owner: ANA }).store.spaces], [true, {}]);
  assert.equal(see({ pessoal: space(500, 1, { id: "a1" }) }).locked, true);
  assert.equal(see({ pessoal: space(500, 1) }).store.spaces.pessoal!.data.reserve, 500);
  assert.equal(visible(null, null).locked, false);
});

const setReserve = (reserve: number) => (d: WorkspaceData) => ({ ...d, reserve });

test("editar com sessão: só conta como salvo depois que o banco confirma", async () => {
  const kv = fakeStorage(), cloud = fakeCloud();
  await openAccount(kv, cloud.sb, ANA);
  assert.equal(editSpace(kv, ANA, "pessoal", setReserve(10)).spaces.pessoal!.data.reserve, 10);
  assert.equal(hasUnsent(kv, ANA), true);
  cloud.down = true;
  assert.equal(await saveUnsent(kv, cloud.sb, ANA), false);
  assert.equal(hasUnsent(kv, ANA), true);
  cloud.down = false; // próxima visita
  assert.equal((await openAccount(kv, cloud.sb, ANA)).ok, true);
  assert.deepEqual([reserves(cloud.rows), hasUnsent(kv, ANA)], [[[ANA, "pessoal", 10]], false]);
});

test("editar um espaço apagado em outro lugar: a edição vira um espaço novo, em vez de se perder", async () => {
  const kv = fakeStorage(), cloud = fakeCloud([row("a1", ANA, 900, 10)]);
  await openAccount(kv, cloud.sb, ANA);
  cloud.rows.length = 0;
  editSpace(kv, ANA, "pessoal", setReserve(11));
  assert.equal(await saveUnsent(kv, cloud.sb, ANA), true);
  assert.deepEqual(reserves(cloud.rows), [[ANA, "pessoal", 11]]);
  assert.equal(readStore(kv)!.spaces.pessoal!.id, cloud.rows[0].id);
});

test("editar durante o envio: a edição nova continua pendente e não duplica o espaço", async () => {
  const kv = fakeStorage(), cloud = fakeCloud();
  await openAccount(kv, cloud.sb, ANA);
  editSpace(kv, ANA, "pessoal", setReserve(1), T(1));
  cloud.beforeWrite = () => { editSpace(kv, ANA, "pessoal", setReserve(2), T(2)); };
  const first = saveUnsent(kv, cloud.sb, ANA), second = saveUnsent(kv, cloud.sb, ANA);
  assert.deepEqual([await first, await second], [false, true]);
  assert.deepEqual(reserves(cloud.rows), [[ANA, "pessoal", 2]]);
});

test("a conta não respondeu ao abrir: nada some, dá para editar, e sobe depois", async () => {
  const kv = fakeStorage(local({ pessoal: space(500, 10) })), cloud = fakeCloud();
  cloud.down = true;
  assert.equal((await openAccount(kv, cloud.sb, ANA)).ok, false);
  assert.equal(visible(readStore(kv), ANA).store.spaces.pessoal!.data.reserve, 500);
  editSpace(kv, ANA, "pessoal", setReserve(501));
  assert.equal(hasUnsent(kv, ANA), true);
  cloud.down = false;
  await openAccount(kv, cloud.sb, ANA);
  assert.deepEqual(reserves(cloud.rows), [[ANA, "pessoal", 501]]);
});

test("quem edita sem poder ver os dados de outra conta começa do zero, sem misturar", () => {
  for (const user of [null, BIA]) {
    const kv = fakeStorage(local({ pessoal: space(500, 10, { id: "a1" }), familia: space(70, 10) }, { owner: ANA }));
    const s = editSpace(kv, user, "pessoal", setReserve(5));
    assert.equal(s.owner, user ?? undefined);
    assert.deepEqual(Object.keys(s.spaces), ["pessoal"]);
    assert.equal(s.spaces.pessoal!.id, undefined);
  }
});

test("dados apagados do navegador durante o envio não voltam", async () => {
  const kv = fakeStorage(), cloud = fakeCloud();
  await openAccount(kv, cloud.sb, ANA);
  editSpace(kv, ANA, "pessoal", setReserve(1));
  cloud.beforeWrite = () => kv.removeItem(GESTAO_KEY);
  await saveUnsent(kv, cloud.sb, ANA);
  assert.equal(kv.getItem(GESTAO_KEY), null);
});

test("editou logada, com a conta fora do ar, e a sessão expirou: a próxima pessoa não recebe a edição", async () => {
  const kv = fakeStorage(), cloud = fakeCloud();
  cloud.down = true;
  await openAccount(kv, cloud.sb, ANA);
  editSpace(kv, ANA, "pessoal", setReserve(42));
  cloud.down = false;
  assert.equal(visible(readStore(kv), null).locked, true);
  await openAccount(kv, cloud.sb, BIA);
  assert.deepEqual([cloud.rows, readStore(kv)!.spaces], [[], {}]);
});

test("editou logada, com a conta fora do ar: na próxima visita da mesma pessoa, sobe", async () => {
  const kv = fakeStorage(), cloud = fakeCloud();
  cloud.down = true;
  await openAccount(kv, cloud.sb, ANA);
  editSpace(kv, ANA, "pessoal", setReserve(42));
  cloud.down = false;
  await openAccount(kv, cloud.sb, ANA);
  assert.deepEqual(reserves(cloud.rows), [[ANA, "pessoal", 42]]);
});

test("registro antigo com algum espaço de outra conta: nenhum espaço dele vai para quem entrou", async () => {
  const old = () => fakeStorage(local({ pessoal: space(500, 20, { id: "a1" }), familia: space(70, 20) }));
  const bia = old(), c1 = fakeCloud([row("a1", ANA, 900, 10)]);
  await openAccount(bia, c1.sb, BIA);
  assert.deepEqual([readStore(bia)!.spaces, reserves(c1.rows)], [{}, [[ANA, "pessoal", 900]]]);
  const ana = old(), c2 = fakeCloud([row("a1", ANA, 900, 10)]); // a dona do registro não perde o que não tinha subido
  await openAccount(ana, c2.sb, ANA);
  assert.deepEqual(reserves(c2.rows), [[ANA, "familia", 70], [ANA, "pessoal", 500]]);
});

test("saiu da conta em outra aba enquanto esta abria: os dados não voltam para o navegador", async () => {
  for (const init of [{}, local({ pessoal: space(500, 20, { id: "a1" }) }, { owner: ANA })]) {
    const kv = fakeStorage(init), cloud = fakeCloud([row("a1", ANA, 900, 10)]);
    cloud.beforeRead = () => kv.removeItem(GESTAO_KEY);
    assert.equal((await openAccount(kv, cloud.sb, ANA)).ok, false);
    assert.equal(kv.getItem(GESTAO_KEY), null);
  }
});

test("conta que abriu vazia não bloqueia o painel de quem usa sem entrar", async () => {
  const kv = fakeStorage();
  await openAccount(kv, fakeCloud().sb, ANA);
  assert.deepEqual(visible(readStore(kv), null), { store: { v: 1, mode: "pessoal", spaces: {} }, locked: false });
});
