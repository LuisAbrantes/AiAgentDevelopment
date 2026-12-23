/**
 * Dados da Gestão no navegador e na conta (tabela public.workspaces, protegida por RLS).
 *
 * O registro do navegador diz de qual conta ele é e, em cada espaço, se há alteração que o banco ainda não confirmou.
 * Com isso, "salvo na conta" só aparece quando é verdade e os dados de uma conta nunca aparecem em outra, nem vão para ela.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { cleanData, emptyData, type Mode, type WorkspaceData } from "./pocket";

export const GESTAO_KEY = "mx-gestao-v1";
const MODE_IDS: Mode[] = ["pessoal", "familia", "empresa"];
const NAMES: Record<Mode, string> = { pessoal: "Meu bolso", familia: "Bolso da família", empresa: "Minha empresa" };

export type KV = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export type Space = {
  id?: string; // linha na conta
  name: string;
  data: WorkspaceData;
  savedAt: number;
  pending?: true; // alteração que o banco ainda não confirmou
  ask?: true; // a conta tem outra versão: nada é enviado até a pessoa escolher
};
export type Store = { v: 1; mode: Mode; owner?: string; spaces: Partial<Record<Mode, Space>> };
/** Versão da conta, nos modos em que a pessoa precisa escolher. */
export type Conflicts = Partial<Record<Mode, Space>>;

export function readStore(kv: KV): Store | null {
  try {
    const raw = JSON.parse(kv.getItem(GESTAO_KEY) ?? "null");
    if (!raw || raw.v !== 1 || !MODE_IDS.includes(raw.mode)) return null;
    const spaces: Store["spaces"] = {};
    for (const m of MODE_IDS) {
      const s = raw.spaces?.[m];
      if (!s) continue;
      spaces[m] = { name: String(s.name ?? NAMES[m]).slice(0, 60) || NAMES[m], data: cleanData(m, s.data), savedAt: Number(s.savedAt) || 0 };
      if (typeof s.id === "string") spaces[m].id = s.id;
      if (s.pending) spaces[m].pending = true;
      if (s.ask) spaces[m].ask = true;
    }
    return { v: 1, mode: raw.mode, ...(typeof raw.owner === "string" ? { owner: raw.owner } : {}), spaces };
  } catch { return null; }
}

function writeStore(kv: KV, s: Store) {
  kv.setItem(GESTAO_KEY, JSON.stringify(s));
  return s;
}

const blankStore = (mode: Mode = "pessoal"): Store => ({ v: 1, mode, spaces: {} });

/** Uma operação com o banco por vez: dois envios juntos do mesmo espaço novo criariam duas linhas. */
let tail: Promise<unknown> = Promise.resolve();
function inOrder<T>(fn: () => Promise<T>): Promise<T> {
  const run = tail.then(fn, fn);
  tail = run.catch(() => {});
  return run;
}

type CloudRow = { id: string; mode: string; name: string; data: unknown; updated_at: string };
const withoutAsk = (s: Space): Space => { const c = { ...s }; delete c.ask; return c; };
const sameData = (a: Space, b: Space) => JSON.stringify(a.data) === JSON.stringify(b.data);

/**
 * O que cada pessoa pode ver do registro do navegador. `locked`: há dados de uma conta e ainda não dá para dizer que são
 * de quem está usando (sem sessão, ou registro antigo sem a marca de dono e ainda não conferido com a conta).
 */
export function visible(s: Store | null, userId: string | null): { store: Store; locked: boolean } {
  if (!s) return { store: blankStore(), locked: false };
  if (s.owner) return s.owner === userId ? { store: s, locked: false } : { store: blankStore(), locked: !userId && Object.keys(s.spaces).length > 0 };
  return MODE_IDS.some((m) => s.spaces[m]?.id) ? { store: blankStore(), locked: true } : { store: s, locked: false };
}

/**
 * Junta o registro do navegador com as linhas da conta (da mais recente para a mais antiga), modo a modo.
 * O que precisa subir sai com `pending`; o que precisa de escolha, também com `ask`.
 */
function reconcile(local: Store, rows: CloudRow[], userId: string): { store: Store; conflicts: Conflicts } {
  // Registro antigo, sem a marca de dono: se tem linhas de alguma conta e nenhuma é desta, é inteiro de outra pessoa
  const ids = Object.values(local.spaces).flatMap((s) => s.id ?? []);
  const someoneElse = local.owner ? local.owner !== userId : ids.length > 0 && !ids.some((id) => rows.some((r) => r.id === id));
  const from = someoneElse ? blankStore() : local;
  const store: Store = { v: 1, mode: from.mode, owner: userId, spaces: {} };
  const conflicts: Conflicts = {};
  for (const m of MODE_IDS) {
    const row = rows.find((r) => r.mode === m);
    const cloud: Space | null = row ? { id: row.id, name: row.name, data: cleanData(m, row.data), savedAt: Date.parse(row.updated_at) || 0 } : null;
    let mine: Space | undefined = from.spaces[m];
    // Registro antigo desta conta, com uma linha que não existe mais: foi apagada em outro lugar
    if (mine?.id && !local.owner && !rows.some((r) => r.id === mine!.id)) mine = undefined;
    // Sem o id de uma linha, ou com pendência, o navegador tem algo que a conta não tem
    const unsent = !!mine && (!mine.id || !!mine.pending || (!local.owner && !!cloud && mine.savedAt > cloud.savedAt));
    if (!mine || !unsent || (cloud && sameData(mine, cloud))) { if (cloud) store.spaces[m] = cloud; continue; }
    const clean = withoutAsk(mine);
    // A conta tem uma versão que este navegador não conhecia: quem decide é a pessoa
    if (cloud && (!mine.id || cloud.savedAt > mine.savedAt)) { store.spaces[m] = { ...clean, pending: true, ask: true }; conflicts[m] = cloud; }
    else store.spaces[m] = { ...clean, pending: true, ...(cloud ? { id: cloud.id } : {}) };
  }
  return { store, conflicts };
}

/** Grava um espaço na conta e devolve o id da linha confirmada pelo banco, ou null se não gravou. */
async function push(sb: SupabaseClient, userId: string, mode: Mode, s: Space): Promise<string | null> {
  const row = { name: s.name, mode, data: s.data, updated_at: new Date(s.savedAt).toISOString() };
  if (s.id) {
    const r = await sb.from("workspaces").update(row).eq("id", s.id).eq("owner_id", userId).select("id").maybeSingle();
    if (r.error) return null;
    if (r.data?.id) return r.data.id;
    // Atualizar uma linha apagada em outro lugar não dá erro, só não acha nada: a edição vira um espaço novo
  }
  const r = await sb.from("workspaces").insert({ ...row, owner_id: userId }).select("id").single();
  return r.error ? null : r.data?.id ?? null;
}

async function sendPending(kv: KV, sb: SupabaseClient, userId: string) {
  for (const m of MODE_IDS) {
    const before = readStore(kv), s = before?.spaces[m];
    if (before?.owner !== userId || !s?.pending || s.ask) continue;
    const id = await push(sb, userId, m, s);
    const now = readStore(kv), cur = now?.spaces[m];
    if (!id || now?.owner !== userId || !cur) continue; // não gravou, ou os dados saíram do navegador enquanto isso
    const next: Space = { ...cur, id };
    if (cur.savedAt === s.savedAt) delete next.pending; // editado durante o envio: continua pendente
    writeStore(kv, { ...now, spaces: { ...now.spaces, [m]: next } });
  }
  return !hasUnsent(kv, userId);
}

/** O navegador guarda algo desta pessoa que a conta ainda não tem? */
export function hasUnsent(kv: KV, userId: string) {
  const s = readStore(kv);
  if (!s || (s.owner && s.owner !== userId)) return false;
  return Object.values(s.spaces).some((x) => !s.owner || !x.id || x.pending);
}

/** Envia as alterações pendentes. Devolve true quando não sobrou nada por enviar. */
export const saveUnsent = (kv: KV, sb: SupabaseClient, userId: string) => inOrder(() => sendPending(kv, sb, userId));

/** Ao abrir a página com sessão: junta o navegador com a conta e envia o que faltava. `ok: false` quando a conta não respondeu. */
export const openAccount = (kv: KV, sb: SupabaseClient, userId: string) => inOrder(async (): Promise<{ ok: boolean; conflicts: Conflicts }> => {
  if (!readStore(kv)) writeStore(kv, { ...blankStore(), owner: userId });
  const { data, error } = await sb.from("workspaces").select("id,mode,name,data,updated_at").eq("owner_id", userId).order("updated_at", { ascending: false });
  if (error || !data) return { ok: false, conflicts: {} };
  const local = readStore(kv); // lido agora: pode ter mudado durante a consulta
  if (!local) return { ok: false, conflicts: {} }; // saiu da conta em outra aba: não devolve os dados ao navegador
  const { store, conflicts } = reconcile(local, data as CloudRow[], userId);
  writeStore(kv, store);
  await sendPending(kv, sb, userId);
  return { ok: true, conflicts };
});

/** A escolha da pessoa quando o navegador e a conta têm versões diferentes do mesmo modo. */
export function chooseSpace(kv: KV, mode: Mode, cloud: Space, keep: "local" | "cloud") {
  const s = readStore(kv), mine = s?.spaces[mode];
  if (!s || !mine) return;
  writeStore(kv, { ...s, spaces: { ...s.spaces, [mode]: keep === "cloud" ? cloud : { ...withoutAsk(mine), id: cloud.id, pending: true, savedAt: Math.max(Date.now(), cloud.savedAt + 1) } } });
}

/**
 * Aplica uma edição e guarda no navegador. O envio para a conta vem depois, com `saveUnsent`.
 * Com sessão, o registro passa a ser da conta já na edição, mesmo que ela não responda: outra pessoa não o recebe.
 * A hora da edição sempre passa a da versão editada, mesmo se o relógio de outro aparelho estiver adiantado.
 */
export function editSpace(kv: KV, userId: string | null, mode: Mode, fn: (d: WorkspaceData) => WorkspaceData, now = Date.now()): Store {
  const { store } = visible(readStore(kv), userId);
  const cur: Space = store.spaces[mode] ?? { name: NAMES[mode], data: emptyData(mode), savedAt: 0 };
  return writeStore(kv, { ...store, mode, ...(userId ? { owner: userId } : {}), spaces: { ...store.spaces, [mode]: { ...cur, data: fn(cur.data), savedAt: Math.max(now, cur.savedAt + 1), ...(userId ? { pending: true } : {}) } } });
}

/** Troca o modo aberto, sem mexer nos dados. */
export const pickMode = (kv: KV, mode: Mode) => writeStore(kv, { ...(readStore(kv) ?? blankStore()), mode });
