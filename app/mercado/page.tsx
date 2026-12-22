import type { Metadata } from "next";
import Link from "next/link";
import { FaixaAno } from "@/components/ano/FaixaAno";
import { LiveTapeSection } from "@/components/brand/TickerTape";
import { MarketDashboard } from "@/components/MarketDashboard";
import { MarketMap } from "@/components/MarketMap";
import { MarketPulse } from "@/components/pulse/MarketPulse";
import { FearGreed } from "@/components/sentiment/FearGreed";
import { RateSurfaceSection } from "@/components/home/RateSurfaceSection";
import { Lab } from "@/components/lab/Lab";
import { Learn } from "@/components/learn/Learn";

export const revalidate = 30;
export const metadata: Metadata = {
  title: "Mercado ao vivo",
  description: "Juros, dólar, bolsa e cripto ao vivo, termômetro de medo e ganância, mapa das ações, laboratório de simulações e conceitos na prática.",
};

const SECOES = [
  ["painel", "Painel"], ["medo-e-ganancia", "Medo e ganância"], ["ao-vivo", "Bolsas e curva"], ["mapa", "Mapa das ações"],
  ["superficie-3d", "Juros compostos"], ["laboratorio", "Laboratório"], ["na-pratica", "Na prática"],
];

export default function MarketPage() {
  return (
    <>
      <section className="page-head">
        <div className="container">
          <h1>O mercado agora</h1>
          <p className="lead">Juros, câmbio, bolsa e cripto com a fonte e a hora de cada número. Os painéis atualizam sozinhos enquanto a página está aberta.</p>
          <nav className="toc" aria-label="Nesta página">{SECOES.map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}</nav>
        </div>
        <FaixaAno ids={["bolsa", "dolar"]} real={false} legenda="Ibovespa e dólar em variação nominal." />
      </section>
      <LiveTapeSection />

      <section className="section-tight" id="painel">
        <div className="container"><h2>Juros, dólar, bolsa e cripto</h2><MarketDashboard /></div>
      </section>
      <section className="section-tight" id="medo-e-ganancia">
        <div className="container">
          <h2>Medo ou ganância?</h2>
          <p className="muted">0 é medo extremo, 100 é ganância extrema.</p>
          <FearGreed />
        </div>
      </section>
      <section className="section-tight" id="ao-vivo">
        <div className="container"><h2>Bolsas abertas, dinheiro rendendo e curva de juros</h2><MarketPulse /></div>
      </section>
      <section className="section-tight" id="mapa">
        <div className="container">
          <h2>Quem puxa a bolsa hoje</h2>
          <p><Link href="/investimentos#renda-variavel">Explorar ações, FIIs e ETFs</Link></p>
          <MarketMap />
        </div>
      </section>
      <RateSurfaceSection />
      <section className="section-tight" id="laboratorio">
        <div className="container"><h2>Digite um comando ou simule uma meta</h2><Lab /></div>
      </section>
      <section className="section-tight" id="na-pratica">
        <div className="container"><h2>Mexa nos números e veja o conceito acontecer</h2><Learn /></div>
      </section>
    </>
  );
}
