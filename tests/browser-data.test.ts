import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { BROWSER_KEYS, clearAfterDeletion, clearAfterSignOut, prepareSignOut } from "../lib/browser-data";
import { GESTAO_KEY, readStore } from "../lib/gestao-store";
import { emptyData } from "../lib/pocket";
import { fakeCloud, fakeStorage } from "./fakes";

const ANA = "conta-ana";
const gestao = (extra: object = {}, sp: object = {}) => ({ v: 1, mode: "pessoal", spaces: { pessoal: { name: "Meu bolso", data: emptyData("pessoal"), savedAt: 1, ...sp } }, ...extra });
/** Navegador de quem usou o site inteiro. */
const full = () => fakeStorage({
  [GESTAO_KEY]: gestao({ owner: ANA }, { id: "a1" }), "mx-wallet-v1": [{ id: "x" }], "mx-brokers-v1": ["b"], "mx-wallet-profile": "moderado",
  "mx-finagent-v1": { current: null, list: [{ id: "c" }] }, "mx-learn-v1": ["aula"], "mx-terms-pending": "v", "mx-motion": "off", "mx-cookie-ok": "1",
  "mx-tools-mode": "simples", "mx-newsletter": { email: "a@b.com", token: "t" },
});
const SETTINGS = ["mx-cookie-ok", "mx-motion", "mx-newsletter", "mx-tools-mode"];

test("sair e manter: só a Gestão sai do navegador", () => {
  const kv = full(), before = kv.keys();
  clearAfterSignOut(kv, "manter");
  assert.deepEqual(kv.keys(), before.filter((k) => k !== GESTAO_KEY));
});

test("sair e apagar: carteira e conversas também saem; preferências, estudo e newsletter ficam", () => {
  const kv = full();
  clearAfterSignOut(kv, "apagar");
  assert.deepEqual(kv.keys(), [...SETTINGS, "mx-learn-v1", "mx-terms-pending"].sort());
});

test("excluir a conta: ficam só as preferências e a inscrição da newsletter, que permite cancelar por este aparelho", () => {
  const kv = full();
  clearAfterDeletion(kv);
  assert.deepEqual(kv.keys(), SETTINGS);
});

test("antes de sair: envia o que faltava da Gestão", async () => {
  for (const g of [gestao({ owner: ANA }, { pending: true }), gestao()]) { // editado com a conta aberta, ou preenchido antes do login
    const kv = fakeStorage({ [GESTAO_KEY]: g }), cloud = fakeCloud();
    assert.deepEqual(await prepareSignOut(kv, cloud.sb, ANA), { unsent: false, onlyHere: false });
    assert.equal(cloud.rows.length, 1);
  }
});

test("antes de sair, sem conexão: avisa que há alterações não enviadas e não apaga nada", async () => {
  const kv = fakeStorage({ [GESTAO_KEY]: gestao({ owner: ANA }, { pending: true }) }), cloud = fakeCloud();
  cloud.down = true;
  assert.equal((await prepareSignOut(kv, cloud.sb, ANA)).unsent, true);
  assert.ok(readStore(kv)!.spaces.pessoal);
});

test("a pergunta sobre carteira e conversas só aparece quando há algo que só existe aqui", async () => {
  const { sb } = fakeCloud();
  const only = async (init: Record<string, unknown>) => (await prepareSignOut(fakeStorage(init), sb, ANA)).onlyHere;
  assert.equal(await only({}), false);
  assert.equal(await only({ "mx-wallet-v1": [], "mx-brokers-v1": [], "mx-wallet-profile": "moderado", "mx-finagent-v1": { current: null, list: [] } }), false);
  assert.equal(await only({ "mx-wallet-v1": [{ id: "x" }] }), true);
  assert.equal(await only({ "mx-finagent-v1": { current: null, list: [{ id: "c" }] } }), true);
  assert.equal(await only({ "mx-wallet-v1": "{quebrado" }), false);
});

test("toda chave que o site usa no navegador está classificada", () => {
  const files = ["app", "components", "lib"].flatMap((d) => readdirSync(d, { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f)).map((f) => join(d, f)))
    .filter((f) => f !== join("lib", "browser-data.ts"));
  const used = new Set(files.flatMap((f) => [...readFileSync(f, "utf8").matchAll(/["'`](mx-[a-z0-9-]+)["'`]/g)].map((m) => m[1])));
  used.delete("mx-learn"); // nome de evento, não de chave
  assert.ok(used.size >= 13, "a busca deixou de encontrar as chaves");
  assert.deepEqual([...used].filter((k) => !(k in BROWSER_KEYS)), []);
});
