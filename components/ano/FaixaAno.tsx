import { getAnoUtil } from "@/lib/ano";
import type { FaixaId } from "@/lib/ano-util";
import { COR, compor, contorno } from "./geometria";

const VB = { w: 1440, h: 200 };

/** Recorte da peça do ano para o topo das páginas internas: as mesmas lâminas, só com as séries do assunto. */
export async function FaixaAno({ ids, real = true, legenda }: { ids: FaixaId[]; real?: boolean; legenda: string }) {
  const ano = await getAnoUtil().catch(() => null);
  const comp = ano ? compor(ano, ids, 0.62 / (ids.length + 1.4)) : null;
  const temDado = comp?.faixas.some((f) => f.nominal);
  if (!ano || !comp || !temDado) {
    return <div className="faixa-ano is-vazia"><p className="container">As séries do ano estão indisponíveis agora.</p></div>;
  }
  const n = ano.dias.length - 1;
  const usaReal = real && Boolean(ano.precos);
  const ate = ano.dias[n].split("-").reverse().join("/");
  return (
    <figure className="faixa-ano">
      <svg viewBox={`0 0 ${VB.w} ${VB.h}`} preserveAspectRatio="none" aria-hidden>
        <defs><pattern id="faixa-dias" width={VB.w / n} height="10" patternUnits="userSpaceOnUse"><path d="M0 0V10" stroke="#fff" strokeWidth="1.1" /></pattern></defs>
        {comp.faixas.map((f) => {
          const vs = usaReal ? f.real ?? f.nominal : f.nominal;
          if (!vs) return null;
          const d = contorno(comp, f, vs, VB.w, VB.h, 0, VB.w);
          return <g key={f.id}><path d={d} fill={COR[f.id]} /><path d={d} fill="url(#faixa-dias)" opacity="0.45" /></g>;
        })}
      </svg>
      <figcaption className="container">
        {comp.faixas.filter((f) => f.nominal).map((f) => <span key={f.id}><i className={`cor-${f.id}`} aria-hidden />{f.nome}</span>)}
        <span className="faixa-leg">{legenda} Últimos {n} dias úteis, até {ate}{usaReal ? ", descontada a inflação" : ""}. Fontes: Banco Central e B3.</span>
      </figcaption>
    </figure>
  );
}
