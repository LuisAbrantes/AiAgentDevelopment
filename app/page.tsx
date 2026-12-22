import type { Metadata } from "next";
import Link from "next/link";
import { PecaAno } from "@/components/ano/PecaAno";
import { MudancaDaRegra } from "@/components/inicio/MudancaDaRegra";
import { Noticias } from "@/components/inicio/Noticias";
import { Pergunte } from "@/components/inicio/Pergunte";
import { PorOndeComecar } from "@/components/inicio/PorOndeComecar";
import { UmDia } from "@/components/inicio/UmDia";
import { CalendarioDeSimbolos } from "@/components/marca/CalendarioDeSimbolos";
import { NewsletterForm } from "@/components/NewsletterForm";
import { SITE } from "@/content/site";
import { getAnoUtil } from "@/lib/ano";
import { valoresDaFaixa } from "@/lib/ano-util";
import { getMacroIndicators } from "@/lib/market";
import { getNews, pickHeadlines } from "@/lib/news";
import "./inicio.css";

export const revalidate = 30;
export const metadata: Metadata = { alternates: { canonical: "/" } };

const reais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export default async function Home() {
  const [ano, macro, news] = await Promise.all([getAnoUtil().catch(() => null), getMacroIndicators().catch(() => null), getNews().catch(() => null)]);
  const headlines = news ? pickHeadlines(news.items, 6) : [];
  const cdi = macro?.cdi.ok ? macro.cdi.data : null, ipca = macro?.ipca12m.ok ? macro.ipca12m.data : null;
  const parado = ano ? valoresDaFaixa(ano.faixas.find((f) => f.id === "parado")!, ano.precos, true)?.at(-1) : undefined;
  const contact = [
    SITE.whatsapp && { label: "WhatsApp", href: `https://wa.me/${SITE.whatsapp}` },
    SITE.email && { label: "E-mail", href: `mailto:${SITE.email}` },
    SITE.instagram && { label: "Instagram", href: SITE.instagram },
  ].filter(Boolean) as Array<{ label: string; href: string }>;

  return (
    <>
      <section className="abertura">
        <div className="container abertura-topo">
          <h1>Dinheiro parado não existe.</h1>
          <div>
            <p className="lead">
              {parado
                ? <>R$ 1.000 esquecidos na gaveta há 252 dias úteis compram hoje o que {reais.format(parado * 1000)} compravam. A Monixing mostra para onde o seu dinheiro está andando.</>
                : <>Todo dia útil ele rende ou perde para a inflação. A Monixing mostra para onde o seu está andando.</>}
            </p>
            <div className="btn-row">
              <Link href="/carteira" className="btn btn-primary">Montar minha carteira</Link>
              <Link href="/agente" className="btn btn-ghost">Perguntar ao FinAgent</Link>
            </div>
          </div>
        </div>
        {ano ? <PecaAno ano={ano} /> : <p className="container muted">Os números do ano estão indisponíveis agora. Tente de novo em alguns minutos.</p>}
      </section>

      <section className="umdia" aria-labelledby={cdi && ipca ? "umdia-t" : undefined}>
        <div className="container">
          {cdi && ipca
            ? <UmDia cdi={cdi.value} ipca={ipca.value} fonte={`Banco Central, CDI de ${cdi.referenceDate} e IPCA de ${ipca.referenceDate}.`} />
            : <p className="umdia-resto">O CDI ou o IPCA está indisponível agora. Sem eles, não dá para dizer quanto vale um dia útil.</p>}
        </div>
      </section>

      <MudancaDaRegra />
      <Pergunte cdi={cdi} ipca={ipca} />
      <PorOndeComecar />
      <Noticias itens={headlines} />

      <section className="carta" id="newsletter" aria-labelledby="carta-t">
        <div className="container carta-grade">
          <div>
            <h2 id="carta-t">Uma carta por dia útil</h2>
            <p className="lead">A Monixing Daily resume juros, bolsa, FIIs e cripto e explica um conceito por edição. Escrita por IA com dados de fontes públicas.</p>
            <NewsletterForm headlines={headlines.slice(0, 3).map((h) => ({ title: h.title, publisher: h.publisher }))} />
            <p><Link href="/newsletter">Ler a edição de hoje</Link></p>
          </div>
          <CalendarioDeSimbolos ano={ano} />
        </div>
      </section>

      <section className="pessoa" id="contato" aria-labelledby="pessoa-t">
        <div className="container pessoa-grade">
          <h2 id="pessoa-t">Prefere falar com uma pessoa?</h2>
          <div>
          <p className="lead">
            {contact.length > 0
              ? "O site e o FinAgent ajudam a aprender. Para uma análise da sua situação, fale com um consultor da Monixing."
              : "O site e o FinAgent ajudam a aprender. O atendimento com um consultor da Monixing abre em breve; enquanto isso, o FinAgent AI responde suas dúvidas."}
          </p>
          <div className="btn-row">
            {contact.length > 0
              ? contact.map((c) => <a key={c.label} href={c.href} className="btn btn-primary" target="_blank" rel="noopener noreferrer">{c.label}</a>)
              : <Link href="/agente" className="btn btn-primary">Começar pelo FinAgent</Link>}
          </div>
          </div>
        </div>
      </section>
    </>
  );
}
