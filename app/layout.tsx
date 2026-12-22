import type { Metadata, Viewport } from "next";
// Fontes hospedadas no próprio site (sem chamadas ao Google Fonts, que enviariam o IP do visitante a terceiros)
// Tipografia: Funnel Display (títulos e logotipo) e Funnel Sans (textos e números tabulares), da família Funnel.
import "@fontsource-variable/funnel-display/wght.css";
import "@fontsource-variable/funnel-sans/wght.css";
import "./globals.css";
import "./marca.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { RouteTransitions } from "@/components/RouteTransitions";
import { ChatWidget } from "@/components/ChatWidget";
import { Suspense } from "react";
import { ReguaDoAno } from "@/components/marca/ReguaDoAno";
import { ResultadoNoSimbolo } from "@/components/marca/ResultadoNoSimbolo";
import { TechMotion } from "@/components/brand/TechMotion";
import { LiveRefresh } from "@/components/brand/LiveRefresh";
import { CookieNotice } from "@/components/CookieNotice";
import { SITE_URL } from "@/lib/site-url";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Monixing | Dinheiro parado não existe", template: "%s | Monixing" },
  description:
    "Educação financeira com os números do dia: monte sua carteira, entenda os indicadores, compare renda fixa, ações, FIIs e cripto e tire dúvidas com o FinAgent.",
  openGraph: { images: [{ url: "/og.png", width: 1200, height: 630, alt: "Monixing: dinheiro parado não existe" }] },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body>
        {/* Aplica a preferência "pausar animações" antes da primeira pintura (sem rastreamento: só lê o localStorage) */}
        <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem("mx-motion")==="off")document.documentElement.dataset.motion="off"}catch(e){}` }} />
        <a href="#conteudo" className="skip-link">Pular para o conteúdo</a>
        <Header />
        <ReguaDoAno />
        <Suspense fallback={null}>
          <ResultadoNoSimbolo />
        </Suspense>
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
