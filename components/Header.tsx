"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { Marca } from "./brand/MonixingLogo";
import { Avatar } from "./account/Avatar";
import { supabaseBrowser } from "@/lib/supabase/client";

const PRINCIPAIS = [
  { href: "/gestao", label: "Gestão" },
  { href: "/carteira", label: "Carteira" },
  { href: "/investimentos", label: "Investimentos" },
  { href: "/mercado", label: "Mercado" },
  { href: "/indicadores", label: "Estudos" },
  { href: "/ferramentas", label: "Ferramentas" },
  { href: "/agente", label: "FinAgent" },
];
const MAIS = [
  { href: "/noticias", label: "Notícias" },
  { href: "/newsletter", label: "Newsletter" },
  { href: "/oportunidades", label: "Radar Monixing" },
  { href: "/laboratorio", label: "Laboratório" },
  { href: "/metodologia", label: "Fontes e metodologia" },
];

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false); // menu do celular
  const [mais, setMais] = useState(false); // lista "Mais" no computador
  const maisRef = useRef<HTMLDivElement>(null);
  // Mostra "Minha conta" para quem está logado e "Entrar" para os demais
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => {
    const sb = supabaseBrowser();
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data } = sb.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => { setOpen(false); setMais(false); }, [pathname]);
  useEffect(() => {
    if (!open && !mais) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (mais) maisRef.current?.querySelector("button")?.focus();
      setOpen(false); setMais(false);
    };
    const onDown = (e: PointerEvent) => { if (mais && !maisRef.current?.contains(e.target as Node)) setMais(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onDown); };
  }, [open, mais]);

  const conta = user ? { href: "/conta", label: "Minha conta" } : { href: "/entrar", label: "Entrar" };
  const ativo = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const item = (l: { href: string; label: string }) => (
    <Link key={l.href} href={l.href} aria-current={ativo(l.href) ? "page" : undefined} onClick={() => { setOpen(false); setMais(false); }}>{l.label}</Link>
  );

  return (
    <header className={`topo${pathname === "/" ? " topo-inicio" : ""}${open ? " is-open" : ""}`}>
      <div className="container topo-linha">
        <Link href="/" className="topo-marca" aria-label="Monixing, página inicial" onClick={() => setOpen(false)}><Marca /></Link>
        <nav className="topo-nav" aria-label="Principal">
          {PRINCIPAIS.map(item)}
          <div className="topo-mais" ref={maisRef}>
            <button type="button" aria-expanded={mais} aria-controls="topo-mais" onClick={() => setMais((v) => !v)}>
              Mais <svg viewBox="0 0 10 6" width="10" height="6" aria-hidden><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            </button>
            <div id="topo-mais" className="topo-lista" hidden={!mais}>{MAIS.map(item)}</div>
          </div>
        </nav>
        <Link href={conta.href} className="topo-conta" aria-current={ativo(conta.href) ? "page" : undefined}>
          {user && <Avatar user={user} name={(user.user_metadata?.full_name as string) || user.email || ""} size={24} />}
          {conta.label}
        </Link>
        <button type="button" className="topo-abre" aria-expanded={open} aria-controls="topo-menu" onClick={() => setOpen((o) => !o)}>
          {open ? "Fechar" : "Menu"}
        </button>
      </div>
      <nav id="topo-menu" className="topo-menu" aria-label="Menu" hidden={!open}>
        <div className="container">
          <div className="topo-menu-1">{PRINCIPAIS.map(item)}</div>
          <div className="topo-menu-2">{MAIS.map(item)}</div>
        </div>
      </nav>
    </header>
  );
}
