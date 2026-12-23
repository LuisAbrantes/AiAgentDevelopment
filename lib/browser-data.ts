/**
 * O que o site guarda no navegador da pessoa, e o que sai dele quando ela sai da conta ou a exclui.
 * Chave nova: classifique aqui (há um teste que falha se faltar) e descreva em app/privacidade.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { GESTAO_KEY, hasUnsent, openAccount, type KV } from "./gestao-store";

type Group =
  | "conta" // cópia do que está na conta
  | "so-aqui" // só existe neste navegador: apagar é perder
  | "estudo" // progresso das aulas
  | "aceite" // aceite dos Termos à espera do login
  | "newsletter" // inscrição e código que permite cancelar por este aparelho
  | "preferencia"; // ajustes e avisos já vistos, sem dado pessoal

export const BROWSER_KEYS: Record<string, Group> = {
  [GESTAO_KEY]: "conta",
  "mx-wallet-v1": "so-aqui",
  "mx-brokers-v1": "so-aqui",
  "mx-wallet-profile": "so-aqui",
  "mx-finagent-v1": "so-aqui",
  "mx-learn-v1": "estudo",
  "mx-terms-pending": "aceite",
  "mx-newsletter": "newsletter",
  "mx-motion": "preferencia",
  "mx-cookie-ok": "preferencia",
  "mx-tools-mode": "preferencia",
  "mx-agent-intro": "preferencia", // sessionStorage
  "mx-logo-intro": "preferencia", // sessionStorage
};

function clear(kv: KV, groups: Group[]) {
  for (const [k, g] of Object.entries(BROWSER_KEYS)) if (groups.includes(g)) kv.removeItem(k);
}

/** Depois de sair da conta: a Gestão sai do navegador; carteira e conversas, só se a pessoa pediu. */
export const clearAfterSignOut = (kv: KV, choice: "manter" | "apagar") => clear(kv, choice === "apagar" ? ["conta", "so-aqui"] : ["conta"]);

/** Depois de excluir a conta: ficam as preferências e a inscrição da newsletter, que é separada da conta. */
export const clearAfterDeletion = (kv: KV) => clear(kv, ["conta", "so-aqui", "estudo", "aceite"]);

/**
 * Antes de sair: envia o que falta da Gestão e diz o que a pessoa precisa saber para decidir.
 * `unsent`: há números que não foram para a conta e se perdem ao sair. `onlyHere`: há carteira ou conversas neste navegador.
 */
export async function prepareSignOut(kv: KV, sb: SupabaseClient, userId: string) {
  if (hasUnsent(kv, userId)) await openAccount(kv, sb, userId).catch(() => null); // falhou: segue como não enviado
  const filled = (k: string) => {
    try {
      const v = JSON.parse(kv.getItem(k) ?? "null");
      return (Array.isArray(v) ? v : Array.isArray(v?.list) ? v.list : []).length > 0;
    } catch { return false; }
  };
  return { unsent: hasUnsent(kv, userId), onlyHere: Object.keys(BROWSER_KEYS).some((k) => BROWSER_KEYS[k] === "so-aqui" && filled(k)) };
}

const memory = new Map<string, string>();

/** localStorage, ou a memória da aba quando ele está bloqueado ou cheio (nesse caso, some ao recarregar). */
export const browserStorage: KV = {
  getItem(k) {
    if (memory.has(k)) return memory.get(k)!;
    try { return localStorage.getItem(k); } catch { return null; }
  },
  setItem(k, v) {
    try { localStorage.setItem(k, v); memory.delete(k); } catch { memory.set(k, v); }
  },
  removeItem(k) {
    memory.delete(k);
    try { localStorage.removeItem(k); } catch {}
  },
};
