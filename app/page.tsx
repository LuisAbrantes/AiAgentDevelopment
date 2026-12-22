import Link from "next/link";
import "./inicio.css";
import { Caminho } from "@/components/inicio/Caminho";
import { Etiqueta } from "@/components/inicio/Etiqueta";
import { Furo } from "@/components/inicio/Furo";
import { Heroi } from "@/components/inicio/Heroi";
import { Linha } from "@/components/inicio/Linha";
import { PontoAPonto } from "@/components/inicio/PontoAPonto";
import { NewsCard } from "@/components/NewsBrowser";
import { NewsletterForm } from "@/components/NewsletterForm";
import { SITE } from "@/content/site";
import { getMacroIndicators } from "@/lib/market";
import { getNews, pickHeadlines } from "@/lib/news";

export const revalidate = 30;

export default async function Home() {
  const [news, macro] = await Promise.all([getNews().catch(() => null), getMacroIndicators().catch(() => null)]);
  const headlines = news ? pickHeadlines(news.items, 5) : [];
  const cdi = macro?.cdi.ok ? macro.cdi.data : null;
  const ipca = macro?.ipca12m.ok ? macro.ipca12m.data : null;
  const contact = [
    SITE.whatsapp && { label: "WhatsApp", href: `https://wa.me/${SITE.whatsapp}` },
    SITE.email && { label: "E-mail", href: `mailto:${SITE.email}` },
    SITE.instagram && { label: "Instagram", href: SITE.instagram },
  ].filter(Boolean) as Array<{ label: string; href: string }>;

  return (
    <>
      <Heroi />
      <Furo ipca={ipca?.value ?? null} ipcaRef={ipca?.referenceDate ?? null} />
      <PontoAPonto cdi={cdi ? { valor: cdi.value, ref: cdi.referenceDate, lido: new Date().toISOString() } : null} ipca={ipca?.value ?? null} />
      <Linha cdi={cdi?.value ?? null} cdiRef={cdi?.referenceDate ?? null} ipca={ipca?.value ?? null} />
      <Etiqueta />
      <Caminho />

      <section className="diario" aria-labelledby="diario-t">
        <div className="container diario-grade">
          <div>
            <h2 id="diario-t">O que mexe com o seu bolso hoje</h2>
            {headlines.length > 0 ? (
              <>
                <NewsCard n={headlines[0]} featured />
                <ul className="diario-lista">{headlines.slice(1).map((n) => <li key={n.id}><NewsCard n={n} /></li>)}</ul>
              </>
            ) : <p className="notice">As notícias estão indisponíveis agora. Tente de novo em alguns minutos.</p>}
            <Link href="/noticias" className="btn btn-ghost">Ver todas as notícias</Link>
          </div>
          <div className="diario-carta" id="newsletter">
            <h2>Receba a Monixing Daily</h2>
            <p>Juros, bolsa, FIIs, cripto e um conceito do dia, em poucos minutos de leitura. <Link href="/newsletter">Leia a edição de hoje</Link>.</p>
            <NewsletterForm headlines={headlines.slice(0, 3).map((h) => ({ title: h.title, publisher: h.publisher }))} />
          </div>
        </div>
      </section>

      <section className="arremate" id="contato" aria-labelledby="arremate-t">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/marca/no.webp" alt="" loading="lazy" width={2000} height={1000} />
        <div className="container">
          <h2 id="arremate-t">Não dê ponto sem nó.</h2>
          <p>
            {contact.length > 0
              ? "O site e o FinAgent ajudam a aprender. Para uma análise da sua situação, fale com um consultor da Monixing."
              : "O site e o FinAgent ajudam a aprender. O atendimento com um consultor da Monixing abre em breve; enquanto isso, o FinAgent responde suas dúvidas."}
          </p>
          <div className="btn-row">
            {contact.map((c) => <a key={c.label} href={c.href} className="btn" target="_blank" rel="noopener noreferrer">{c.label}</a>)}
            {contact.length === 0 && <Link href="/agente" className="btn">Começar pelo FinAgent</Link>}
          </div>
        </div>
      </section>
    </>
  );
}
