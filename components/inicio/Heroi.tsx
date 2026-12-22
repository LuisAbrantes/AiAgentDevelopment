"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const calmo = () => document.documentElement.dataset.motion === "off" || matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Abertura: o bolso rasgado é costurado uma vez, em quatro pontos que formam o M da marca.
 * A imagem final fica sempre por baixo; o vídeo passa por cima e some quando termina.
 * Sem animação (preferência do sistema ou botão de pausa) ou se o vídeo não tocar, aparece direto o bolso pronto.
 */
export function Heroi() {
  const video = useRef<HTMLVideoElement>(null);
  const [fim, setFim] = useState(false);
  const [vivo, setVivo] = useState(false);
  const [solto, setSolto] = useState(false);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (calmo()) { setFim(true); return; }
    // O arquivo certo depende da largura; escolhido aqui para baixar só um
    v.src = matchMedia("(max-width: 600px)").matches ? "/marca/bolso-celular.mp4" : "/marca/bolso.mp4";
    v.play().catch(() => setFim(true));
    const mo = new MutationObserver(() => { if (calmo()) { v.pause(); setFim(true); } });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
    return () => mo.disconnect();
  }, []);

  // O cabeçalho é transparente sobre o tecido e ganha fundo quando a página rola
  useEffect(() => {
    const topo = document.querySelector(".topo");
    const rolar = () => setSolto(scrollY > innerHeight * 0.55);
    rolar();
    addEventListener("scroll", rolar, { passive: true });
    return () => { removeEventListener("scroll", rolar); topo?.classList.remove("is-solto"); };
  }, []);
  useEffect(() => { document.querySelector(".topo")?.classList.toggle("is-solto", solto); }, [solto]);

  return (
    <section className="heroi" aria-labelledby="heroi-t">
      <div className="heroi-pano" aria-hidden>
        <picture>
          <source media="(max-width: 600px)" srcSet="/marca/bolso-celular.webp" />
          <img src="/marca/bolso.webp" alt="" fetchPriority="high" />
        </picture>
        <video ref={video} className={vivo && !fim ? "is-vivo" : ""} muted playsInline preload="none" tabIndex={-1} onPlaying={() => setVivo(true)} onEnded={() => setFim(true)} onError={() => setFim(true)} />
      </div>
      <div className="container heroi-texto">
        <h1 id="heroi-t">Seu bolso tem conserto.</h1>
        <p>Veja por onde o dinheiro escapa, feche o furo e aprenda a investir com dados oficiais e a conta à mostra.</p>
        <div className="heroi-acoes">
          <Link href="/gestao" className="btn btn-primary">Examinar meu bolso</Link>
          <Link href="/agente" className="heroi-link">Perguntar ao FinAgent</Link>
        </div>
      </div>
    </section>
  );
}
