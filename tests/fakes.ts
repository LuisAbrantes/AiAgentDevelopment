import type { SupabaseClient } from "@supabase/supabase-js";

/** Armazenamento do navegador em memória. */
export function fakeStorage(init: Record<string, unknown> = {}) {
  const m = new Map(Object.entries(init).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]));
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    keys: () => [...m.keys()].sort(),
    json: (k: string) => JSON.parse(m.get(k) ?? "null"),
  };
}

export type Row = { id: string; owner_id: string; mode: string; name: string; data: unknown; updated_at: string };

/**
 * Tabela `workspaces` em memória, com o pedaço do cliente do Supabase que o site usa. Como no banco de verdade,
 * cada conta só enxerga as próprias linhas, e atualizar uma linha que não existe não dá erro: só não devolve nada.
 */
export function fakeCloud(rows: Row[] = []) {
  const state = { rows, down: false, seq: 0, beforeWrite: null as null | (() => void), beforeRead: null as null | (() => void) };
  const from = () => {
    let op: "select" | "update" | "insert" = "select", body: Partial<Row> = {}, one = false;
    const where: Array<[keyof Row, unknown]> = [];
    const run = async () => {
      const when = op === "select" ? "beforeRead" : "beforeWrite", hook = state[when];
      state[when] = null;
      await Promise.resolve();
      hook?.();
      if (state.down) return { data: null, error: { message: "Failed to fetch" } };
      let hit = state.rows.filter((r) => where.every(([k, v]) => r[k] === v));
      if (op === "update") hit.forEach((r) => Object.assign(r, structuredClone(body)));
      if (op === "insert") { hit = [{ id: `nuvem-${++state.seq}`, ...structuredClone(body) } as Row]; state.rows.push(...hit); }
      if (op === "select") hit = [...hit].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
      return { data: one ? hit[0] ?? null : structuredClone(hit), error: null };
    };
    const q = {
      select: () => q, order: () => q,
      eq: (k: keyof Row, v: unknown) => { where.push([k, v]); return q; },
      update: (b: Partial<Row>) => { op = "update"; body = b; return q; },
      insert: (b: Partial<Row>) => { op = "insert"; body = b; return q; },
      single: () => { one = true; return q; }, maybeSingle: () => { one = true; return q; },
      then: (ok: (v: unknown) => unknown, no?: (e: unknown) => unknown) => run().then(ok, no),
    };
    return q;
  };
  return Object.assign(state, { sb: { from } as unknown as SupabaseClient });
}
