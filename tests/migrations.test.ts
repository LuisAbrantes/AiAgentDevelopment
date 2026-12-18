/**
 * Guardas sobre supabase/migrations (lê só os arquivos do repositório; não conecta em banco nenhum):
 *  - toda tabela criada tem RLS ligado;
 *  - /api/health e a conferência final de scripts/migrate.mjs enxergam TODAS as tabelas (market_snapshots ficava de fora).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const dir = path.join(root, "supabase", "migrations");
const sql = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort().map((f) => readFileSync(path.join(dir, f), "utf8")).join("\n");
const tables = [...sql.matchAll(/create table if not exists public\.([a-z_]+)/gi)].map((m) => m[1]);

test("migrações: as tabelas esperadas existem", () => {
  assert.deepEqual([...tables].sort(), ["investor_profiles", "market_snapshots", "newsletter_subscribers", "profiles", "workspaces"]);
});

test("migrações: toda tabela pública tem RLS ligado", () => {
  for (const t of tables) {
    assert.match(sql, new RegExp(`alter table public\\.${t} enable row level security`, "i"), `RLS em ${t}`);
  }
});

test("migrações: /api/health e migrate.mjs conferem todas as tabelas", () => {
  const health = readFileSync(path.join(root, "app", "api", "health", "route.ts"), "utf8");
  const migrate = readFileSync(path.join(root, "scripts", "migrate.mjs"), "utf8");
  const listed = health.match(/const TABLES = \[([^\]]*)\]/)?.[1] ?? "";
  const checked = migrate.match(/table_name in \(([^)]*)\)/)?.[1] ?? "";
  for (const t of tables) {
    assert.ok(listed.includes(`"${t}"`), `/api/health não confere ${t}`);
    assert.ok(checked.includes(`'${t}'`), `scripts/migrate.mjs não confere ${t}`);
  }
});
