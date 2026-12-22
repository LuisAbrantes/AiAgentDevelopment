import type { Metadata } from "next";
import Link from "next/link";
import { MarketDashboard } from "@/components/MarketDashboard";
import { MarketMap } from "@/components/MarketMap";
import { Seta } from "@/components/brand/Icons";
import { RateSurfaceSection } from "@/components/home/RateSurfaceSection";
import { Lab } from "@/components/lab/Lab";
import { Learn } from "@/components/learn/Learn";
import { MarketPulse } from "@/components/pulse/MarketPulse";
import { FearGreed } from "@/components/sentiment/FearGreed";

export const revalidate = 30;

export const metadata: Metadata = {
  title: "Mercado",
  description: "Juros, dólar, bolsa e cripto ao vivo, índice de medo e ganância, mapa da bolsa e simuladores para testar cada conceito.",
};

const Bloco = ({ id, titulo, nota, children }: { id?: string; titulo: string; nota?: React.ReactNode; children: React.ReactNode }) => (
  <section className="section-tight" id={id}>
    <div className="container">
      <div className="section-row">
        <h2>{titulo}</h2>
        {nota}
      </div>
      {children}
    </div>
  </section>
);

/** Painel completo do mercado: tudo que antes ficava na página inicial. */
export default function MercadoPage() {
  return (
    <>
      <div className="container section-tight page-head">
        <h1>Mercado</h1>
        <p className="lead">Juros, dólar, bolsa e cripto ao vivo, com a fonte e a hora de cada dado. Mais abaixo, simuladores para mexer nos números.</p>
      </div>
      <Bloco titulo="Juros, dólar, bolsa e cripto agora" nota={<span className="dim mono">atualiza a cada 60 s</span>}><MarketDashboard /></Bloco>
      <Bloco id="medo-e-ganancia" titulo="Medo ou ganância?" nota={<span className="dim mono">0 = medo extremo, 100 = ganância extrema</span>}><FearGreed /></Bloco>
      <Bloco titulo="Bolsas, juros e curva em movimento"><MarketPulse /></Bloco>
      <Bloco titulo="Quem puxa a bolsa hoje" nota={<Link href="/investimentos#renda-variavel">Explorar ações, FIIs e ETFs <Seta /></Link>}><MarketMap /></Bloco>
      <RateSurfaceSection />
      <Bloco titulo="Teste, digite, simule"><Lab /></Bloco>
      <Bloco titulo="Mexa nos números e veja o conceito acontecer"><Learn /></Bloco>
    </>
  );
}
