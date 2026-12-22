"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Chat } from "./Chat";
import { Simbolo } from "./marca/Simbolo";

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  // Na página inicial a abertura já tem o botão do FinAgent: o flutuante só entra depois dela
  const [passou, setPassou] = useState(false);
  useEffect(() => {
    const ver = () => setPassou(scrollY > innerHeight * 0.8);
    ver();
    addEventListener("scroll", ver, { passive: true });
    return () => removeEventListener("scroll", ver);
  }, [pathname]);
  const btnRef = useRef<HTMLButtonElement>(null);

  // Ao abrir, foco no campo de pergunta; Esc fecha e devolve o foco ao botão
  useEffect(() => {
    if (!open) return;
    document.getElementById("chat-input-w")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (pathname.startsWith("/agente")) return null;
  return (
    <>
      {/* Fica montado para animar a saída e manter a conversa ao fechar e reabrir */}
      <div id="finagent-panel" className="widget-panel" role="dialog" aria-label="FinAgent AI" data-open={open || undefined} inert={!open}>
          <div className="widget-head">
            <strong className="widget-title"><Simbolo tamanho={20} /> FinAgent</strong>
            <button onClick={() => { setOpen(false); btnRef.current?.focus(); }} aria-label="Fechar FinAgent AI">×</button>
          </div>
          <div className="widget-body">
            <Chat compact />
          </div>
      </div>
      <button ref={btnRef} className="widget-button" data-fora={(pathname === "/" && !passou && !open) || undefined} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="finagent-panel"
        aria-label={open ? "Fechar o FinAgent" : "Perguntar ao FinAgent, assistente de educação financeira"}>
        <Simbolo tamanho={24} /><span aria-hidden>{open ? "Fechar" : "Perguntar"}</span>
      </button>
    </>
  );
}
