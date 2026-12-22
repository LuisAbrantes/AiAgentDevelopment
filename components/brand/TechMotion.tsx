"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const BOOT = ".wg, .heatmap, .pocket, .method, .stat";
const TICK = ".tape-v, .w-big, .gauge-value, .movers li span, .crypto-list .num span, .tesouro-list strong, .pocket-rows .pr-v";
const motionOff = () =>
  document.documentElement.dataset.motion === "off" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Movimento técnico da Monixing:
 * - painéis desenham gráficos e barras uma vez, ao entrar na tela;
 * - quando a atualização automática traz um valor novo, ele pisca em verde ou vermelho
 *   (só cor: continua valendo com movimento reduzido) e o LED do painel pisca.
 * Tudo desligado com "reduzir movimento" ou com o botão de pausa da faixa.
 */
export function TechMotion() {
  const pathname = usePathname();

  useEffect(() => {
    if (motionOff()) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          el.classList.add("boot");
          io.unobserve(el);
        }
      },
      { rootMargin: "0px 0px -6% 0px" },
    );
    document.querySelectorAll<HTMLElement>(`main :is(${BOOT})`).forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  useEffect(() => {
    const toNum = (s: string) => Number(s.replace(/[^\d,-]/g, "").replace(",", "."));
    const mo = new MutationObserver((muts) => {
      if (document.documentElement.dataset.motion === "off") return;
      for (const m of muts) {
        if (m.type !== "characterData") continue;
        const el = m.target.parentElement?.closest<HTMLElement>(TICK);
        if (!el) continue;
        const before = toNum(m.oldValue ?? "");
        const after = toNum((m.target as Text).data);
        if (!Number.isFinite(before) || !Number.isFinite(after) || before === after) continue;
        el.classList.remove("tick-up", "tick-down");
        void el.offsetWidth;
        el.classList.add(after > before ? "tick-up" : "tick-down");
        const panel = el.closest<HTMLElement>(".wg");
        panel?.classList.remove("live-ping");
        void panel?.offsetWidth;
        panel?.classList.add("live-ping");
        window.setTimeout(() => {
          el.classList.remove("tick-up", "tick-down");
          panel?.classList.remove("live-ping");
        }, 1200);
      }
    });
    // Só observa depois da carga, para não confundir a montagem da página com dado novo.
    const t = window.setTimeout(() => mo.observe(document.body, { subtree: true, characterData: true, characterDataOldValue: true }), 1500);
    return () => {
      window.clearTimeout(t);
      mo.disconnect();
    };
  }, []);

  return null;
}
