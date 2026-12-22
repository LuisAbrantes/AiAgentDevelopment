import type { Metadata } from "next";
import { PocketCard } from "@/components/brand/PocketCard";
import { Retalho } from "@/components/brand/Retalho";
import { RateSurfaceSection } from "@/components/home/RateSurfaceSection";
import { Lab } from "@/components/lab/Lab";
import { Learn } from "@/components/learn/Learn";

export const revalidate = 30;

export const metadata: Metadata = {
  title: "Laboratório",
  description: "Terminal com dados reais, simulador de metas, corrida dos investimentos, máquina do tempo da inflação, alavanca da Selic e a superfície de tempo e taxa. Mexa nos números e veja o conceito acontecer.",
};

/** Experimentos interativos que antes ficavam na página inicial. */
export default function LaboratorioPage() {
  return (
    <>
      <section className="page-head fx-head">
        <Retalho nome="laboratorio" priority />
        <div className="container">
          <h1>Laboratório</h1>
          <p className="lead">Mexa nos números e veja o conceito acontecer. Aqui errar não custa nada.</p>
          <nav className="study-jump" aria-label="Nesta página">
            <a href="#conceitos">Conceitos na prática</a><a href="#superficie-3d">Tempo e taxa</a><a href="#terminal">Terminal e metas</a>
          </nav>
        </div>
      </section>
      <section className="section-tight" id="conceitos">
        <div className="container">
          <div className="section-row"><h2>Corrida, inflação e Selic</h2></div>
          <Learn />
        </div>
      </section>
      <RateSurfaceSection />
      <section className="section-tight" id="terminal">
        <div className="container">
          <div className="section-row"><h2>Teste, digite, simule</h2></div>
          <Lab />
        </div>
      </section>
      <section className="section-tight" id="bolso">
        <div className="container bolso-grade">
          <div><h2>Para onde vai o rendimento</h2><p className="lead">R$ 10 mil por um ano a 100% do CDI, separando o que fica com o imposto, o que a inflação leva e o que sobra de verdade.</p></div>
          <div className="card"><PocketCard /></div>
        </div>
      </section>
    </>
  );
}
