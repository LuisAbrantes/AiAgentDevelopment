"use client";

import { useEffect, useRef } from "react";
import { useSemMovimento } from "@/components/ano/useSemMovimento";

/** Símbolo em 3D (Blender, Cycles) se desalinhando em laço. Pausado, mostra o quadro parado no M. */
export function LacoDaMarca({ className = "" }: { className?: string }) {
  const v = useRef<HTMLVideoElement>(null);
  const parado = useSemMovimento();
  useEffect(() => {
    const el = v.current;
    if (!el) return;
    if (parado) { el.pause(); el.currentTime = 0; return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) el.play().catch(() => {}); else el.pause(); });
    io.observe(el);
    return () => io.disconnect();
  }, [parado]);
  return (
    <video ref={v} className={`laco ${className}`} width={880} height={880} muted loop playsInline preload="metadata" poster="/marca/monixing-3d.webp"
      aria-label="Símbolo da Monixing em três dimensões: cinco lâminas coloridas que se alinham e se desalinham até formar um M.">
      <source src="/marca/monixing-laco.webm" type="video/webm" />
      <source src="/marca/monixing-laco.mp4" type="video/mp4" />
    </video>
  );
}
