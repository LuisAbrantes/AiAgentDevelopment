import Link from "next/link";
import { compareFixedIncome } from "@/lib/tools";
import { IR5 } from "@/lib/ir-isentos";
import type { MacroIndicator } from "@/lib/market";
import { PerguntaForm } from "./PerguntaForm";
import { LacoDaMarca } from "@/components/marca/LacoDaMarca";

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const pct = (v: number) => `${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
const PERGUNTA = "Vale mais um CDB de 110% do CDI ou uma LCI de 90% do CDI, por um ano?";

/** FinAgent: a pergunta abre o chat; o exemplo é calculado na hora com as mesmas funções do agente. */
export function Pergunte({ cdi, ipca }: { cdi: MacroIndicator | null; ipca: MacroIndicator | null }) {
  const p = cdi && ipca ? { amount: 10000, days: 365, cdi: cdi.value / 100, cdbPct: 1.1, lciPct: 0.9, ipca: ipca.value / 100 } : null;
  const antes = p && compareFixedIncome(p), depois = p && compareFixedIncome({ ...p, lciTax: IR5 });
  const linhas = antes && depois ? [
    { nome: "CDB 110%", r: antes.cdb },
    { nome: "LCI 90%, emitida em 2026", r: antes.lci },
    { nome: "LCI 90%, emitida em 2027", r: depois.lci },
  ] : [];
  const melhor = linhas.length ? Math.max(...linhas.map((l) => l.r.net)) : 0;
  return (
    <section className="pergunte" aria-labelledby="pergunte-t">
      <div className="container pergunte-topo">
        <div>
          <h2 id="pergunte-t">Pergunte. Ele mostra a conta.</h2>
          <p className="lead">
            O FinAgent busca a taxa do dia, calcula e explica cada passo: o valor bruto, o que o imposto leva e o que a inflação leva.
            Quando um dado não está disponível, ele avisa.
          </p>
          <PerguntaForm />
          <p className="pergunte-aviso">O FinAgent é uma inteligência artificial educacional. Não recomenda compra nem venda. <Link href="/agente">Abrir a conversa completa</Link></p>
        </div>
        <LacoDaMarca />
      </div>
      <div className="container conta">
        <p className="conta-p">{PERGUNTA}</p>
        {linhas.length ? (
          <>
            <div className="table-wrap">
              <table>
                <thead><tr><th scope="col">R$ 10 mil por um ano</th><th scope="col" className="num">Rende</th><th scope="col" className="num">Imposto</th><th scope="col" className="num">Líquido</th><th scope="col" className="num">Acima da inflação</th></tr></thead>
                <tbody>
                  {linhas.map(({ nome, r }) => (
                    <tr key={nome} className={r.net === melhor ? "is-melhor" : undefined}>
                      <th scope="row">{nome}</th>
                      <td className="num" data-r="Rende">{brl.format(r.gross)}</td>
                      <td className="num" data-r="Imposto">{r.ir > 0 ? brl.format(r.ir) : "isenta"}</td>
                      <td className="num" data-r="Líquido"><strong>{brl.format(r.net)}</strong></td>
                      <td className="num" data-r="Acima da inflação">{pct(r.realAnnual * 100)} ao ano</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="conta-nota">Exemplo calculado agora, com CDI de {pct(cdi!.value)} ({cdi!.referenceDate}) e IPCA de {pct(ipca!.value)} em 12 meses ({ipca!.referenceDate}), Banco Central. Supõe a taxa constante no ano. Compare também o emissor, o prazo e a cobertura do FGC.</p>
          </>
        ) : <p className="muted">O CDI ou o IPCA está indisponível agora, então não dá para mostrar esta conta.</p>}
      </div>
    </section>
  );
}
