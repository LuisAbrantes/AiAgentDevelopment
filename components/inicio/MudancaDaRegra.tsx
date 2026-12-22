import Link from "next/link";
import { addDaysYmd, businessDaysBetween, isBusinessDay, todaySP } from "@/lib/calendar";
import { IR5, IR5_INICIO, ir5EmVigor } from "@/lib/ir-isentos";

const INICIO = "2026-12-01", FIM = "2027-01-29";

/** Contagem em dias úteis até o IR de 5% em LCI e LCA. Cada lâmina é um dia; a partir de 2027, 5% dela se separa. */
export function MudancaDaRegra() {
  const hoje = todaySP();
  const emVigor = ir5EmVigor();
  const faltam = emVigor ? 0 : businessDaysBetween(hoje, IR5_INICIO);
  const dias: string[] = [];
  for (let d = INICIO; d <= FIM; d = addDaysYmd(d, 1)) if (isBusinessDay(d)) dias.push(d);
  const W = 1000, H = 300, dx = W / dias.length, alt = 210, corte = alt * IR5;
  const virada = dias.findIndex((d) => d >= IR5_INICIO) * dx;
  return (
    <section className="regra" id="ir-lci-lca-2027" aria-labelledby="ir5-h">
      <div className="container regra-grade">
        <div>
          <h2 id="ir5-h">
            {emVigor ? "LCI e LCA novas pagam 5% de imposto." : faltam === 1 ? "Falta 1 dia útil para LCI nova pagar imposto." : `Faltam ${faltam} dias úteis para LCI nova pagar imposto.`}
          </h2>
          <p>
            A Lei 15.588/2026 (antigo PL 6.155/2026), sancionada em 16/12/2026, cobra 5% de IR na fonte sobre o rendimento de LCI, LCA, CRI e CRA
            emitidos a partir de 1º/01/2027, em qualquer prazo. Os emitidos até 31/12/2026 continuam isentos até o vencimento.
          </p>
          <p>Debêntures incentivadas e poupança seguem isentas. Os simuladores e o FinAgent já mostram as duas situações.</p>
          <p><Link href="/investimentos#simulador-oferta" className="btn btn-primary">Simular uma oferta</Link></p>
        </div>
        <figure className="regra-fig">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Dias úteis de dezembro de 2026 e janeiro de 2027. A partir de janeiro, 5% de cada lâmina se separa: é o imposto.">
            {dias.map((d, i) => {
              const novo = d >= IR5_INICIO, x = i * dx, foi = d < hoje;
              return (
                <g key={d}>
                  {novo && <rect x={x} y={18} width={dx * 0.86} height={corte} fill="var(--cor-parado)" />}
                  <rect x={x} y={novo ? 18 + corte + 26 : 18} width={dx * 0.86} height={novo ? alt - corte : alt} fill="var(--cor-cdi)" opacity={foi && !emVigor ? 0.22 : 1} />
                </g>
              );
            })}
            <text x={0} y={H - 8}>dez 2026: isenta</text>
            <text x={virada} y={H - 8}>jan 2027: 5% de IR</text>
          </svg>
        </figure>
      </div>
    </section>
  );
}
