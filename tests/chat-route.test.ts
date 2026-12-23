/**
 * Rota do chat de ponta a ponta, com um provedor de IA falso em HTTP local (nada sai da máquina).
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { chatWindow } from "../lib/chat-window";

type Turn = { role: "user" | "assistant"; content: string };
let server: Server;
let POST: (req: Request) => Promise<Response>;
let sent: Turn[][] = []; // conversas que chegaram ao provedor, sem o prompt do sistema

before(async () => {
  server = createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      if (req.url!.endsWith("/models")) {
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify({ data: [{ id: "openai/gpt-oss-120b" }] }));
        return;
      }
      sent.push((JSON.parse(raw).messages as Array<{ role: string; content: string }>).filter((m) => m.role !== "system") as Turn[]);
      res.setHeader("content-type", "text/event-stream");
      res.end('data: {"choices":[{"delta":{"content":"resposta"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n');
    });
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  delete process.env.ANTHROPIC_API_KEY;
  process.env.GROQ_API_KEY = "chave-falsa";
  process.env.GROQ_BASE_URL = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  ({ POST } = await import("../app/api/chat/route"));
});
after(() => { server.close(); server.closeAllConnections(); });

let ip = 0;
/** Uma pessoa por pedido: o limite de uso não entra no caminho. */
async function ask(messages: Turn[]) {
  sent = [];
  const res = await POST(new Request("http://site/api/chat", { method: "POST", headers: { "x-forwarded-for": `10.0.${ip >> 8}.${ip++ & 255}` }, body: JSON.stringify({ messages }) }));
  return { status: res.status, text: await res.text(), provider: sent[0] };
}
/** Conversa na n-ésima pergunta, com as respostas anteriores. */
const conversation = (n: number): Turn[] => [
  ...Array.from({ length: n - 1 }, (_, i): Turn[] => [{ role: "user", content: `oi ${i + 1}` }, { role: "assistant", content: `olá ${i + 1}` }]).flat(),
  { role: "user", content: `oi ${n}` },
];

test("aba antiga, que corta em 20 mensagens e começa pelo assistente: da 1ª à 60ª pergunta, responde", async () => {
  for (let n = 1; n <= 60; n++) {
    const r = await ask(conversation(n).slice(-20));
    assert.equal(r.status, 200, `pergunta ${n}: ${r.text}`);
    assert.match(r.text, /"text":"resposta"/);
    assert.equal(r.provider[0].role, "user");
    assert.deepEqual(r.provider.at(-1), { role: "user", content: `oi ${n}` });
  }
});

test("recorte do navegador: da 1ª à 60ª pergunta, responde, sem mandar mais que 20 mensagens", async () => {
  for (let n = 1; n <= 60; n++) {
    const cut = chatWindow(conversation(n));
    assert.ok(cut.length <= 20);
    const r = await ask(cut);
    assert.equal(r.status, 200, `pergunta ${n}: ${r.text}`);
    assert.deepEqual(r.provider.at(-1), { role: "user", content: `oi ${n}` });
  }
});

test("resposta antiga muito longa não trava a pergunta seguinte, e chega à IA encurtada e com aviso", async () => {
  const r = await ask([{ role: "user", content: "oi" }, { role: "assistant", content: "a".repeat(30_000) }, { role: "user", content: "e agora?" }]);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.provider.at(-1)!.content, "e agora?");
  const old = r.provider.find((m) => m.role === "assistant")!.content;
  assert.ok(old.length <= 8000, `${old.length} caracteres`);
  assert.match(old, /\[mensagem encurtada\]$/);
});

test("pergunta grande demais é recusada com o motivo, e não trava a próxima", async () => {
  const big = "x".repeat(8001);
  const no = await ask([{ role: "user", content: big }]);
  assert.equal(no.status, 400);
  assert.match(JSON.parse(no.text).error, /8\.000 caracteres/);
  assert.equal(no.provider, undefined);
  const yes = await ask([{ role: "user", content: big }, { role: "user", content: "resumindo: oi" }]);
  assert.equal(yes.status, 200, yes.text);
  assert.equal(yes.provider.at(-1)!.content, "resumindo: oi");
});

test("pergunta no limite chega inteira à IA", async () => {
  const q = "y".repeat(8000);
  const r = await ask([...conversation(12), { role: "assistant", content: "olá" }, { role: "user", content: q }]);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.provider.at(-1)!.content, q);
});

test("conversa que termina no assistente, vazia ou malformada continua recusada", async () => {
  for (const bad of [[{ role: "user", content: "oi" }, { role: "assistant", content: "olá" }], [], [{ role: "system", content: "x" }]] as Turn[][]) {
    assert.equal((await ask(bad)).status, 400);
  }
});
