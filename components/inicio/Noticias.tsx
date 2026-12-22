import Link from "next/link";
import type { NewsItem } from "@/lib/news-types";

const hora = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
const dia = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });

/** Manchetes na ordem em que saíram, a mais nova primeiro. */
export function Noticias({ itens }: { itens: NewsItem[] }) {
  const ordem = [...itens].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return (
    <section className="noticias" aria-labelledby="noticias-t">
      <div className="container">
        <h2 id="noticias-t">O que mexeu com os números</h2>
        {ordem.length ? (
          <ol>
            {ordem.map((n) => (
              <li key={n.id}>
                <a href={n.link} target="_blank" rel="noopener noreferrer">
                  <time dateTime={n.publishedAt}>{hora.format(new Date(n.publishedAt))}<small>{dia.format(new Date(n.publishedAt))}</small></time>
                  <strong>{n.title}</strong>
                  <span>{n.source === "Google News" ? n.publisher : n.source}</span>
                </a>
              </li>
            ))}
          </ol>
        ) : <p className="muted">As notícias estão indisponíveis agora.</p>}
        <p><Link href="/noticias" className="btn btn-ghost">Ver todas as notícias</Link></p>
      </div>
    </section>
  );
}
