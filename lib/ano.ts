import { addDaysYmd, nextBusinessDay, todaySP } from "./calendar";
import { getAnoSeries } from "./market";
import { eixoDiasUteis, fatorCdi, fatorCotacao, fatorPoupanca, nivelDePrecos, type AnoUtil, type Faixa } from "./ano-util";

const arred = (vs: number[] | null) => (vs ? vs.map((v) => Math.round(v * 1e5) / 1e5) : null);

/** Monta "o ano em dias úteis" com as séries oficiais. Cada fonte falha sozinha: as outras continuam. */
export async function getAnoUtil(): Promise<AnoUtil> {
  const s = await getAnoSeries();
  const hoje = todaySP();
  // O CDI de um dia útil rende até o dia útil seguinte: esse é o último ponto que dá para mostrar
  const ultimoCdi = s.cdi ? [...s.cdi.keys()].sort().at(-1) : undefined;
  let fim = ultimoCdi ? nextBusinessDay(addDaysYmd(ultimoCdi, 1)) : hoje;
  if (fim > hoje) fim = ultimoCdi ?? hoje;
  // Hoje pode ser fim de semana ou feriado: volta ao último dia útil
  const dias = eixoDiasUteis(fim);
  const precos = s.ipca ? nivelDePrecos(dias, s.ipca) : null;
  const faixas: Faixa[] = [
    { id: "bolsa", nome: "Bolsa", valores: s.bolsa ? arred(fatorCotacao(dias, s.bolsa)) : null, fonte: "Ibovespa, B3 via Yahoo Finance" },
    { id: "cdi", nome: "CDI", valores: s.cdi ? arred(fatorCdi(dias, s.cdi)) : null, fonte: "Banco Central, SGS 12" },
    { id: "poupanca", nome: "Poupança", valores: s.poupanca ? arred(fatorPoupanca(dias, s.poupanca)) : null, fonte: "Banco Central, SGS 195" },
    { id: "dolar", nome: "Dólar", valores: s.dolar ? arred(fatorCotacao(dias, s.dolar)) : null, fonte: "Banco Central, SGS 1" },
    { id: "parado", nome: "Parado", valores: dias.map(() => 1), fonte: "IPCA, Banco Central, SGS 433" },
  ];
  return { dias, precos: arred(precos?.valores ?? null), precosAte: precos?.ate ?? null, faixas, atualizadoEm: s.fetchedAt };
}
