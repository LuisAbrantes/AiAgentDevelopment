import Link from "next/link";

/** Aviso da Lei 15.588/2026 como etiqueta costurada: a data de emissão está escrita na peça. */
export function Etiqueta() {
  return (
    <section className="etiqueta-sec" id="ir-lci-lca-2027" aria-labelledby="ir5-h">
      <div className="container etiqueta-grade">
        <div>
          <h2 id="ir5-h">Antes de comprar LCI ou LCA, leia a etiqueta.</h2>
          <p>
            A Lei 15.588/2026 (antigo PL 6.155/2026), sancionada em 16/12/2026, cobra 5% de IR na fonte, em qualquer prazo, sobre LCI, LCA, CRI e CRA
            emitidos a partir de 1º/01/2027. Debêntures incentivadas e poupança seguem isentas. Os simuladores e o FinAgent já mostram as duas situações.
          </p>
          <Link href="/investimentos#simulador-oferta" className="btn">Simular uma oferta</Link>
        </div>
        <div className="etiqueta">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marca/etiqueta.webp" alt="" loading="lazy" width={1300} height={670} />
          <dl>
            <div><dt>Emitida até 31/12/2026</dt><dd>0% de IR</dd><dd>até o vencimento</dd></div>
            <div><dt>Emitida a partir de 1º/01/2027</dt><dd>5% de IR</dd><dd>na fonte, qualquer prazo</dd></div>
          </dl>
        </div>
      </div>
    </section>
  );
}
