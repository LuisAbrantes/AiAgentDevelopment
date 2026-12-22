"use client";

import { useEffect, useId, useRef, useState } from "react";
import { fmtBRL, fmtPct } from "@/lib/format";
import { presentValue } from "@/lib/finance";

const VALOR = 10_000;
const MAX = 10;
const QUADROS = 28;
const FPS = 10;

/**
 * Dinheiro parado: quanto mais anos na gaveta, maior o rasgo no tecido.
 * O rasgo é um vídeo curto percorrido pela régua; o valor dentro dele é a perda de poder de compra
 * (valor presente de R$ 10 mil descontado do IPCA de 12 meses do Banco Central, mantido constante).
 */
export function Furo({ ipca, ipcaRef }: { ipca: number | null; ipcaRef: string | null }) {
  const id = useId();
  const [anos, setAnos] = useState(5);
  const video = useRef<HTMLVideoElement>(null);
  const alvo = useRef(anos);
  const caixa = useRef<HTMLDivElement>(null);
  alvo.current = anos;

  // Carrega o vídeo só perto da seção e leva o quadro até o ponto da régua, com um leve atraso de pano
  useEffect(() => {
    const v = video.current, el = caixa.current;
    if (!v || !el) return;
    let raf = 0, pos = alvo.current / MAX, vivo = false;
    const calmo = () => document.documentElement.dataset.motion === "off" || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const passo = () => {
      raf = requestAnimationFrame(passo);
      const quer = alvo.current / MAX;
      if (Math.abs(quer - pos) < 0.002 && Math.abs(v.currentTime - tempo(quer)) < 0.02) return;
      pos = calmo() ? quer : pos + (quer - pos) * 0.16;
      if (!v.seeking && v.readyState >= 1) v.currentTime = tempo(pos);
    };
    const tempo = (p: number) => (Math.round(p * (QUADROS - 1)) + 0.5) / FPS;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !vivo) {
        vivo = true;
        v.src = matchMedia("(max-width: 760px)").matches ? "/marca/rasgo-celular.mp4" : "/marca/rasgo.mp4";
        v.load();
      }
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(passo);
    }, { rootMargin: "600px 0px" });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, []);

  const sobra = ipca == null ? null : presentValue(VALOR, ipca / 100, anos);
  const perda = sobra == null ? null : VALOR - sobra;

  return (
    <section className="furo" aria-labelledby={`${id}-t`}>
      <div className="container furo-texto">
        <h2 id={`${id}-t`}>Dinheiro parado é furo no bolso.</h2>
        <p>A nota continua na gaveta, mas compra menos a cada ano. Puxe a fita e veja o tamanho do rasgo em {fmtBRL(VALOR, 0)}.</p>
      </div>
      <div className="furo-pano" ref={caixa}>
        <picture>
          <source media="(max-width: 760px)" srcSet="/marca/rasgo-celular.webp" />
          <img src="/marca/rasgo.webp" alt="" loading="lazy" />
        </picture>
        <video ref={video} muted playsInline preload="none" tabIndex={-1} aria-hidden />
        <p className="furo-valor" style={{ opacity: anos ? 1 : 0, ["--t" as string]: anos / MAX }} aria-hidden>
          {perda == null ? "indisponível" : <>−{fmtBRL(perda, 0)}</>}
        </p>
      </div>
      <div className="container furo-regua">
        <div>
          <label htmlFor={`${id}-r`}>Tempo parado: <strong>{anos === 0 ? "nenhum" : anos === 1 ? "1 ano" : `${anos} anos`}</strong></label>
          <input id={`${id}-r`} type="range" min={0} max={MAX} step={1} value={anos} onChange={(e) => setAnos(+e.target.value)}
            aria-valuetext={sobra == null ? `${anos} anos` : `${anos} anos: ${fmtBRL(VALOR, 0)} passam a comprar o que ${fmtBRL(sobra, 0)} compram hoje`} />
        </div>
        <div aria-live="polite">
          {sobra == null || ipca == null ? (
            <p>O IPCA do Banco Central está indisponível agora, então não mostramos a perda.</p>
          ) : (
            <>
              <p className="furo-conclusao">{anos === 0 ? <>Hoje, {fmtBRL(VALOR, 0)} compram {fmtBRL(VALOR, 0)}.</> : <>{anos === 1 ? "Depois de 1 ano" : `Depois de ${anos} anos`}, compram o que {fmtBRL(sobra, 0)} compram hoje.</>}</p>
              <p className="fonte">IPCA de 12 meses: {fmtPct(ipca)}, referência {ipcaRef}, Banco Central. Simulação com essa inflação constante, não é previsão.</p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
