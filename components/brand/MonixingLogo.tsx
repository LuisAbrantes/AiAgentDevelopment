/**
 * Símbolo da Monixing: quatro pontos de linha que fecham uma costura e formam o M.
 * A versão em 3D (tecido e linha renderizados no Blender) está em public/marca/icone.webp.
 *
 * - "marca": só os pontos e a costura; a costura usa a cor do texto (currentColor).
 * - "selo": dentro do quadrado de tecido azul, como no ícone do aplicativo.
 */
const PONTOS = [
  [22, 25, 18, 75],
  [34.5, 25, 44, 75],
  [65.5, 25, 56, 75],
  [78, 25, 82, 75],
] as const;
/** A costura passa por trás: só aparece nos vãos entre os pontos. */
const COSTURA = [[6, 13.2], [26.6, 32.6], [46, 54], [67.4, 73.4], [86.8, 94]] as const;

export function MonixingLogo({ size = 32, variant = "marca", className, label }: {
  size?: number;
  variant?: "marca" | "selo";
  className?: string;
  /** Texto para leitor de tela; sem ele, o símbolo é decorativo (o nome ao lado já diz). */
  label?: string;
}) {
  const selo = variant === "selo";
  return (
    <svg viewBox={selo ? "0 0 100 100" : "6 19 88 62"} height={size} width={selo ? size : (size * 88) / 62} className={className}
      role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
      {selo && <rect width="100" height="100" rx="23" fill="var(--camisa)" />}
      <g stroke={selo ? "var(--vinho)" : "currentColor"} strokeWidth="4.6">
        {selo ? <path d="M0 50H13.2M26.6 50H32.6M46 50H54M67.4 50H73.4M86.8 50H100" /> : COSTURA.map(([a, b]) => <path key={a} d={`M${a} 50H${b}`} />)}
      </g>
      <g stroke="var(--linha)" strokeWidth="9.2" strokeLinecap="round">
        {PONTOS.map(([x1, y1, x2, y2]) => <path key={x1} className="ponto" d={`M${x1} ${y1}L${x2} ${y2}`} />)}
      </g>
    </svg>
  );
}

/** Símbolo e nome, lado a lado. */
export function Marca({ size = 28 }: { size?: number }) {
  return (
    <span className="marca">
      <MonixingLogo size={size} />
      <span className="marca-nome">Monixing</span>
    </span>
  );
}
