/** O que o site guarda no navegador da pessoa. */
import type { KV } from "./gestao-store";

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
