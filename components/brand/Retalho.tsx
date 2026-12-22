import Image from "next/image";

export type NomeRetalho = "gestao" | "carteira" | "investimentos" | "mercado" | "estudos" | "ferramentas" | "radar" | "laboratorio" | "noticias" | "newsletter" | "agente";

/** Retalho de tecido bordado que identifica cada área do site (renderizado em arte/blender, cena "amostra"). */
export function Retalho({ nome, size = 300, className = "", priority = false }: { nome: NomeRetalho; size?: number; className?: string; priority?: boolean }) {
  return <Image src={`/marca/retalho-${nome}.webp`} alt="" width={560} height={560} sizes={`${size}px`} className={`retalho ${className}`} priority={priority} />;
}
