"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Chave lida pelo Chat em /agente. Fica só nesta aba: a pergunta não vai para o endereço nem para registros de acesso. */
export const PERGUNTA_KEY = "mx-pergunta";

export function PerguntaForm() {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form className="pergunte-form" onSubmit={(e) => {
      e.preventDefault();
      const t = q.trim();
      if (!t) return;
      try { sessionStorage.setItem(PERGUNTA_KEY, t); } catch {}
      router.push("/agente");
    }}>
      <label htmlFor="pergunta" className="sr-only">Sua pergunta para o FinAgent</label>
      <input id="pergunta" value={q} onChange={(e) => setQ(e.target.value)} required maxLength={500} placeholder="Escreva a sua dúvida" autoComplete="off" />
      <button className="btn btn-primary">Perguntar</button>
    </form>
  );
}
