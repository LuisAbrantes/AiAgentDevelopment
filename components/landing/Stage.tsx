"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MotionToggle } from "@/components/brand/MotionToggle";
import { fmtBRL, fmtNum } from "@/lib/format";
import type { CoinScene, Pose } from "@/lib/coin/scene";
import { coinRadii, PRAZOS, PRODUTOS, type ProductId } from "@/lib/real-yield";
import { useReal, VALORES } from "./RealContext";

const EM: Record<ProductId, string> = {
  cdb100: "em um CDB de 100% do CDI",
  cdb110: "em um CDB de 110% do CDI",
  lci90: "em uma LCI de 90% do CDI",
  poupanca: "na poupança",
};
const DEFAULT_SHARE = { tax: 0.175, inflation: 0.375, real: 0.45 };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v: number) => { const x = clamp(v); return x * x * (3 - 2 * x); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixPose = (a: Pose, b: Pose, k: number): Pose => ({
  gap: mix(a.gap, b.gap, k), yaw: mix(a.yaw, b.yaw, k), pitch: mix(a.pitch, b.pitch, k), roll: mix(a.roll, b.roll, k),
  x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), scale: mix(a.scale, b.scale, k),
});
const motionOff = () =>
  document.documentElement.dataset.motion === "off" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Abertura da página: a pergunta, a moeda e a conta.
 * No computador a moeda se abre com a rolagem e cada peça ganha a sua legenda; no celular, ou com animações
 * pausadas, a moeda já aparece aberta e as legendas ficam logo abaixo.
 */
export function Stage({ sub, fonte }: { sub: string | null; fonte: string }) {
  const { split, amount, setAmount, product, setProduct, days, setDays } = useReal();
  const stage = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  const full = useRef<HTMLSpanElement>(null);
  const parts = { imposto: useRef<HTMLDivElement>(null), inflacao: useRef<HTMLDivElement>(null), real: useRef<HTMLDivElement>(null) };
  const [ready, setReady] = useState(false);

  const share = split?.share ?? DEFAULT_SHARE;
  const engraved = split ? fmtNum(split.real) : "?";
  // O laço de animação lê daqui, sem recriar a cena a cada mudança de valor
  const target = useRef({ share, engraved });
  target.current = { share, engraved };

  // O segundo "real" do título tem a largura da fatia que sobra
  useEffect(() => {
    const w = word.current, f = full.current;
    if (!w || !f) return;
    let live = true;
    const fit = () => {
      const probe = w.cloneNode(true) as HTMLSpanElement;
      probe.style.cssText = "position:absolute;visibility:hidden;transition:none;white-space:nowrap";
      w.parentElement!.appendChild(probe);
      const goal = f.getBoundingClientRect().width * clamp(share.real, 0.3, 1);
      let lo = 50, hi = 150;
      for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; probe.style.fontStretch = `${m}%`; if (probe.getBoundingClientRect().width > goal) hi = m; else lo = m; }
      probe.remove();
      if (live) w.style.fontStretch = `${((lo + hi) / 2).toFixed(1)}%`;
    };
    document.fonts.ready.then(() => live && fit());
    addEventListener("resize", fit);
    return () => { live = false; removeEventListener("resize", fit); };
  }, [share.real]);

  useEffect(() => {
    const el = stage.current, cv = canvas.current;
    if (!el || !cv) return;
    let dead = false, raf = 0, scene: CoinScene | null = null, visible = true;
    const cleanups: Array<() => void> = [];

    const start = async () => {
      const [{ createCoinScene }] = await Promise.all([
        import("@/lib/coin/scene"),
        document.fonts.load('700 40px "Anybody Variable"').catch(() => null),
      ]);
      if (dead) return;
      const wide = window.matchMedia("(min-width: 960px)");
      if (!document.createElement("canvas").getContext("webgl2")) return; // sem WebGL fica a imagem
      try { scene = createCoinScene(cv, wide.matches ? "alta" : "leve"); } catch { return; }
      const s = scene;
      let radii = coinRadii(target.current.share), from = radii, to = radii, tweenAt = -1;
      let value = target.current.engraved;
      s.setRadii(radii.r1, radii.r2);
      s.engrave(value);

      let W = 0, H = 0;
      const measure = () => {
        const r = cv.parentElement!.getBoundingClientRect();
        if (Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1) return;
        W = r.width; H = r.height; s.resize(W, H);
      };
      const ro = new ResizeObserver(() => { measure(); wake(); });
      ro.observe(cv.parentElement!);
      cleanups.push(() => ro.disconnect());

      const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
      const onMove = (e: PointerEvent) => { if (e.pointerType === "mouse") { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; } };
      addEventListener("pointermove", onMove, { passive: true });
      cleanups.push(() => removeEventListener("pointermove", onMove));

      const born = performance.now();
      let p = 0, last = born;
      const frame = (now: number) => {
        raf = 0;
        if (dead) return;
        const still = motionOff();
        const pinned = getComputedStyle(el).getPropertyValue("--palco").trim() === "preso";
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;

        // valor novo: as peças crescem ou encolhem e depois a gravação é refeita
        const t = target.current;
        if (t.engraved !== value) {
          value = t.engraved; from = radii; to = coinRadii(t.share); tweenAt = now;
        }
        if (tweenAt >= 0) {
          const k = still ? 1 : smooth((now - tweenAt) / 620);
          radii = { r1: mix(from.r1, to.r1, k), r2: mix(from.r2, to.r2, k) };
          s.setRadii(radii.r1, radii.r2);
          if (k >= 1) { tweenAt = -1; s.engrave(value); }
        }

        const box = el.getBoundingClientRect(), vh = innerHeight, aspect = W / H;
        const goal = pinned ? clamp(-box.top / Math.max(1, box.height - vh)) : clamp((vh * 0.75 - cv.getBoundingClientRect().top) / (vh * 0.8));
        p = still ? goal : mix(p, goal, 1 - Math.exp(-dt * 9));
        const open = pinned ? smooth((p - 0.1) / 0.42) : 0;

        const hero: Pose = pinned
          ? { gap: 0.44, yaw: 0.66, pitch: -0.24, roll: -0.05, x: Math.min(1.6, aspect * 0.8), y: 0.13, scale: clamp(aspect * 0.62, 0.6, 0.99) }
          : { gap: still ? 0.6 : mix(0.2, 0.72, smooth(p)), yaw: 0.74, pitch: -0.24, roll: -0.05, x: 0, y: 0, scale: clamp(aspect * 0.92, 0.7, 1.06) };
        const aberta: Pose = { gap: clamp(aspect * 1.16, 1, 2), yaw: 0.94, pitch: -0.1, roll: 0, x: 0, y: 0.2, scale: clamp(aspect * 0.42, 0.42, 0.66) };
        // sem imposto restam duas peças: a composição volta para o centro
        const isento = smooth((radii.r2 - 0.955) / 0.04);
        aberta.x -= 0.5 * aberta.gap * Math.sin(aberta.yaw) * aberta.scale * isento;
        let pose = mixPose(hero, aberta, open);

        // entrada: a moeda chega de perfil, gira e se abre
        const e = still ? 1 : 1 - Math.pow(1 - clamp((now - born) / 1700), 4);
        if (e < 1) pose = { ...pose, yaw: mix(Math.PI * 0.5 + 0.9, pose.yaw, e), gap: pose.gap * smooth((e - 0.35) / 0.65), scale: pose.scale * mix(0.9, 1, e) };
        if (!still) {
          mouse.sx = mix(mouse.sx, mouse.x, 1 - Math.exp(-dt * 4)); mouse.sy = mix(mouse.sy, mouse.y, 1 - Math.exp(-dt * 4));
          const s1 = (now - born) / 1000;
          pose.yaw += Math.sin(s1 * 0.55) * 0.045 + mouse.sx * 0.1; pose.pitch += Math.sin(s1 * 0.41) * 0.02 + mouse.sy * 0.06;
        }
        s.pose(pose);
        s.render();

        el.style.setProperty("--aberta", open.toFixed(3));
        if (pinned) {
          for (const id of ["imposto", "inflacao", "real"] as const) {
            const node = parts[id].current;
            if (!node) continue;
            const a = s.anchor(id, -Math.PI / 2);
            node.style.transform = `translate3d(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px, 0)`;
            node.style.setProperty("--fio", `${Math.max(18, H * 0.68 - a.y).toFixed(1)}px`);
          }
        } else for (const id of ["imposto", "inflacao", "real"] as const) parts[id].current?.style.removeProperty("transform");
        if (!still || tweenAt >= 0) schedule();
      };
      const schedule = () => { if (!raf && visible && !dead) raf = requestAnimationFrame(frame); };
      const wake = () => { last = performance.now(); schedule(); };
      const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) wake(); }, { rootMargin: "80px" });
      io.observe(el);
      const mo = new MutationObserver(wake);
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
      const onScroll = () => { if (motionOff()) wake(); };
      addEventListener("scroll", onScroll, { passive: true });
      el.addEventListener("moeda", wake);
      cleanups.push(() => io.disconnect(), () => mo.disconnect(), () => removeEventListener("scroll", onScroll), () => el.removeEventListener("moeda", wake));
      measure();
      wake();
      setReady(true);
    };
    start();
    return () => { dead = true; cancelAnimationFrame(raf); cleanups.forEach((f) => f()); scene?.dispose(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Com animações pausadas o laço dorme: avisa que o valor mudou
  useEffect(() => { stage.current?.dispatchEvent(new Event("moeda")); }, [engraved]);

  const pct = (v: number) => `${fmtNum(v * 100, 1)}%`;
  const perde = split != null && split.real < 0;

  return (
    <section className="lp-stage" ref={stage}>
      <div className="lp-palco">
        <div className="lp-hero">
          <h1>
            Quanto do seu <span className="lp-w" ref={full}>real</span> é{" "}
            <span className="lp-nb"><span className="lp-w lp-w2" ref={word}>real</span>?</span>
          </h1>
          <p className="lp-sub">{sub ?? "As taxas do Banco Central estão indisponíveis agora, então a moeda aparece sem valores."}</p>
          <div className="lp-acoes">
            <Link href="/carteira" className="lp-btn">Montar minha carteira</Link>
            <Link href="/agente" className="lp-link">Perguntar ao FinAgent</Link>
          </div>
        </div>

        <div className="lp-moeda" aria-hidden data-pronta={ready || undefined}>
          {/* Mesma moeda, parada: aparece antes do 3D carregar e onde não há WebGL */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marca/moeda.webp" alt="" width={1000} height={1000} fetchPriority="high" />
          <canvas ref={canvas} />
        </div>

        {split && (
          <p className="lp-virada">
            De cada R$ 100 que rendem, <span>{perde ? "nada fica com você" : `R$ ${fmtNum(split.share.real * 100, 0)} são seus`}</span>.
          </p>
        )}

        <div className="lp-pecas">
          <div className="lp-peca" ref={parts.imposto} data-peca="imposto" data-isento={split?.tax === 0 || undefined}>
            <i aria-hidden />
            <div>
              <h2>Imposto</h2>
              <p className="lp-valor">{split ? fmtBRL(split.tax) : "indisponível"}</p>
              <p>{split ? (split.tax > 0 ? `${pct(split.taxRate)} do que rendeu vai para a Receita.` : "Isento: esta peça não existe aqui.") : ""}</p>
            </div>
          </div>
          <div className="lp-peca" ref={parts.inflacao} data-peca="inflacao">
            <i aria-hidden />
            <div>
              <h2>Inflação</h2>
              <p className="lp-valor">{split ? fmtBRL(split.inflation) : "indisponível"}</p>
              <p>{split ? "Só repõe o que os preços subiram." : ""}</p>
            </div>
          </div>
          <div className="lp-peca" ref={parts.real} data-peca="real">
            <i aria-hidden />
            <div>
              <h2>{perde ? "Perda real" : "Ganho real"}</h2>
              <p className="lp-valor">{split ? fmtBRL(split.real) : "indisponível"}</p>
              <p>{split ? (perde ? "Rendeu menos que a inflação." : "É o que você passou a ter a mais.") : ""}</p>
            </div>
          </div>
        </div>

        <div className="lp-conta">
          <p className="lp-frase">
            Se eu aplicar{" "}
            <select aria-label="Valor aplicado" value={amount} onChange={(e) => setAmount(Number(e.target.value))}>
              {VALORES.map((v) => <option key={v} value={v}>{fmtBRL(v, 0)}</option>)}
            </select>{" "}
            <select aria-label="Onde aplicar" value={product} onChange={(e) => setProduct(e.target.value as ProductId)}>
              {PRODUTOS.map((p) => <option key={p.id} value={p.id}>{EM[p.id]}</option>)}
            </select>{" "}
            por{" "}
            <select aria-label="Prazo" value={days} onChange={(e) => setDays(Number(e.target.value))}>
              {PRAZOS.map((p) => <option key={p.days} value={p.days}>{p.nome}</option>)}
            </select>
            , {perde ? "perco" : "ganho"} <output aria-live="polite">{split ? fmtBRL(Math.abs(split.real)) : "indisponível"}</output> de verdade.
          </p>
          <div className="lp-fonte">
            <p>{fonte}</p>
            <MotionToggle />
          </div>
        </div>
      </div>
    </section>
  );
}
