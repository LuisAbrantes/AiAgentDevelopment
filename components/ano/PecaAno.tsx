"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { AnoUtil } from "@/lib/ano-util";
import type { Cena, Projecao } from "./cena";
import { COR, compor, contorno, topoDaFaixa, type FaixaComposta } from "./geometria";
import { useSemMovimento } from "./useSemMovimento";

const reais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const porExtenso = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const curta = (iso: string) => iso.split("-").reverse().join("/");
const mes = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });
const data = (iso: string) => new Date(`${iso}T12:00:00Z`);
const BASE = 1000;
const VB = { w: 1440, h: 520 };

/** Afasta rótulos que cairiam um sobre o outro, sem trocar a ordem deles. */
function espacar(ys: number[], min: number, teto: number) {
  const ordem = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  for (let k = 1; k < ordem.length; k++) ordem[k].y = Math.max(ordem[k].y, ordem[k - 1].y + min);
  const passou = (ordem.at(-1)?.y ?? 0) - teto;
  if (passou > 0) for (let k = ordem.length - 1; k >= 0; k--) ordem[k].y = Math.min(ordem[k].y, teto - (ordem.length - 1 - k) * min);
  const out = [...ys];
  for (const o of ordem) out[o.i] = o.y;
  return out;
}

/**
 * O que aconteceu com R$ 1.000 nos últimos 252 dias úteis, em cinco destinos.
 * O SVG sai pronto do servidor (vale sem JavaScript e sem WebGL); a cena 3D entra por cima quando dá.
 */
export function PecaAno({ ano }: { ano: AnoUtil }) {
  const comp = useMemo(() => compor(ano), [ano]);
  const n = ano.dias.length - 1;
  const temReal = Boolean(ano.precos);
  const [real, setReal] = useState(temReal);
  const [dia, setDia] = useState(n);
  const [foco, setFoco] = useState<number | null>(null);
  const [em3d, setEm3d] = useState(false);
  const semMovimento = useSemMovimento();
  const palco = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const cena = useRef<Cena | null>(null);
  const nomes = useRef<Array<HTMLSpanElement | null>>([]);
  const valores = useRef<Array<HTMLSpanElement | null>>([]);
  const compRef = useRef(comp);
  const mov = useRef(semMovimento);

  useEffect(() => {
    let vivo = true;
    const el = tela.current;
    // Sem WebGL 2 o SVG continua valendo; testar antes evita baixar o Three.js à toa
    if (!el || !document.createElement("canvas").getContext("webgl2")) return;
    const aoProjetar = (p: Projecao) => {
      const alt = palco.current?.clientHeight ?? 0;
      const ys = espacar(p.fim.map((r) => r.y), 40, alt - 22);
      p.inicio.forEach((r, i) => { const s = nomes.current[i]; if (s) s.style.transform = `translate(${r.x}px, ${r.y}px) translateY(-50%)`; });
      p.fim.forEach((r, i) => { const s = valores.current[i]; if (s) s.style.transform = `translate(${r.x + 14}px, ${ys[i]}px) translateY(-50%)`; });
    };
    import("./cena")
      .then(({ criarCena }) => {
        if (!vivo) return;
        const c = criarCena(el, compRef.current, { parado: mov.current, aoProjetar });
        cena.current = c;
        setEm3d(true);
        if (!mov.current && scrollY < innerHeight * 0.6) c.tocar();
      })
      .catch(() => { /* sem WebGL: o SVG continua valendo */ });
    const perdeu = (e: Event) => { e.preventDefault(); cena.current?.descartar(); cena.current = null; setEm3d(false); };
    el.addEventListener("webglcontextlost", perdeu);
    return () => { vivo = false; el.removeEventListener("webglcontextlost", perdeu); cena.current?.descartar(); cena.current = null; };
  }, []);

  useEffect(() => { compRef.current = comp; cena.current?.dados(comp); }, [comp]);
  useEffect(() => { mov.current = semMovimento; cena.current?.parado(semMovimento); }, [semMovimento]);
  useEffect(() => { cena.current?.destaque(foco); }, [foco]);

  const vista = foco ?? dia;
  const valorDe = (f: FaixaComposta) => (real ? f.real : f.nominal)?.[vista] ?? null;
  const alternar = () => { const r = !real; setReal(r); cena.current?.real(r, !semMovimento); };
  const irPara = (d: number) => { setDia(d); cena.current?.ate(d); };
  const apontar = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const r = palco.current!.getBoundingClientRect();
    const px = e.clientX - r.left;
    setFoco(cena.current ? cena.current.diaEm(px) : Math.max(1, Math.min(n, Math.round(((px / r.width - 0.13) / 0.78) * n))));
  };
  const meses = ano.dias.flatMap((d, i) => (i > 0 && d.slice(0, 7) !== ano.dias[i - 1].slice(0, 7) ? [{ i, nome: mes.format(data(d)).replace(".", "") }] : []));
  const parado = comp.faixas.find((f) => f.id === "parado");
  const semDado = comp.faixas.filter((f) => !f.nominal);
  const x0 = VB.w * 0.13;
  // Rótulos do SVG (sem 3D), em % da altura e sem encostar um no outro
  const alturas = espacar(comp.faixas.map((f, i) => (topoDaFaixa(comp, i, valorDe(f) ?? 1) + comp.t / 2) * 100), 10.5, 95);

  return (
    <div className="peca">
      <div ref={palco} className={`peca-palco${em3d ? " em-3d" : ""}`} onPointerMove={apontar} onPointerLeave={() => setFoco(null)}>
        <svg className="peca-svg" viewBox={`0 0 ${VB.w} ${VB.h}`} preserveAspectRatio="none" aria-hidden>
          <defs>
            <pattern id="peca-dias" width={(VB.w - x0) / n} height="10" x={x0} patternUnits="userSpaceOnUse"><path d="M0 0V10" stroke="#fff" strokeWidth="1.1" /></pattern>
          </defs>
          {comp.faixas.map((f) => {
            const vs = (real ? f.real : f.nominal) ?? f.nominal;
            const ate = vs ? vs.map((_, i) => vs[Math.min(i, dia)]) : ano.dias.map(() => 1);
            const d = contorno(comp, f, ate, VB.w, VB.h, x0, VB.w);
            return <g key={f.id}><path d={d} fill={vs ? COR[f.id] : "#dddde0"} /><path d={d} fill="url(#peca-dias)" opacity="0.4" /></g>;
          })}
          {foco !== null && <path d={`M${x0 + ((VB.w - x0) * foco) / n} 0V${VB.h}`} stroke="#131316" strokeWidth="1" />}
        </svg>
        <canvas ref={tela} className="peca-tela" aria-hidden />
        <div className="peca-rotulos" aria-hidden>
          {comp.faixas.map((f, i) => {
            const v = valorDe(f);
            const y0 = (comp.topo + (i + 0.5) * comp.t) * 100;
            return (
              <span key={f.id}>
                <span ref={(el) => { nomes.current[i] = el; }} className={`peca-nome cor-${f.id}${f.nominal ? "" : " sem-dado"}`} style={em3d ? undefined : { top: `${y0}%`, left: 20 }}>{f.nome}</span>
                <span ref={(el) => { valores.current[i] = el; }} className={`peca-valor${v === null ? " sem-dado" : ""}`} style={em3d ? undefined : { top: `${alturas[i]}%`, right: 0 }}>
                  <b>{v === null ? "indisponível" : reais.format(v * BASE)}</b>{f.nome}
                </span>
              </span>
            );
          })}
        </div>
      </div>

      <div className="container peca-pe">
        <div className="peca-linha">
          <label htmlFor="peca-dia">
            <span className="sr-only">Linha do tempo: </span>
            <strong>{porExtenso.format(data(ano.dias[vista]))}</strong>
            <span> dia útil {vista} de {n}</span>
          </label>
          <div className="peca-regua">
            <input id="peca-dia" type="range" min={1} max={n} value={dia} onChange={(e) => irPara(Number(e.target.value))} aria-valuetext={porExtenso.format(data(ano.dias[dia]))} />
            <div className="peca-meses" aria-hidden>{meses.map((m) => <span key={m.i} style={{ left: `${(m.i / n) * 100}%` }}>{m.nome}</span>)}</div>
          </div>
        </div>
        <button type="button" role="switch" aria-checked={real} className="chave" onClick={alternar} disabled={!temReal}>
          <i aria-hidden /> Descontar a inflação
        </button>

        <dl className="peca-lista">
          {comp.faixas.map((f) => {
            const v = valorDe(f);
            return <div key={f.id}><dt><i className={`cor-${f.id}`} aria-hidden />{f.nome}</dt><dd>{v === null ? "indisponível" : reais.format(v * BASE)}</dd></div>;
          })}
        </dl>

        <p className="peca-nota">
          {parado?.nominal ? (real
            ? <>Cada lâmina é um dia útil. A altura mostra quanto {reais.format(BASE)} de {curta(ano.dias[0])} compram, já sem a inflação. O relevo mostra o tamanho do movimento do dia: liso é constante, rugoso oscila.</>
            : <>Sem descontar a inflação, o dinheiro parado vira uma linha reta. Parece que nada aconteceu com ele.</>)
            : <>O IPCA está indisponível agora, então não dá para descontar a inflação nem mostrar o dinheiro parado.</>}
          {semDado.some((f) => f.id !== "parado") && <> Fonte sem resposta agora: {semDado.filter((f) => f.id !== "parado").map((f) => f.nome).join(", ")}.</>}
        </p>
        <p className="peca-fonte">
          Valores brutos, sem imposto nem taxas. Rentabilidade passada não garante rentabilidade futura. Bolsa é o Ibovespa.
          {" "}Dados de {curta(ano.dias[0])} a {curta(ano.dias[n])}{ano.precosAte ? `; IPCA publicado até ${ano.precosAte}` : ""}. Fontes: Banco Central (CDI, poupança, dólar, IPCA) e B3 via Yahoo Finance.
        </p>
      </div>
    </div>
  );
}
