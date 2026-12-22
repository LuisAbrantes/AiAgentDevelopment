import Link from "next/link";
import { cdiPctAnnual, compareFixedIncome, irRate } from "@/lib/finance";
import { fmtBRL, fmtDateTime, fmtPct } from "@/lib/format";
import { IR5 } from "@/lib/ir-isentos";

const VALOR = 10_000, DIAS = 365, CDB = 1.1, LCI = 0.9;

/** O FinAgent como agulha: um exemplo de pergunta com a conta feita agora, com o CDI do dia, pelo mesmo código que ele usa. */
export function PontoAPonto({ cdi, ipca }: { cdi: { valor: number; ref: string; lido: string } | null; ipca: number | null }) {
  const taxa = cdi ? cdi.valor / 100 : null;
  const conta = taxa == null ? null : compareFixedIncome(VALOR, DIAS, [
    { name: "cdb", kind: "pos_cdi", rate: CDB, taxExempt: false },
    { name: "antiga", kind: "pos_cdi", rate: LCI, taxExempt: true },
    { name: "nova", kind: "pos_cdi", rate: LCI, taxExempt: true, taxRate: IR5 },
  ], { cdi: taxa, ipca: ipca == null ? null : ipca / 100 }).results;
  const r = (n: string) => conta!.find((x) => x.name === n)!;
  const nome: Record<string, string> = { cdb: "o CDB", antiga: "a LCI emitida até 2026", nova: "a LCI emitida em 2027" };

  return (
    <section className="agulha" aria-labelledby="agulha-t">
      <picture className="agulha-arte">
        <source media="(max-width: 860px)" srcSet="/marca/agulha-celular.webp" />
        <img src="/marca/agulha.webp" alt="" loading="lazy" />
      </picture>
      <div className="container agulha-texto"><div>
        <h2 id="agulha-t"><span>Pergunte ao FinAgent.</span> <span>A conta vem ponto a ponto.</span></h2>
        <p>Ele busca a taxa na fonte oficial, faz a conta por código e mostra cada passo. Se o dado não estiver disponível, ele avisa em vez de inventar.</p>
        <Link href="/agente" className="btn btn-primary">Fazer uma pergunta</Link>
      </div></div>
      <div className="container agulha-conta">
        <h3>“CDB de 110% do CDI ou LCI de 90%, por um ano?”</h3>
        {conta && taxa != null && cdi ? (
          <>
            <ol className="pontos">
              <li><span>CDI de hoje</span><b>{fmtPct(cdi.valor)} ao ano</b><small>Banco Central, {cdi.ref}</small></li>
              <li><span>CDB paga {fmtPct(cdiPctAnnual(taxa, CDB) * 100)} e perde {(irRate(DIAS) * 100).toLocaleString("pt-BR")}% de IR</span><b>{fmtBRL(r("cdb").netValue)}</b><small>{fmtBRL(VALOR, 0)} em 1 ano, líquido</small></li>
              <li><span>LCI paga {fmtPct(cdiPctAnnual(taxa, LCI) * 100)}, isenta se emitida até 31/12/2026</span><b>{fmtBRL(r("antiga").netValue)}</b><small>líquido</small></li>
              <li><span>A mesma LCI, emitida em 2027, perde 5% de IR</span><b>{fmtBRL(r("nova").netValue)}</b><small>líquido, Lei 15.588/2026</small></li>
              <li className="no"><span>Nestas taxas, rende mais {nome[conta[0].name]}</span><b>+{fmtBRL(conta[0].netValue - conta[1].netValue)}</b><small>sobre {nome[conta[1].name]}</small></li>
            </ol>
            <p className="fonte">Calculado com o CDI constante por 365 dias, lido em {fmtDateTime(cdi.lido)}. Exemplo educativo, não é recomendação nem oferta.</p>
          </>
        ) : (
          <p className="pontos-off">O CDI do Banco Central está indisponível agora, então o exemplo não aparece. O FinAgent faria o mesmo.</p>
        )}
      </div>
    </section>
  );
}
