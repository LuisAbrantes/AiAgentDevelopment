import { LEGAL } from "@/content/site";

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <section className="page-head">
        <div className="container">
          <h1>{title}</h1>
          <p className="dim">Última atualização: {LEGAL.atualizadoEm}</p>
        </div>
      </section>
      <section className="section-tight">
        <div className="container">
          <article className="prose legal card">{children}</article>
        </div>
      </section>
    </>
  );
}
