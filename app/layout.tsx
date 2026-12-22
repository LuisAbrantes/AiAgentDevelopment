import type { Metadata, Viewport } from "next";
// Fontes hospedadas no próprio site (sem chamadas ao Google Fonts, que enviariam o IP do visitante a terceiros)
// Zalando Sans: um arquivo só, com peso e largura variáveis (largo nos títulos, normal no texto)
import "@fontsource-variable/zalando-sans/standard.css";
import "./globals.css";
import "./marca.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { RouteTransitions } from "@/components/RouteTransitions";
import { ChatWidget } from "@/components/ChatWidget";
import { Suspense } from "react";
import { TickerTape } from "@/components/brand/TickerTape";
import { TechMotion } from "@/components/brand/TechMotion";
import { LiveRefresh } from "@/components/brand/LiveRefresh";
import { CookieNotice } from "@/components/CookieNotice";
import { SITE_URL } from "@/lib/site-url";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Monixing | Fix your pocket!", template: "%s | Monixing" },
  description:
    "Consultoria financeira Monixing: monte sua carteira de investimentos, aprenda indicadores, acompanhe renda fixa, ações, FIIs e criptos e tire dúvidas com o FinAgent AI.",
  openGraph: { images: [{ url: "/og.png", width: 1200, height: 630, alt: "Monixing: seu bolso tem conserto" }] },
};

/** Barra do navegador no celular: a cor do cabeçalho da fita. */
export const viewport: Viewport = { themeColor: "#4a0e1f" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body>
        {/* Aplica a preferência "pausar animações" antes da primeira pintura (sem rastreamento: só lê o localStorage) */}
        <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem("mx-motion")==="off")document.documentElement.dataset.motion="off"}catch(e){}` }} />
        <a href="#conteudo" className="skip-link">Pular para o conteúdo</a>
        <Suspense fallback={<div className="tape tape-empty" aria-hidden />}>
          <TickerTape />
        </Suspense>
        <Header />
        <main id="conteudo" tabIndex={-1}>{children}</main>
        <Footer />
        <ChatWidget />
        <LiveRefresh />
        <RouteTransitions />
        <TechMotion />
        <CookieNotice />
      </body>
    </html>
  );
}
