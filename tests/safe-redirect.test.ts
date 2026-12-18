import { test } from "node:test";
import assert from "node:assert/strict";
import { safeNextPath } from "../lib/safe-redirect";

const ORIGIN = "https://monixing.example";
/** Para onde o navegador (e o NextResponse.redirect) realmente iria. */
const lands = (path: string) => new URL(path, ORIGIN).origin;

test("destino após o login: caminhos internos passam como estão", () => {
  assert.equal(safeNextPath("/conta"), "/conta");
  assert.equal(safeNextPath("/conta/senha"), "/conta/senha");
  assert.equal(safeNextPath("/gestao?modo=familia&x=1"), "/gestao?modo=familia&x=1");
  assert.equal(safeNextPath("/conta#seguranca"), "/conta#seguranca");
  assert.equal(safeNextPath("/a/b/../c"), "/a/b/../c"); // devolve o texto original, sem normalizar
});

test("destino após o login: sem valor ou fora do site cai no padrão", () => {
  for (const bad of [null, undefined, "", "conta", "https://evil.example", "//evil.example", "javascript:alert(1)", "\\/evil.example"]) {
    assert.equal(safeNextPath(bad), "/conta", JSON.stringify(bad));
  }
  assert.equal(safeNextPath("//evil.example", "/gestao"), "/gestao");
});

test("destino após o login: barra invertida, TAB e quebra de linha não levam a outro site", () => {
  // Todos estes passavam no teste antigo (começa com "/" e não com "//") e o parser de URL os resolve para evil.example
  const bypass = ["/\\evil.example", "/\\/evil.example", "/\t/evil.example", "/\n/evil.example", "/\r/evil.example", "/\t\\evil.example"];
  for (const raw of bypass) {
    const old = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/conta";
    assert.equal(lands(old), "https://evil.example", `premissa: ${JSON.stringify(raw)} escapava`);
    assert.equal(safeNextPath(raw), "/conta", JSON.stringify(raw));
  }
});

test("destino após o login: caminho que resolve para '//...' é recusado", () => {
  // "/.//evil.example" fica no site, mas o caminho resolvido é "//evil.example": relido como destino, seria outro site
  assert.equal(new URL("/.//evil.example", ORIGIN).pathname, "//evil.example");
  assert.equal(safeNextPath("/.//evil.example"), "/conta");
  assert.equal(safeNextPath("/a/..//evil.example"), "/conta");
});

test("destino após o login: o resultado sempre fica na origem do site, mesmo relido duas vezes", () => {
  const inputs = [
    "/conta", "/%5Cevil.example", "/ /evil.example", "/.//evil.example", "/a/..//evil.example", "/@evil.example", "/conta?next=//evil.example",
    "/\\evil.example", "/\t/evil.example", "//evil.example", "/x\u0000y", "/..//evil.example", "/;//evil.example", "/?//evil.example", "/#//evil.example",
  ];
  for (const raw of inputs) {
    const out = safeNextPath(raw);
    assert.equal(lands(out), ORIGIN, JSON.stringify(raw));
    // O formulário de login repassa o destino ao /auth/callback, que valida de novo: o caminho já resolvido também tem de ficar no site
    const u = new URL(out, ORIGIN);
    assert.equal(lands(safeNextPath(`${u.pathname}${u.search}${u.hash}`)), ORIGIN, `relido: ${JSON.stringify(raw)}`);
  }
});
