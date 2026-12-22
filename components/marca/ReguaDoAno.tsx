"use client";

import { useEffect, useMemo, useState } from "react";
import { addDaysYmd, isBusinessDay, todaySP } from "@/lib/calendar";
import { LiveClock } from "@/components/brand/LiveClock";
import { MotionToggle } from "@/components/brand/MotionToggle";

const dataLonga = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", timeZone: "UTC" });

function uteisDoAno(ano: string) {
  const dias: string[] = [];
  for (let d = `${ano}-01-01`; d.startsWith(ano); d = addDaysYmd(d, 1)) if (isBusinessDay(d)) dias.push(d);
  return dias;
}

/**
 * Régua do ano: um traço por dia útil, com hoje em destaque. Fica em todas as páginas.
 * O dia é calculado no navegador, porque o HTML pode vir de um cache de outro dia.
 */
export function ReguaDoAno() {
  const [hoje, setHoje] = useState<string | null>(null);
  useEffect(() => {
    const f = () => setHoje(todaySP());
    f();
    const t = setInterval(f, 60_000);
    return () => clearInterval(t);
  }, []);
  const ano = hoje?.slice(0, 4);
  const dias = useMemo(() => (ano ? uteisDoAno(ano) : []), [ano]);
  const passados = hoje ? dias.filter((d) => d <= hoje).length : 0;
  const util = hoje ? isBusinessDay(hoje) : true;
  const traco = (de: number, ate: number) => dias.slice(de, ate).map((d, i) => {
    const k = de + i, virou = k === 0 || dias[k - 1].slice(0, 7) !== d.slice(0, 7);
    return `M${k * 4 + 2} ${virou ? 2 : 7}V20`;
  }).join("");
  return (
    <div className="regua" role="region" aria-label="Régua do ano em dias úteis">
      <p className="regua-dia">
        {hoje ? <><strong>{dataLonga.format(new Date(`${hoje}T12:00:00Z`))}</strong><span>{util ? `dia útil ${passados} de ${dias.length}` : "não é dia útil: hoje o CDI não rende"}</span></> : " "}
      </p>
      <svg className="regua-tracos" viewBox={`0 0 ${Math.max(1, dias.length) * 4} 22`} preserveAspectRatio="none" aria-hidden>
        {hoje && (
          <>
            <path d={traco(passados, dias.length)} className="regua-falta" />
            <path d={traco(0, passados - (util ? 1 : 0))} className="regua-foi" />
            {util && <rect x={(passados - 1) * 4 - 0.5} y="0" width="5" height="22" className="regua-hoje" />}
          </>
        )}
      </svg>
      <span className="regua-hora" title="Horário de Brasília"><LiveClock /></span>
      <MotionToggle />
    </div>
  );
}
