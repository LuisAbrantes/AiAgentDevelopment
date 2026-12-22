import { getAnoUtil } from "@/lib/ano";
import { valoresDaFaixa } from "@/lib/ano-util";
import { CURSO, LAMINAS } from "./Simbolo";

/** Escreve em CSS o deslocamento de cada lâmina do símbolo para o resultado real do ano (já sem a inflação). Sem dados, não escreve nada. */
export async function ResultadoNoSimbolo() {
  const ano = await getAnoUtil().catch(() => null);
  if (!ano?.precos) return null;
  const fim = LAMINAS.map((l) => valoresDaFaixa(ano.faixas.find((f) => f.id === l.id)!, ano.precos, true)?.at(-1) ?? null);
  if (fim.some((v) => v === null)) return null;
  const maior = Math.max(...fim.map((v) => Math.abs(v! - 1))) || 1;
  const css = LAMINAS.map((l, i) => {
    const alvo = CURSO / 2 - ((fim[i]! - 1) / maior) * (CURSO / 2);
    return `--lam-${l.id}:${(alvo - (1 - l.alto) * CURSO).toFixed(1)}px`;
  }).join(";");
  return <style>{`:root{${css}}`}</style>;
}
