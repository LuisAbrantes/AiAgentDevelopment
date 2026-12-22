import { addDaysYmd, isBusinessDay } from "@/lib/calendar";
import { simbolosDoDia, type AnoUtil, type SimboloDoDia } from "@/lib/ano-util";
import { COMPRIMENTO, CURSO, LAMINAS } from "./Simbolo";

const NOMES = { bolsa: "Bolsa", cdi: "CDI", poupanca: "Poupança", dolar: "Dólar", parado: "Parado" } as const;
const SEMANAS = 5;
const dm = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;
const pct = (v: number) => `${v > 0 ? "+" : ""}${(v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

function Dia({ s, max, hoje }: { s: SimboloDoDia; max: number; hoje: boolean }) {
  const rotulo = `${dm(s.dia)}: ${LAMINAS.map(({ id }) => `${NOMES[id]} ${s.mov[id] === null ? "indisponível" : pct(s.mov[id]!)}`).join(", ")}`;
  return (
    <div className={hoje ? "cal-dia is-hoje" : "cal-dia"}>
      <svg viewBox="0 0 100 100" role="img" aria-label={rotulo}>
        <title>{rotulo}</title>
        {LAMINAS.map(({ id }, i) => {
          const m = s.mov[id];
          // Escala de raiz: sem ela, o CDI e a inflação sumiriam ao lado da bolsa
          const y = CURSO / 2 - (m === null ? 0 : (Math.sign(m) * Math.sqrt(Math.abs(m) / max) * CURSO) / 2);
          return <rect key={id} className={m === null ? "lam-vazia" : `lam lam-${id}`} x={i * 20} y={y.toFixed(2)} width={20.2} height={COMPRIMENTO} />;
        })}
      </svg>
      <span>{dm(s.dia)}</span>
    </div>
  );
}

/** Cinco semanas de dias úteis. Cada dia tem o seu símbolo, desenhado com os números reais daquele dia. */
export function CalendarioDeSimbolos({ ano }: { ano: AnoUtil | null }) {
  const simbolos = ano && simbolosDoDia(ano, SEMANAS * 5);
  if (!simbolos?.length) return <p className="cal-nota">Os símbolos do dia estão indisponíveis agora: falta o IPCA ou as cotações.</p>;
  const porDia = new Map(simbolos.map((s) => [s.dia, s]));
  const ultimo = simbolos[simbolos.length - 1].dia;
  const max = Math.max(...simbolos.flatMap((s) => Object.values(s.mov).map((v) => Math.abs(v ?? 0))), 0.001);
  const segunda = addDaysYmd(ultimo, -((new Date(`${ultimo}T12:00:00Z`).getUTCDay() + 6) % 7) - 7 * (SEMANAS - 1));
  const celulas = Array.from({ length: SEMANAS * 5 }, (_, i) => addDaysYmd(segunda, Math.floor(i / 5) * 7 + (i % 5)));
  return (
    <figure className="cal">
      <div className="cal-grade">
        {celulas.map((d) => {
          const s = porDia.get(d);
          if (s) return <Dia key={d} s={s} max={max} hoje={d === ultimo} />;
          return <div key={d} className="cal-dia is-vazio">{d <= ultimo && !isBusinessDay(d) ? <span>{dm(d)} feriado</span> : <span aria-hidden>{dm(d)}</span>}</div>;
        })}
      </div>
      <figcaption className="cal-nota">
        Cada dia útil tem o seu símbolo. A altura de cada lâmina mostra quanto aquele destino andou em 21 dias úteis, já sem a inflação, em escala de raiz.
      </figcaption>
    </figure>
  );
}
