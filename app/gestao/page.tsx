import type { Metadata } from "next";
import Link from "next/link";
import { FaixaAno } from "@/components/ano/FaixaAno";
import { Gestao } from "@/components/gestao/Gestao";
import { CashVsInstallmentsTool } from "@/components/tools/CashVsInstallments";
import { getMacroIndicators } from "@/lib/market";
import { FALLBACK_RATES } from "@/lib/finance";

export const metadata: Metadata = {
  title: "Gestão do dinheiro: pessoal, família e empresa",
  description: "Monte o raio-x das finanças pessoais, da família ou da empresa, receba o Índice FYP (Fix your pocket) de 0 a 100 e um plano de conserto com o ganho de cada passo.",
};

export const revalidate = 900;

export default async function GestaoPage() {
  const macro = await getMacroIndicators();
  const cdi = macro.cdi.ok ? macro.cdi.data : null;
  const ipca = macro.ipca12m.ok ? macro.ipca12m.data.value : FALLBACK_RATES.ipca;
  return (
    <>
      <section className="page-head">
        <div className="container">
          <h1>Para onde vai o seu dinheiro?</h1>
          <p className="lead">
            Escolha de quem é o dinheiro: seu, da família ou da empresa. Digite os números do mês e veja o <strong>Índice FYP</strong> (Fix your pocket), de 0 a 100,
            com o que está pesando e um plano em ordem de impacto. Marque um passo para ver quanto o índice sobe antes de fazer.
          </p>
        </div>
        <FaixaAno ids={["poupanca", "parado"]} legenda="A poupança só rende no aniversário do depósito; o dinheiro parado perde para o IPCA." />
      </section>
      <div className="container section-tight">
        <Gestao />
      </div>
      <section className="section-tight" aria-labelledby="compras-t">
        <div className="container">
          <h2 id="compras-t">Vai comprar algo? Veja se compensa parcelar</h2>
          <p className="muted" style={{ maxWidth: 760 }}>
            Parcela também é dívida. Se você já tem o dinheiro, compare o desconto à vista com o que esse dinheiro renderia aplicado até a última parcela.
          </p>
          <CashVsInstallmentsTool cdi={(cdi?.value ?? FALLBACK_RATES.cdi) / 100} ipca={ipca / 100} cdiLive={!!cdi} cdiDate={cdi?.referenceDate} />
        </div>
      </section>
      <section className="section-tight" aria-labelledby="ordem-t">
        <div className="container">
          <h2 id="ordem-t">Uma coisa de cada vez</h2>
          <ol className="ordem">
            <li><h3>Diagnóstico</h3><p>Orçamento, dívidas e reserva de emergência vêm antes de qualquer aplicação.</p></li>
            <li><h3>Perfil e objetivos</h3><p>Prazo, objetivo e tolerância a oscilações definem quanto risco faz sentido. <Link href="/carteira">Descobrir meu perfil</Link></p></li>
            <li><h3>Alocação</h3><p>Distribuir entre classes de ativos e diversificar dentro de cada uma.</p></li>
            <li><h3>Revisão</h3><p>Rebalancear de tempos em tempos, com a <Link href="/newsletter">newsletter</Link> e o <Link href="/agente">FinAgent</Link> de apoio.</p></li>
          </ol>
        </div>
      </section>
    </>
  );
}
