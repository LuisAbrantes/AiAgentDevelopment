import type { AnoUtil, FaixaId } from "@/lib/ano-util";

/** Cor de cada destino do dinheiro. É a mesma no símbolo, na peça do ano, nas réguas e nos gráficos. */
export const COR: Record<FaixaId, string> = {
  bolsa: "#131316",
  cdi: "#2a2fe0",
  poupanca: "#8fc6ff",
  dolar: "#ffb27d",
  parado: "#ff4f93",
};

export type FaixaComposta = {
  id: FaixaId;
  nome: string;
  nominal: number[] | null;
  real: number[] | null;
  /** Posição na pilha, de cima para baixo. */
  vaga: number;
};

export type Composicao = {
  faixas: FaixaComposta[];
  /** Espessura de cada faixa (fração da altura). */
  t: number;
  /** Quanto da altura vale 1 (100%) de variação. A mesma escala vale para todas as faixas. */
  s: number;
  /** Onde começa o bloco alinhado (fração da altura, a partir do topo). */
  topo: number;
};

const FOLGA = 0.03;
/** Teto da escala: sem a bolsa sobra espaço, e a faixa que mais rende sairia do quadro em perspectiva. */
const ESCALA_MAX = 1.9;

/**
 * Empilha as faixas pela posição final (a que mais rendeu em cima) e acha a maior escala
 * em que todas cabem, com e sem inflação, para a escala não mudar quando a pessoa alterna.
 */
export function compor(ano: AnoUtil, ids?: FaixaId[], t = 0.085): Composicao {
  const faixas = ano.faixas
    .filter((f) => !ids || ids.includes(f.id))
    .map((f) => ({
      id: f.id,
      nome: f.nome,
      // Sem inflação publicada não há "real"; e o parado, sem ela, não tem o que mostrar
      nominal: f.id === "parado" && !ano.precos ? null : f.valores,
      real: f.valores && ano.precos ? f.valores.map((v, i) => v / ano.precos![i]) : null,
      vaga: 0,
    }))
    .sort((a, b) => (b.nominal?.at(-1) ?? -1) - (a.nominal?.at(-1) ?? -1))
    .map((f, i) => ({ ...f, vaga: i }));
  const n = faixas.length;
  const ext = faixas.map((f) => {
    const vs = [...(f.nominal ?? []), ...(f.real ?? [])];
    return { i: f.vaga, sobe: Math.max(0, ...vs.map((v) => v - 1)), desce: Math.max(0, ...vs.map((v) => 1 - v)) };
  });
  const acima = (s: number) => Math.max(0, ...ext.map((e) => s * e.sobe - e.i * t));
  const abaixo = (s: number) => Math.max(0, ...ext.map((e) => s * e.desce - (n - 1 - e.i) * t));
  let lo = 0, hi = ESCALA_MAX;
  for (let k = 0; k < 40; k++) {
    const s = (lo + hi) / 2;
    if (n * t + acima(s) + abaixo(s) <= 1 - 2 * FOLGA) lo = s;
    else hi = s;
  }
  const s = lo, sobra = 1 - n * t - acima(s) - abaixo(s);
  return { faixas, t, s, topo: acima(s) + sobra / 2 };
}

/** Topo da faixa (fração da altura) para um valor (1 = partida). */
export const topoDaFaixa = (c: Composicao, vaga: number, v: number) => c.topo + vaga * c.t - c.s * (v - 1);

/** Contorno em degraus: um degrau por dia útil. `x0` e `x1` delimitam os 252 dias; antes de `x0` o bloco segue reto. */
export function contorno(c: Composicao, f: FaixaComposta, valores: number[], w: number, h: number, x0: number, x1: number, passo = 1) {
  const y = (v: number) => +(topoDaFaixa(c, f.vaga, v) * h).toFixed(1);
  const alt = +(c.t * h).toFixed(1);
  const pts: Array<[number, number]> = [];
  const n = valores.length - 1;
  for (let i = passo; i <= n + passo - 1; i += passo) {
    const k = Math.min(i, n);
    pts.push([+(x0 + ((x1 - x0) * k) / n).toFixed(1), y(valores[k])]);
  }
  let cima = `M0 ${y(1)}H${x0}`, baixo = "";
  for (const [x, yy] of pts) cima += `V${yy}H${x}`;
  let x = pts.at(-1)![0];
  baixo += `V${+(pts.at(-1)![1] + alt).toFixed(1)}`;
  for (let i = pts.length - 1; i >= 0; i--) {
    const antes = i ? pts[i - 1] : ([x0, y(1)] as [number, number]);
    x = antes[0];
    baixo += `H${x}V${+(antes[1] + alt).toFixed(1)}`;
  }
  return `${cima}${baixo}H0Z`;
}
