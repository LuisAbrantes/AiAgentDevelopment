/** Ícone do FinAgent: a moeda de três peças vista de frente (cobre, níquel e latão). `aberta` separa as peças. */
export function MoedaAgente({ size = 40, aberta = false }: { size?: number; aberta?: boolean }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} className="moeda-ag" data-aberta={aberta || undefined} aria-hidden focusable="false">
      <circle className="mo-1" cx="20" cy="20" r="16.4" fill="none" stroke="#d9764c" strokeWidth="3" />
      <circle className="mo-2" cx="20" cy="20" r="12" fill="none" stroke="#d4d6d5" strokeWidth="4.6" />
      <circle className="mo-3" cx="20" cy="20" r="9" fill="#f0b545" />
    </svg>
  );
}
