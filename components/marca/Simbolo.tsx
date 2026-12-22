import type { FaixaId } from "@/lib/ano-util";

/**
 * Símbolo da Monixing: cinco lâminas do mesmo tamanho, cada uma num ponto diferente. Juntas, fazem um M.
 * Cada lâmina é um destino do dinheiro. Com `vivo`, ao passar o mouse elas vão para o resultado real
 * do ano (variáveis --lam-* escritas por <ResultadoNoSimbolo/>).
 */
export const LAMINAS: Array<{ id: FaixaId; alto: number }> = [
  { id: "bolsa", alto: 0 },
  { id: "cdi", alto: 1 },
  { id: "poupanca", alto: 0.5 },
  { id: "dolar", alto: 1 },
  { id: "parado", alto: 0 },
];
export const COMPRIMENTO = 62;
export const CURSO = 100 - COMPRIMENTO;

type P = { tamanho?: number; className?: string; titulo?: string; vivo?: boolean; pensando?: boolean };

export function Simbolo({ tamanho = 32, className = "", titulo, vivo = false, pensando = false }: P) {
  return (
    <svg className={`simbolo${vivo ? " is-vivo" : ""}${pensando ? " is-pensando" : ""} ${className}`} width={tamanho} height={tamanho} viewBox="0 0 100 100"
      role={titulo ? "img" : undefined} aria-label={titulo} aria-hidden={titulo ? undefined : true}>
      {LAMINAS.map((l, i) => (
        <rect key={l.id} className={`lam lam-${l.id}`} x={i * 20} y={(1 - l.alto) * CURSO} width={20.2} height={COMPRIMENTO} style={{ "--i": i } as React.CSSProperties} />
      ))}
    </svg>
  );
}

export function Logotipo({ tamanho = 32, vivo = false }: { tamanho?: number; vivo?: boolean }) {
  return (
    <span className="logotipo" style={{ fontSize: tamanho * 0.86 }}>
      <Simbolo tamanho={tamanho} vivo={vivo} />
      <span className="logotipo-nome">Monixing</span>
    </span>
  );
}
