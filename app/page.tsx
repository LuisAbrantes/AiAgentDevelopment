import Link from "next/link";
import "@/app/landing.css";
import { AskAgent } from "@/components/landing/AskAgent";
import { Comparison } from "@/components/landing/Comparison";
import { RealProvider } from "@/components/landing/RealContext";
import { Stage } from "@/components/landing/Stage";
import { NewsletterForm } from "@/components/NewsletterForm";
import { SITE } from "@/content/site";
import { compareFixedIncome } from "@/lib/finance";
import { fmtBRL, fmtNum, fmtPct } from "@/lib/format";
import { ir5Rate } from "@/lib/ir-isentos";
import { getLiveSnapshot } from "@/lib/live-snapshot";
import { fmtTape } from "@/lib/live-types";
import { getNews, pickHeadlines } from "@/lib/news";
import { splitYield, type Rates } from "@/lib/real-yield";

export const revalidate = 30;

const FRENTES = [
  { obj: "gestao", href: "/gestao", title: "Conserte seu bolso", text: "Um índice de 0 a 100 para as suas contas, da família ou da empresa, e um plano com o ganho de cada passo." },
  { obj: "carteira", href: "/carteira", title: "Monte sua carteira", text: "Descubra seu perfil e veja uma divisão de referência entre renda fixa, ações, FIIs, exterior e cripto." },
  { obj: "investimentos", href: "/investimentos", title: "Compare produtos", text: "Tesouro, CDB, LCI, LCA, debêntures, ações, FIIs, ETFs e criptos, com filtro por indexador e prazo." },
  { obj: "estudos", href: "/indicadores", title: "Entenda os indicadores", text: "P/L, P/VP, dividend yield, ROE, vacância. Cada um com fórmula, exemplo e o que ele não conta." },
  { obj: "ferramentas", href: "/ferramentas", title: "Faça a conta", text: "Renda passiva, preço justo, financiamento, risco e curva de juros, no modo simples ou avançado." },
] as const;

/** Objeto renderizado no Blender: 16 quadros numa folha 4 × 4, tocados pela rolagem (CSS). */
function Objeto({ nome }: { nome: string }) {
  return (
    <span className="lp-obj" aria-hidden>
      <picture>
        <source media="(max-width: 700px)" srcSet={`/marca/${nome}-p.webp`} />
        <img src={`/marca/${nome}.webp`} alt="" loading="lazy" decoding="async" />
      </picture>
    </span>
  );
}

const hora = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

export default async function Home() {
  const [snap, news] = await Promise.all([getLiveSnapshot().catch(() => null), getNews().catch(() => null)]);
  const headlines = news ? pickHeadlines(news.items, 6) : [];
  const t = snap?.term;
  const dec = (v: number | undefined | null) => (v == null ? null : v / 100);
  const rates: Rates = { cdi: dec(t?.cdi?.v), ipca: dec(t?.ipca?.v), poupanca: dec(t?.poupanca?.v), lciTax: ir5Rate() };

  const base = splitYield({ amount: 100, days: 365, product: "cdb100", rates });
  const sub = base && t?.cdi
    ? `Um CDB de 100% do CDI rende ${fmtPct(t.cdi.v)} ao ano. Depois do imposto e da inflação, sobram ${fmtPct(base.real)}. A Monixing mostra essa conta antes de você investir.`
    : null;
  const fonte = t?.cdi && t?.ipca
    ? `CDI de ${fmtPct(t.cdi.v)} (${t.cdi.ref}) e IPCA de ${fmtPct(t.ipca.v)} (${t.ipca.ref}), do Banco Central, mantidos constantes. É uma simulação, sem promessa de rentabilidade.`
    : "Banco Central indisponível agora. Sem a taxa do dia, não mostramos valores.";

  // A mesma função que o FinAgent chama em "comparar_renda_fixa"
  const AMOUNT = 10_000;
  const cmp = rates.cdi != null && rates.ipca != null
    ? compareFixedIncome(AMOUNT, 365, [
        { name: "CDB 110% do CDI", kind: "pos_cdi", rate: 1.1, taxExempt: false },
        { name: "LCI 90% do CDI", kind: "pos_cdi", rate: 0.9, taxExempt: true, taxRate: rates.lciTax || undefined },
      ], { cdi: rates.cdi, ipca: rates.ipca }).results
    : null;
  const cdb = cmp?.find((r) => r.name.startsWith("CDB")), lci = cmp?.find((r) => r.name.startsWith("LCI"));

  const tape = (k: string) => snap?.tape.find((x) => x.k === k);
  const mercado = [
    { nome: "Selic", v: t?.selic ? fmtPct(t.selic.v) : null, ref: t?.selic?.ref ?? null },
    { nome: "CDI", v: t?.cdi ? fmtPct(t.cdi.v) : null, ref: t?.cdi?.ref ?? null },
    { nome: "IPCA em 12 meses", v: t?.ipca ? fmtPct(t.ipca.v) : null, ref: t?.ipca?.ref ?? null },
    ...[["USDBRL", "Dólar"], ["IBOV", "Ibovespa"], ["BTC", "Bitcoin"]].map(([k, nome]) => {
      const it = tape(k);
      return { nome, v: it ? fmtTape(it) : null, chg: it?.chg ?? null, ref: it?.t ? `${hora.format(new Date(it.t))}${it.delayed ? ", atraso de 15 min" : ""}` : null };
    }),
  ] as Array<{ nome: string; v: string | null; ref: string | null; chg?: number | null }>;

  const contato = [
    SITE.whatsapp && { label: "WhatsApp", href: `https://wa.me/${SITE.whatsapp}` },
    SITE.email && { label: "E-mail", href: `mailto:${SITE.email}` },
    SITE.instagram && { label: "Instagram", href: SITE.instagram },
  ].filter(Boolean) as Array<{ label: string; href: string }>;

  return (
    <div className="lp">
      <RealProvider rates={rates}>
        <Stage sub={sub} fonte={fonte} />
        <Comparison />
      </RealProvider>

      <section className="lp-sec lp-frentes">
        <div className="lp-wrap">
          <h2>Primeiro arrumar. Depois investir.</h2>
          <ul>
            {FRENTES.map((f) => (
              <li key={f.obj} data-obj={f.obj}>
                <Link href={f.href}>
                  <Objeto nome={f.obj} />
                  <span className="lp-frente-t"><strong>{f.title}</strong><span>{f.text}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="lp-sec lp-agente">
        <div className="lp-wrap lp-duas">
          <div>
            <h2>Pergunte. Ele mostra a conta.</h2>
            <p>
              O FinAgent é a inteligência artificial da Monixing. Ele busca as taxas no Banco Central, calcula com código e explica cada
              passo. Se um dado não estiver disponível, ele avisa em vez de chutar.
            </p>
            <p>É educação financeira: não recomenda compra nem promete rentabilidade.</p>
            <AskAgent exemplo="Como juntar R$ 100 mil em 5 anos?" />
          </div>
          <figure className="lp-extrato">
            <blockquote>Vale mais um CDB de 110% do CDI ou uma LCI de 90% do CDI por 1 ano?</blockquote>
            {cdb && lci ? (
              <>
                <table>
                  <thead><tr><th scope="col"><span className="sr-only">Etapa</span></th><th scope="col">CDB 110%</th><th scope="col">LCI 90%</th></tr></thead>
                  <tbody>
                    <tr><th scope="row">Rende</th><td>{fmtNum(cdb.grossValue - AMOUNT)}</td><td>{fmtNum(lci.grossValue - AMOUNT)}</td></tr>
                    <tr><th scope="row">Imposto</th><td>{fmtNum(cdb.tax)}</td><td>{fmtNum(lci.tax)}</td></tr>
                    <tr><th scope="row">Sobra</th><td>{fmtNum(cdb.netValue - AMOUNT)}</td><td>{fmtNum(lci.netValue - AMOUNT)}</td></tr>
                    <tr><th scope="row">Acima da inflação, ao ano</th><td>{fmtPct((cdb.realNetAnnualRate ?? 0) * 100)}</td><td>{fmtPct((lci.realNetAnnualRate ?? 0) * 100)}</td></tr>
                  </tbody>
                </table>
                <p className="lp-extrato-r">
                  {cdb.netValue === lci.netValue ? "Dá empate." : `${cdb.netValue > lci.netValue ? "O CDB" : "A LCI"} deixa ${fmtBRL(Math.abs(cdb.netValue - lci.netValue))} a mais.`}
                </p>
                <figcaption>R$ 10.000 por 365 dias com as taxas de hoje. É a mesma função de cálculo que o FinAgent usa na conversa.</figcaption>
              </>
            ) : (
              <figcaption>O CDI do Banco Central está indisponível agora, então este exemplo fica sem números.</figcaption>
            )}
          </figure>
        </div>
      </section>

      <section className="lp-sec lp-hoje">
        <div className="lp-wrap">
          <h2>O mercado hoje</h2>
          <dl>
            {mercado.map((m) => (
              <div key={m.nome}>
                <dt>{m.nome}</dt>
                <dd>{m.v ?? "indisponível"}</dd>
                <dd className="lp-ref">
                  {m.chg != null && <span>{Math.abs(m.chg) < 0.005 ? "estável" : `${m.chg > 0 ? "subiu" : "caiu"} ${fmtNum(Math.abs(m.chg))}%`}, </span>}
                  {m.ref ?? "a fonte não respondeu"}
                </dd>
              </div>
            ))}
          </dl>
          <p className="lp-hoje-links"><Link href="/mercado" className="lp-btn">Abrir o painel do mercado</Link></p>
          {headlines.length > 0 && (
            <div className="lp-noticias">
              <h3>Nas notícias</h3>
              <ul>
                {headlines.map((n) => (
                  <li key={n.id}>
                    <a href={n.link} target="_blank" rel="noopener noreferrer">{n.title}</a>
                    <span>{n.source === "Google News" ? n.publisher : n.source}, <time dateTime={n.publishedAt}>{hora.format(new Date(n.publishedAt))}</time></span>
                  </li>
                ))}
              </ul>
              <Link href="/noticias" className="lp-link">Ver todas as notícias</Link>
            </div>
          )}
        </div>
      </section>

      <section className="lp-sec lp-daily" id="newsletter">
        <div className="lp-wrap lp-duas">
          <div>
            <h2>Monixing Daily</h2>
            <p>
              Juros, bolsa, FIIs, cripto e um conceito do dia, em poucos minutos de leitura.{" "}
              <Link href="/newsletter">Ler a edição de hoje</Link>
            </p>
            <NewsletterForm headlines={headlines.slice(0, 3).map((h) => ({ title: h.title, publisher: h.publisher }))} />
          </div>
          <Objeto nome="daily" />
        </div>
      </section>

      {/* Só aparece quando há um canal de verdade em content/site.ts */}
      {contato.length > 0 && (
        <section className="lp-sec lp-contato" id="contato">
          <div className="lp-wrap">
            <h2>Prefere falar com uma pessoa?</h2>
            <p>O site e o FinAgent ajudam a aprender. Para uma análise da sua situação, fale com um consultor da Monixing.</p>
            <div className="lp-acoes">
              {contato.map((c) => <a key={c.label} href={c.href} className="lp-btn" target="_blank" rel="noopener noreferrer">{c.label}</a>)}
            </div>
          </div>
        </section>
      )}

      <div className="lp-fecho" aria-hidden><Objeto nome="marca" /><span>onixing</span></div>
    </div>
  );
}
