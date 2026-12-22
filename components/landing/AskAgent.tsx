"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Leva a pergunta para a página do FinAgent, já escrita no campo (quem envia é a pessoa). */
export function AskAgent({ exemplo }: { exemplo: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form className="lp-perg" onSubmit={(e) => { e.preventDefault(); router.push(`/agente?pergunta=${encodeURIComponent((q.trim() || exemplo).slice(0, 500))}`); }}>
      <label htmlFor="lp-q">Sua pergunta para o FinAgent</label>
      <div>
        <input id="lp-q" value={q} maxLength={500} onChange={(e) => setQ(e.target.value)} placeholder={exemplo} autoComplete="off" />
        <button className="lp-btn">Perguntar</button>
      </div>
    </form>
  );
}
