"use client";

import Link from "next/link";
import { fmtBRL, fmtNum } from "@/lib/format";
import { IR5 } from "@/lib/ir-isentos";
import { PRAZOS, splitYield, type ProductId } from "@/lib/real-yield";
import { useReal } from "./RealContext";

const LINHAS: Array<{ id: string; nome: string; detalhe: string; product: ProductId; lciTax: number }> = [
  { id: "cdb110", nome: "CDB 110% do CDI", detalhe: "imposto pela tabela regressiva", product: "cdb110", lciTax: 0 },
  { id: "lci26", nome: "LCI 90% do CDI", detalhe: "emitida até 31/12/2026, isenta", product: "lci90", lciTax: 0 },
  { id: "lci27", nome: "LCI 90% do CDI", detalhe: "emitida a partir de 2027, 5% de imposto", product: "lci90", lciTax: IR5 },
  { id: "cdb100", nome: "CDB 100% do CDI", detalhe: "imposto pela tabela regressiva", product: "cdb100", lciTax: 0 },
  { id: "poupanca", nome: "Poupança", detalhe: "isenta", product: "poupanca", lciTax: 0 },
];

/** O mesmo dinheiro em cinco lugares: a barra inteira é o rendimento bruto; a parte em latão é o ganho real. */
export function Comparison() {
  const { amount, days, setDays, rates } = useReal();
  const rows = LINHAS.map((l) => ({ ...l, r: splitYield({ amount, days, product: l.product, rates: { ...rates, lciTax: l.lciTax } }) }))
    .filter((l) => l.r)
    .sort((a, b) => b.r!.real - a.r!.real);
  const max = Math.max(...rows.map((l) => l.r!.gross), 1);
  const prazo = PRAZOS.find((p) => p.days === days)!.nome;

  return (
    <section className="lp-sec lp-comp" id="comparar">
      <div className="lp-wrap">
        <div className="lp-comp-topo">
          <h2>O mesmo dinheiro em cinco lugares</h2>
          <div>
            <p>
              {fmtBRL(amount, 0)} por {prazo}. A barra inteira é o que rende. A parte dourada é o que fica com você.
            </p>
            <div className="lp-prazos" role="group" aria-label="Prazo da comparação">
              {PRAZOS.map((p) => (
                <button key={p.days} type="button" aria-pressed={p.days === days} onClick={() => setDays(p.days)}>{p.nome}</button>
              ))}
            </div>
          </div>
        </div>

        {rows.length === 0 ? (
          <p className="lp-vazio">O Banco Central não respondeu agora. Sem as taxas do dia, não mostramos a comparação. Tente de novo em alguns minutos.</p>
        ) : (
          <table className="lp-tabela">
            <thead>
              <tr>
                <th scope="col">Onde</th>
                <th scope="col" className="lp-th-barra"><span className="sr-only">Divisão do rendimento</span></th>
                <th scope="col" className="n">Rende</th>
                <th scope="col" className="n"><b className="lp-cor" data-peca="imposto" />Imposto</th>
                <th scope="col" className="n"><b className="lp-cor" data-peca="inflacao" />Inflação</th>
                <th scope="col" className="n"><b className="lp-cor" data-peca="real" />Ganho real</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ id, nome, detalhe, r }) => (
                <tr key={id}>
                  <th scope="row">{nome}<small>{detalhe}</small></th>
                  <td className="lp-td-barra" aria-hidden>
                    <span className="lp-barra" style={{ width: `${(r!.gross / max) * 100}%` }}>
                      {r!.share.real > 0 && <i data-peca="real" style={{ flexGrow: r!.share.real }} />}
                      <i data-peca="inflacao" style={{ flexGrow: r!.share.inflation }} />
                      {r!.share.tax > 0 && <i data-peca="imposto" style={{ flexGrow: r!.share.tax }} />}
                    </span>
                  </td>
                  <td className="n" data-t="Rende">{fmtNum(r!.gross)}</td>
                  <td className="n" data-t="Imposto">{fmtNum(r!.tax)}</td>
                  <td className="n" data-t="Inflação">{fmtNum(r!.inflation)}</td>
                  <td className="n lp-real">{fmtBRL(r!.real)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="lp-nota">
          <strong>Por que a LCI aparece duas vezes.</strong> A Lei 15.588/2026 cobra 5% de imposto sobre LCI, LCA, CRI e CRA emitidas a
          partir de 1º/01/2027. As emitidas até 31/12/2026 seguem isentas até o vencimento.{" "}
          <Link href="/investimentos#simulador-oferta">Simular uma oferta</Link>
        </p>
      </div>
    </section>
  );
}
