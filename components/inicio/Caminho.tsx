import Link from "next/link";
import { Retalho, type NomeRetalho } from "@/components/brand/Retalho";

type Parada = { href: string; nome: NomeRetalho; titulo: string; texto: string };
type Etapa = { titulo: string; texto: string; paradas: Parada[] };

/** As áreas do site na ordem em que fazem sentido: primeiro arrumar, depois investir. */
const ETAPAS: Etapa[] = [
  {
    titulo: "Arrume", texto: "Orçamento, dívidas e reserva vêm antes de qualquer aplicação.",
    paradas: [{ href: "/gestao", nome: "gestao", titulo: "Gestão do bolso", texto: "Uma nota de 0 a 100 para o seu bolso, o da família ou o da empresa, e um plano com o ganho de cada passo." }],
  },
  {
    titulo: "Entenda", texto: "Saiba o que está comprando antes de comprar.",
    paradas: [
      { href: "/indicadores", nome: "estudos", titulo: "Estudos", texto: "Cursos do zero ao avançado e indicadores explicados com fórmula e exemplo." },
      { href: "/ferramentas", nome: "ferramentas", titulo: "Ferramentas", texto: "Renda fixa, financiamento, preço justo e risco, no modo simples ou avançado." },
    ],
  },
  {
    titulo: "Invista", texto: "Prazo, objetivo e perfil definem quanto risco faz sentido.",
    paradas: [
      { href: "/carteira", nome: "carteira", titulo: "Carteira", texto: "Seu perfil, seus objetivos e uma alocação de referência entre classes." },
      { href: "/investimentos", nome: "investimentos", titulo: "Investimentos", texto: "Tesouro, CDB, LCI, ações, FIIs, ETFs e cripto, com filtro por prazo e indexador." },
    ],
  },
  {
    titulo: "Acompanhe", texto: "Revise de tempos em tempos, sem olhar todo dia.",
    paradas: [
      { href: "/mercado", nome: "mercado", titulo: "Mercado", texto: "Juros, dólar, bolsa, medo e ganância e o mapa das maiores empresas." },
      { href: "/oportunidades", nome: "radar", titulo: "Radar Monixing", texto: "Ativos acompanhados com critérios abertos." },
      { href: "/laboratorio", nome: "laboratorio", titulo: "Laboratório", texto: "Terminal, metas, inflação e Selic para mexer e ver o efeito." },
    ],
  },
];

export function Caminho() {
  return (
    <section className="caminho" aria-labelledby="caminho-t">
      <div className="container">
        <h2 id="caminho-t">Primeiro arrumar, depois investir.</h2>
        <ol className="etapas">
          {ETAPAS.map((e) => (
            <li key={e.titulo}>
              <div className="etapa-cab"><h3>{e.titulo}</h3><p>{e.texto}</p></div>
              <ul className={`paradas n${e.paradas.length}`}>
                {e.paradas.map((p) => (
                  <li key={p.href}>
                    <Link href={p.href}>
                      <Retalho nome={p.nome} size={200} />
                      <span><strong>{p.titulo}</strong><span>{p.texto}</span></span>
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
