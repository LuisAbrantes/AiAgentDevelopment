import type { Metadata } from "next";
import Link from "next/link";
import { Retalho } from "@/components/brand/Retalho";
import { MarketDashboard } from "@/components/MarketDashboard";
import { MarketMap } from "@/components/MarketMap";
import { MarketPulse } from "@/components/pulse/MarketPulse";
import { FearGreed } from "@/components/sentiment/FearGreed";

export const revalidate = 30;

export const metadata: Metadata = {
  title: "Mercado ao vivo",
  description: "Juros, dólar, bolsa e cripto agora, o termômetro de medo e ganância, o relógio das bolsas, a curva de juros e o mapa das maiores empresas da B3, com a fonte e a hora de cada dado.",
};

/** Painel de mercado que antes ficava na página inicial. */
export default function MercadoPage() {
  return (
    <>
      <section className="page-head fx-head">
        <Retalho nome="mercado" priority />
        <div className="container">
          <h1>Mercado ao vivo</h1>
          <p className="lead">Juros, dólar, bolsa e cripto, com a fonte e a hora de cada número. Se uma fonte falhar, mostramos que está indisponível.</p>
          <nav className="study-jump" aria-label="Nesta página">
            <a href="#agora">Agora</a><a href="#medo-e-ganancia">Medo e ganância</a><a href="#pulso">Pulso</a><a href="#mapa">Mapa da bolsa</a>
          </nav>
        </div>
      </section>
      <section className="section-tight" id="agora">
        <div className="container">
          <div className="section-row"><h2>Juros, dólar, bolsa e cripto agora</h2><span className="dim">Atualiza a cada 60 segundos</span></div>
          <MarketDashboard />
        </div>
      </section>
      <section className="section-tight" id="medo-e-ganancia">
        <div className="container">
          <div className="section-row"><h2>Medo ou ganância?</h2><span className="dim">0 é medo extremo, 100 é ganância extrema</span></div>
          <FearGreed />
        </div>
      </section>
      <section className="section-tight" id="pulso">
        <div className="container">
          <div className="section-row"><h2>O mercado girando enquanto você lê</h2></div>
          <MarketPulse />
        </div>
      </section>
      <section className="section-tight" id="mapa">
        <div className="container">
          <div className="section-row"><h2>Quem puxa a bolsa hoje</h2><Link href="/investimentos#renda-variavel">Explorar ações, FIIs e ETFs</Link></div>
          <MarketMap />
        </div>
      </section>
    </>
  );
}
