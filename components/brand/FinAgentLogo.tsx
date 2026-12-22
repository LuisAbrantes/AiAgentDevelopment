/** Símbolo do FinAgent: a agulha que leva a linha. É ela que costura a conta. */
export function FinAgentLogo({ size = 40, className, label }: { size?: number; className?: string; label?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className}
      role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
      <circle cx="50" cy="50" r="50" fill="var(--vinho)" />
      <path className="fa-linha" pathLength={1} d="M15 38C26 20 40 44 52 32S66 26 70.5 29.5C80 38 84 52 74 64S70 80 79 84" fill="none" stroke="var(--linha)" strokeWidth="6.5" strokeLinecap="round" />
      {/* agulha: ponta embaixo à esquerda, buraco em cima à direita */}
      <path d="M22 79C36 62 56 38 66.5 25.5C70 21.4 75.6 20.6 78.6 23.4S80 32 76 35.6C64 46.500 40 65 22 79Z" fill="#fff" />
      <path d="M66 36C68 32.500 71 29 74 27.200" fill="none" stroke="var(--vinho)" strokeWidth="4.200" strokeLinecap="round" />
      <path d="M58 33.500C63 27 67.500 27.500 70.500 30.500" fill="none" stroke="var(--linha)" strokeWidth="6.500" strokeLinecap="round" />
    </svg>
  );
}
