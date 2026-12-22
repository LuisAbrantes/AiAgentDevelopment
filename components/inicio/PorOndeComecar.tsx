import Link from "next/link";
import type { FaixaId } from "@/lib/ano-util";

const PORTAS: Array<{ q: string; t: string; href: string; cor: FaixaId }> = [
  { q: "Para onde vai o meu salário?", t: "Gestão: um índice de 0 a 100 e um plano com o ganho de cada passo.", href: "/gestao", cor: "parado" },
  { q: "Quanto risco eu aguento?", t: "Carteira: seu perfil, seus objetivos e uma alocação de referência.", href: "/carteira", cor: "bolsa" },
  { q: "CDB, LCI ou Tesouro?", t: "Investimentos: renda fixa, ações, FIIs, ETFs e cripto, com filtros.", href: "/investimentos", cor: "cdi" },
  { q: "O que é P/VP?", t: "Estudos: cada indicador com fórmula, exemplo e curso.", href: "/indicadores", cor: "poupanca" },
  { q: "À vista ou parcelado?", t: "Ferramentas: calculadoras de juros, renda, preço justo e financiamento.", href: "/ferramentas", cor: "dolar" },
  { q: "O mercado está com medo?", t: "Mercado: juros, câmbio, bolsa, cripto e sentimento, ao vivo.", href: "/mercado", cor: "bolsa" },
];

/** Entrada pelas perguntas de quem chega, em vez de pelo nome das ferramentas. */
export function PorOndeComecar() {
  return (
    <section className="portas" aria-labelledby="portas-t">
      <div className="container">
        <h2 id="portas-t">Comece pela sua dúvida</h2>
        <ul>
          {PORTAS.map((p) => (
            <li key={p.href}>
              <Link href={p.href}>
                <span className={`porta-lam cor-${p.cor}`} aria-hidden><i /><i /><i /><i /><i /></span>
                <strong>{p.q}</strong>
                <span className="porta-t">{p.t}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
