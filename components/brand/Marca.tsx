/** Símbolo: um "m" de três pernas. A primeira é o rendimento bruto; a segunda, o líquido; a terceira, o real. */
export const MARCA_PATH =
  "M6 60V22A16 16 0 0 1 32 9.51A16 16 0 0 1 58 22V31H46V22A4 4 0 0 0 38 22V50H26V22A4 4 0 0 0 18 22V60Z";

export function Simbolo({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="6 6 52 54" width={(size * 52) / 54} height={size} className={className} aria-hidden focusable="false">
      <path d={MARCA_PATH} fill="currentColor" />
    </svg>
  );
}

/** Logotipo: o símbolo é a primeira letra do nome. O tamanho acompanha o font-size de quem usa. */
export function Marca({ className = "" }: { className?: string }) {
  return (
    <span className={`marca ${className}`} role="img" aria-label="Monixing">
      <svg viewBox="6 6 52 54" className="marca-m" aria-hidden focusable="false"><path d={MARCA_PATH} fill="currentColor" /></svg>
      <span aria-hidden>onixing</span>
    </span>
  );
}
