"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { compoundInterest } from "@/lib/finance";
import { fmtBRL, fmtBRLCompact, fmtPct } from "@/lib/format";
import type { Cena, P2 } from "./linha3d";

const calmo = () => document.documentElement.dataset.motion === "off" || matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Topo do eixo em números redondos, para a linha crescer na tela quando o valor cresce. */
const redondo = (v: number) => { const b = 10 ** Math.floor(Math.log10(v)); return [1, 1.25, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 8, 10].map((k) => k * b).find((x) => x >= v * 1.05) ?? 12.5 * b; };
/** Marcas do eixo: três a cinco valores redondos abaixo do topo. */
const marcasDe = (topo: number) => { const b = 10 ** Math.floor(Math.log10(topo / 3)), p = [1, 2, 2.5, 5, 10].map((k) => k * b).find((x) => topo / x <= 5.01) ?? 10 * b; return Array.from({ length: Math.floor(topo / p + 1e-9) }, (_, i) => (i + 1) * p); };

/**
 * Juros compostos bordados: a linha laranja é o dinheiro guardado com o rendimento (líquido de IR), os pontos azuis são só o que saiu
 * do bolso, e cada ano prende a linha com um ponto miúdo. Usa o CDI do dia e lib/finance. O SVG vale sem WebGL; o tecido 3D entra por cima.
 */
export function Linha({ cdi, cdiRef, ipca }: { cdi: number | null; cdiRef: string | null; ipca: number | null }) {
  const id = useId();
  const [mes, setMes] = useState(300);
  const [anos, setAnos] = useState(20);
  const [sobre, setSobre] = useState<number | null>(null);
  const [w, setW] = useState(1000);
  const [tem3d, setTem3d] = useState(false);
  const caixa = useRef<HTMLDivElement>(null), tela = useRef<HTMLCanvasElement>(null);
  const motor = useRef<{ desenha: (e: Cena) => void; fim: () => void } | null>(null);
  const prog = useRef(1), estado = useRef<Cena | null>(null);

  const serie = useMemo(() => {
    if (cdi == null) return null;
    return Array.from({ length: anos + 1 }, (_, a) => {
      if (!a) return { guardado: 0, liquido: 0, real: 0 as number | null };
      const r = compoundInterest({ initial: 0, monthly: mes, annualRate: cdi / 100, months: a * 12, annualInflation: ipca == null ? undefined : ipca / 100 });
      return { guardado: r.invested, liquido: r.netValue, real: r.realNetValue };
    });
  }, [cdi, ipca, mes, anos]);

  const h = w < 560 ? 340 : 500, m = { l: 14, r: w < 560 ? 26 : 44, t: 44, b: 40 };
  const topo = serie ? redondo(serie[anos].liquido) : 1;
  const X = (a: number) => m.l + (a / anos) * (w - m.l - m.r), Y = (v: number) => m.b + (v / topo) * (h - m.t - m.b);
  const pontos = useMemo(() => {
    if (!serie) return null;
    const liq: P2[] = serie.map((s, a) => ({ x: X(a), y: Y(s.liquido) }));
    return { liq, gua: serie.map((s, a) => ({ x: X(a), y: Y(s.guardado) })) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serie, w, h, topo]);
  const foco = Math.min(sobre ?? anos, anos);

  if (pontos) estado.current = { w, h, linha: pontos.liq, guardado: pontos.gua, anos: pontos.liq.slice(1, -1).filter((_, i) => anos <= 15 || (i + 1) % (w < 560 ? 5 : 2) === 0), alfinete: pontos.liq[foco], progresso: prog.current };
  useEffect(() => { if (estado.current) motor.current?.desenha({ ...estado.current, progresso: prog.current }); });

  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    let vivo = true, raf = 0, costurou = false;
    const costura = () => {
      if (costurou || !motor.current || !vivo) return;
      costurou = true;
      if (calmo()) return;
      const t0 = performance.now();
      const passo = (agora: number) => {
        const t = Math.min(1, (agora - t0) / 1700); prog.current = 1 - Math.pow(1 - t, 3);
        if (estado.current) motor.current?.desenha({ ...estado.current, progresso: prog.current });
        if (t < 1 && vivo) raf = requestAnimationFrame(passo);
      };
      prog.current = 0; raf = requestAnimationFrame(passo);
    };
    let visivel = false;
    const perto = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      perto.disconnect();
      try {
        const { criaLinha } = await import("./linha3d");
        if (!vivo || !tela.current) return;
        motor.current = criaLinha(tela.current, () => { setTem3d(true); if (visivel) costura(); });
        if (estado.current) motor.current.desenha(estado.current);
      } catch { /* sem WebGL: fica o SVG */ }
    }, { rootMargin: "500px 0px" });
    const dentro = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel && tela.current?.dataset.pronto) costura(); }, { threshold: 0.35 });
    perto.observe(el); dentro.observe(el);
    return () => { vivo = false; cancelAnimationFrame(raf); ro.disconnect(); perto.disconnect(); dentro.disconnect(); motor.current?.fim(); motor.current = null; };
  }, []);

  const caminho = (p: P2[]) => p.map((q, i) => `${i ? "L" : "M"}${q.x.toFixed(1)} ${(h - q.y).toFixed(1)}`).join("");
  const marcas = marcasDe(topo);
  const passoAno = anos <= 6 ? 1 : anos <= 12 ? 2 : 5;
  const fim = serie?.[anos], f = serie?.[foco];

  return (
    <section className="linha" aria-labelledby={`${id}-t`}>
      <div className="container">
        <div className="linha-cab">
          <h2 id={`${id}-t`}>Ponto miúdo, todo mês, vira costura longa.</h2>
          <p>Guarde um pouco todo mês e deixe o tempo trabalhar. Mude o valor e o prazo.</p>
        </div>
        {serie && pontos && fim && f ? (
          <>
            <div className="linha-regua">
              <div><label htmlFor={`${id}-m`}>Por mês: <strong>{fmtBRL(mes, 0)}</strong></label>
                <input id={`${id}-m`} type="range" min={50} max={2000} step={50} value={mes} onChange={(e) => setMes(+e.target.value)} aria-valuetext={fmtBRL(mes, 0)} /></div>
              <div><label htmlFor={`${id}-a`}>Durante: <strong>{anos === 1 ? "1 ano" : `${anos} anos`}</strong></label>
                <input id={`${id}-a`} type="range" min={1} max={30} step={1} value={anos} onChange={(e) => { setAnos(+e.target.value); setSobre(null); }} aria-valuetext={`${anos} anos`} /></div>
            </div>
            <div className={`linha-pano${tem3d ? " tem-3d" : ""}`} ref={caixa} style={{ height: h }}
              onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setSobre(Math.max(1, Math.min(anos, Math.round(((e.clientX - r.left - m.l) / (w - m.l - m.r)) * anos)))); }}
              onPointerLeave={() => setSobre(null)}>
              <canvas ref={tela} data-pronto={tem3d || undefined} aria-hidden />
              <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img"
                aria-label={`Guardando ${fmtBRL(mes, 0)} por mês durante ${anos} anos a 100% do CDI: ${fmtBRL(fim.guardado, 0)} guardados viram ${fmtBRL(fim.liquido, 0)} líquidos de IR.`}>
                {marcas.map((v) => <g key={v}><path className="linha-giz" d={`M0 ${h - Y(v)}H${w}`} /><text x={m.l} y={h - Y(v) - 7}>{fmtBRLCompact(v)}</text></g>)}
                {Array.from({ length: Math.floor(anos / passoAno) }, (_, i) => (i + 1) * passoAno).map((a) => <text key={a} x={X(a)} y={h - 12} textAnchor="middle">{a === passoAno ? `${a} ${a === 1 ? "ano" : "anos"}` : a}</text>)}
                <g className="linha-svg"><path className="g" d={caminho(pontos.gua)} /><path className="l" d={caminho(pontos.liq)} /></g>
              </svg>
              {sobre != null && sobre < anos && (
                <p className="linha-dica" style={{ left: Math.max(96, Math.min(w - 96, pontos.liq[foco].x)), bottom: Math.min(h - 78, pontos.liq[foco].y + 52) }}>
                  <strong>{fmtBRL(f.liquido, 0)}</strong> em {foco} {foco === 1 ? "ano" : "anos"}
                </p>
              )}
            </div>
            <dl className="linha-soma" aria-live="polite">
              <div className="g"><dt>Você guardou</dt><dd>{fmtBRL(fim.guardado, 0)}</dd></div>
              <div className="l"><dt>Virou, já sem o IR</dt><dd>{fmtBRL(fim.liquido, 0)}</dd></div>
              <div><dt>Em poder de compra de hoje</dt><dd>{fim.real == null ? "indisponível" : fmtBRL(fim.real, 0)}</dd></div>
            </dl>
            <p className="fonte">
              100% do CDI de {fmtPct(cdi)} ao ano, referência {cdiRef}, Banco Central{ipca != null && <>; IPCA de 12 meses de {fmtPct(ipca)}</>}. Taxas mantidas constantes por todo o prazo, o que não acontece na vida real. Simulação educativa, sem promessa de rentabilidade.
            </p>
          </>
        ) : <p className="notice">O CDI do Banco Central está indisponível agora, então não mostramos a simulação.</p>}
      </div>
    </section>
  );
}
