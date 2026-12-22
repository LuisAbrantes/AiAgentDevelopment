/**
 * "O ano em dias úteis": quanto R$ 1 aplicado há 252 dias úteis virou em cada destino, dia a dia.
 * É a matéria-prima da identidade visual (cada dia útil é uma lâmina), então vale a regra do site:
 * série que não veio inteira fica `null` e o desenho mostra "indisponível". Nada é estimado.
 *
 * Este arquivo só tem contas puras; a busca nas fontes fica em lib/ano.ts.
 */
import { addDaysYmd, addMonthsYmd, businessDaysBetween, isBusinessDay } from "./calendar";

export const DIAS_UTEIS_ANO = 252;

export type FaixaId = "bolsa" | "cdi" | "poupanca" | "dolar" | "parado";

export type Faixa = {
  id: FaixaId;
  nome: string;
  /** Fator nominal em cada ponto do eixo (1 = valor de partida). `null` quando a fonte não respondeu. */
  valores: number[] | null;
  fonte: string;
};

export type AnoUtil = {
  /** 253 datas (AAAA-MM-DD): o dia da partida e os 252 dias úteis seguintes. */
  dias: string[];
  /** Nível de preços (IPCA) em cada ponto, com 1 na partida. `null` sem IPCA. */
  precos: number[] | null;
  /** Último mês de IPCA publicado (mm/aaaa). Depois dele, os preços ficam parados no desenho. */
  precosAte: string | null;
  faixas: Faixa[];
  atualizadoEm: string;
};

export type Obs = { dia: string; v: number };

/** Partida e os `n` dias úteis seguintes, terminando em `fim` (que precisa ser dia útil). */
export function eixoDiasUteis(fim: string, n = DIAS_UTEIS_ANO): string[] {
  const dias: string[] = [];
  let d = fim;
  while (dias.length <= n) {
    if (isBusinessDay(d)) dias.push(d);
    d = addDaysYmd(d, -1);
  }
  return dias.reverse();
}

/** CDI: a taxa publicada para um dia útil rende daquele dia até o próximo dia útil (SGS 12, % ao dia). */
export function fatorCdi(dias: string[], taxaDoDia: Map<string, number>): number[] | null {
  const out = [1];
  for (let i = 1; i < dias.length; i++) {
    const t = taxaDoDia.get(dias[i - 1]);
    if (t === undefined) return null;
    out.push(out[i - 1] * (1 + t / 100));
  }
  return out;
}

/**
 * Preços: a variação de cada mês publicado é distribuída por igual entre os dias úteis do mês.
 * Mês ainda não publicado não anda (sem projeção).
 */
export function nivelDePrecos(dias: string[], ipcaDoMes: Map<string, number>): { valores: number[]; ate: string } | null {
  const uteisNoMes = (m: string) => businessDaysBetween(`${m}-01`, addMonthsYmd(`${m}-01`, 1));
  const passo = new Map<string, number>();
  let ate: string | null = null;
  const meses = [...new Set(dias.slice(1).map((d) => d.slice(0, 7)))];
  for (const m of meses) {
    const v = ipcaDoMes.get(m);
    if (v === undefined) continue;
    passo.set(m, Math.pow(1 + v / 100, 1 / uteisNoMes(m)));
    ate = m;
  }
  if (!ate) return null;
  // Só os últimos meses podem faltar; buraco no meio da série invalida o desenho
  if (meses.some((m) => m < ate! && !passo.has(m))) return null;
  // Mais de dois meses sem publicação já não é defasagem normal do IBGE
  if (meses.filter((m) => m > ate!).length > 2) return null;
  const valores = [1];
  for (let i = 1; i < dias.length; i++) valores.push(valores[i - 1] * (passo.get(dias[i].slice(0, 7)) ?? 1));
  return { valores, ate: `${ate.slice(5)}/${ate.slice(0, 4)}` };
}

/** Aniversário mensal da poupança; dias 29, 30 e 31 passam para o dia 1º do mês seguinte. */
export function aniversarioPoupanca(inicio: string): string {
  return Number(inicio.slice(8)) > 28 ? addMonthsYmd(`${inicio.slice(0, 7)}-01`, 1) : inicio;
}

/** Poupança: só rende no aniversário mensal, com a taxa do período que começou no aniversário anterior (SGS 195, % ao mês). */
export function fatorPoupanca(dias: string[], taxaDoPeriodo: Map<string, number>): number[] | null {
  const partida = aniversarioPoupanca(dias[0]);
  const fim = dias[dias.length - 1];
  const creditos: Array<{ dia: string; f: number }> = [];
  for (let k = 0; ; k++) {
    const ini = addMonthsYmd(partida, k), credito = addMonthsYmd(partida, k + 1);
    if (credito > fim) break;
    const t = taxaDoPeriodo.get(ini);
    if (t === undefined) return null;
    creditos.push({ dia: credito, f: 1 + t / 100 });
  }
  return dias.map((d) => creditos.reduce((v, c) => (c.dia <= d ? v * c.f : v), 1));
}

/** Cotações: usa o último preço conhecido até cada dia; a série precisa cobrir a partida e estar em dia. */
export function fatorCotacao(dias: string[], obs: Obs[], folga = 7): number[] | null {
  const serie = obs.filter((o) => Number.isFinite(o.v) && o.v > 0).sort((a, b) => a.dia.localeCompare(b.dia));
  const out: number[] = [];
  let k = -1;
  for (const d of dias) {
    while (k + 1 < serie.length && serie[k + 1].dia <= d) k++;
    if (k < 0 || serie[k].dia < addDaysYmd(d, -folga)) return null;
    out.push(serie[k].v);
  }
  return out.map((v) => v / out[0]);
}

/** Valores de uma faixa em reais de hoje ou já descontada a inflação. */
export function valoresDaFaixa(f: Faixa, precos: number[] | null, real: boolean): number[] | null {
  if (!f.valores) return null;
  if (!real) return f.valores;
  return precos ? f.valores.map((v, i) => v / precos[i]) : null;
}

export type SimboloDoDia = { dia: string; mov: Record<FaixaId, number | null> };

/** Quanto cada destino andou, já sem a inflação, nos `janela` dias úteis até cada um dos últimos `n` dias. `null` sem IPCA. */
export function simbolosDoDia(ano: AnoUtil, n = 25, janela = 21): SimboloDoDia[] | null {
  if (!ano.precos) return null;
  const reais = ano.faixas.map((f) => ({ id: f.id, v: valoresDaFaixa(f, ano.precos, true) }));
  const ini = Math.max(janela, ano.dias.length - n);
  return ano.dias.slice(ini).map((dia, k) => ({
    dia,
    mov: Object.fromEntries(reais.map(({ id, v }) => [id, v ? v[ini + k] / v[ini + k - janela] - 1 : null])) as Record<FaixaId, number | null>,
  }));
}
