import { approxBusinessDays, cdiGross, irRate } from "./finance";

/**
 * "Quanto do rendimento é real": separa o rendimento bruto em três fatias que somam 100%:
 * imposto de renda, inflação (o que só repõe o poder de compra) e ganho real, em reais de hoje.
 * É a conta da moeda da página inicial. Taxas em decimal (0.1365 = 13,65% a.a.), constantes no período.
 */
export const PRODUTOS = [
  { id: "cdb100", nome: "CDB de 100% do CDI", base: "cdi", pct: 1, ir: "regressivo" },
  { id: "cdb110", nome: "CDB de 110% do CDI", base: "cdi", pct: 1.1, ir: "regressivo" },
  { id: "lci90", nome: "LCI de 90% do CDI", base: "cdi", pct: 0.9, ir: "lci" },
  { id: "poupanca", nome: "poupança", base: "poupanca", pct: 1, ir: "isento" },
] as const;

export type ProductId = (typeof PRODUTOS)[number]["id"];

export const PRAZOS = [
  { days: 182, nome: "6 meses" },
  { days: 365, nome: "1 ano" },
  { days: 730, nome: "2 anos" },
  { days: 1825, nome: "5 anos" },
] as const;

/** `null` = a fonte oficial não respondeu; nesse caso não há conta. */
export type Rates = { cdi: number | null; ipca: number | null; poupanca: number | null; /** IR da LCI nova: 0 ou 0,05 (Lei 15.588/2026) */ lciTax: number };

export type YieldShare = { tax: number; inflation: number; real: number };
export type YieldSplit = { gross: number; tax: number; taxRate: number; net: number; inflation: number; /** negativo quando a inflação supera o líquido */ real: number; share: YieldShare };

export function splitYield(p: { amount: number; days: number; product: ProductId; rates: Rates }): YieldSplit | null {
  const prod = PRODUTOS.find((x) => x.id === p.product)!;
  const base = prod.base === "cdi" ? p.rates.cdi : p.rates.poupanca;
  if (base == null || p.rates.ipca == null || !(p.amount > 0) || !(p.days > 0)) return null;
  const years = p.days / 365;
  const g = prod.base === "cdi" ? cdiGross(base, prod.pct, approxBusinessDays(p.days)) : Math.pow(1 + base, years) - 1;
  const taxRate = prod.ir === "regressivo" ? irRate(p.days) : prod.ir === "lci" ? p.rates.lciTax : 0;
  const gross = p.amount * g, tax = gross * taxRate, net = gross - tax;
  const real = (p.amount + net) / Math.pow(1 + p.rates.ipca, years) - p.amount;
  const inflation = net - real;
  const t = gross > 0 ? tax / gross : 0;
  const r = gross > 0 ? Math.max(0, real / gross) : 0;
  return { gross, tax, taxRate, net, inflation, real, share: { tax: t, real: r, inflation: 1 - t - r } };
}

/** Raios (0 a 1) das três peças: a área de cada uma é proporcional à fatia que representa. */
export function coinRadii(s: YieldShare) {
  return { r1: Math.sqrt(Math.max(0, s.real)), r2: Math.sqrt(Math.max(0, 1 - s.tax)) };
}
