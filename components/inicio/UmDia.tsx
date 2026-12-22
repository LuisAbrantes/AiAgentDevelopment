"use client";

import { useState } from "react";
import { cdiGross, irRate, netYield } from "@/lib/finance";
import { useMoneyInput } from "../useMoneyInput";

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const PRAZO_IR = 365;

/** Um dia útil visto de perto: quanto o CDI rende, quanto o imposto e a inflação levam, quanto sobra. Taxas em % ao ano. */
export function UmDia({ cdi, ipca, fonte }: { cdi: number; ipca: number; fonte: string }) {
  const [valor, setValor] = useState(10000);
  const campo = useMoneyInput({ value: valor, onChange: (v) => setValor(v ?? 0), min: 0, max: 1e9, step: 1000, decimals: 0 });
  // IR de quem resgata depois de um ano; sem IOF, porque passou de 30 dias
  const { gross, ir } = netYield(valor * cdiGross(cdi / 100, 1, 1), PRAZO_IR);
  const inflacao = valor * (Math.pow(1 + ipca / 100, 1 / 252) - 1);
  const sobra = gross - ir - inflacao;
  const aliquota = (irRate(PRAZO_IR) * 100).toLocaleString("pt-BR");
  const parte = (v: number) => (gross > 0 ? `${Math.max(0, (v / gross) * 100)}%` : "0%");
  return (
    <div className="umdia-grade">
      <div>
        <h2 id="umdia-t" className="umdia-frase">
          Um dia útil de{" "}
          <span className="umdia-campo"><label htmlFor="umdia-v" className="sr-only">Valor em reais</label>R$&nbsp;<input id="umdia-v" {...campo} size={Math.max(3, String(campo.value).length)} /></span>{" "}
          no CDI rende {brl.format(gross)}.
        </h2>
        <p className="umdia-resto">
          O imposto leva {brl.format(ir)}. A inflação leva {brl.format(inflacao)}. {sobra >= 0 ? "Sobram" : "Faltam"} <strong>{brl.format(Math.abs(sobra))}</strong>{sobra >= 0 ? " de ganho de verdade." : " para empatar com os preços."}
        </p>
        <p className="umdia-resto">Na gaveta, o mesmo dia custa {brl.format(inflacao)}.</p>
        <p className="umdia-nota">
          CDI de {cdi.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}% e IPCA de {ipca.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}% ao ano, divididos em 252 dias úteis. IR de {aliquota}%, de quem resgata depois de um ano. {fonte} Não é promessa de rendimento.
        </p>
      </div>
      <div className="umdia-lamina" aria-hidden>
        <div className="umdia-parte p-sobra" style={{ height: parte(sobra) }}><span>sobra</span></div>
        <div className="umdia-parte p-inflacao" style={{ height: parte(inflacao) }}><span>inflação</span></div>
        <div className="umdia-parte p-ir" style={{ height: parte(ir) }}><span>imposto</span></div>
      </div>
    </div>
  );
}
