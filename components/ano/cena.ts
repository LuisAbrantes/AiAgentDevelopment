import * as THREE from "three";
import type { Composicao } from "./geometria";
import { COR } from "./geometria";

export type Rotulo = { x: number; y: number };
export type Projecao = { inicio: Rotulo[]; fim: Rotulo[] };
export type Cena = {
  /** Nova composição (dados novos ou outro tamanho de tela). */
  dados(c: Composicao): void;
  /** 1 = descontada a inflação, 0 = valor nominal. */
  real(ligado: boolean, animar: boolean): void;
  /** O ano corre até este dia; depois dele as lâminas ficam alinhadas com o valor do dia. */
  ate(dia: number): void;
  /** Dia em destaque (salta para a frente), ou null. */
  destaque(dia: number | null): void;
  /** Toca o ano do primeiro ao último dia. */
  tocar(): void;
  parado(sim: boolean): void;
  diaEm(px: number): number;
  descartar(): void;
};

const SUAVE = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
/** Movimento diário que já faz a lâmina saltar ao máximo (2,2%). */
const SALTO = 0.022;

/**
 * A peça do ano em 3D: uma lâmina por dia útil e por destino do dinheiro.
 * Altura = quanto rendeu até ali. Relevo = tamanho do movimento daquele dia
 * (CDI liso, bolsa rugosa): o risco aparece como textura.
 */
export function criarCena(canvas: HTMLCanvasElement, c0: Composicao, op: { parado: boolean; aoProjetar: (p: Projecao) => void }): Cena {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 40);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xf1eef2, 2.35));
  const luz = new THREE.DirectionalLight(0xffffff, 1.55);
  luz.castShadow = true;
  luz.shadow.mapSize.set(2048, 1024);
  luz.shadow.radius = 5;
  luz.shadow.blurSamples = 14;
  luz.shadow.bias = -0.0006;
  scene.add(luz, luz.target);

  const parede = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), new THREE.ShadowMaterial({ opacity: 0.15 }));
  parede.receiveShadow = true;
  scene.add(parede);

  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 });
  let malha: THREE.InstancedMesh | null = null;

  let c = c0;
  let W = 1, H = 1, larg = 2; // px e largura do plano no mundo (altura = 1)
  let x0 = 0, x1 = 1, passo = 1, nLam = 0, nDias = 252;
  let atual = new Float32Array(0), salto = new Float32Array(0);
  let mix = 1, mixAlvo = 1, dia = 252, foco: number | null = null;
  let tocando = -1; // segundos desde o início da animação do ano
  let imovel = op.parado, visivel = true, raf = 0, antes = 0;
  let gx = 0, gy = 0, cx = 0, cy = 0;
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Vector3();

  const valor = (f: Composicao["faixas"][number], d: number, m: number) => {
    if (!f.nominal) return 1;
    const a = f.nominal[d], b = f.real ? f.real[d] : a;
    return a + (b - a) * m;
  };

  function montar() {
    if (malha) { scene.remove(malha); malha.dispose(); }
    const n = c.faixas.length;
    nDias = (c.faixas.find((f) => f.nominal)?.nominal?.length ?? 253) - 1;
    const px = ((x1 - x0) / nDias) * (W / larg);
    passo = Math.max(1, Math.ceil(2.6 / px));
    nLam = Math.ceil(nDias / passo);
    malha = new THREE.InstancedMesh(geo, mat, n * (nLam + 1));
    malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    malha.castShadow = malha.receiveShadow = true;
    malha.frustumCulled = false;
    const cor = new THREE.Color();
    atual = new Float32Array(n * nLam).fill(1);
    salto = new Float32Array(n * nLam);
    c.faixas.forEach((f, i) => {
      cor.set(f.nominal ? COR[f.id] : "#dddde0");
      for (let j = 0; j <= nLam; j++) malha!.setColorAt(i * (nLam + 1) + j, cor);
    });
    malha.instanceColor!.needsUpdate = true;
    scene.add(malha);
  }

  function medir() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    larg = W / H;
    // Bloco de partida à esquerda; à direita, espaço para os valores
    const bloco = W < 720 ? 0.05 : W < 1100 ? 0.12 : 0.13;
    x0 = -larg / 2 + larg * bloco;
    const sobra = W < 720 ? 0 : 128;
    x1 = larg / 2 - (sobra / H);
    luz.position.set(-0.9, 1.5, 2.6);
    const s = luz.shadow.camera;
    s.left = -larg / 2 - 1; s.right = larg / 2 + 0.6; s.top = 1; s.bottom = -1; s.near = 0.5; s.far = 6;
    s.updateProjectionMatrix();
    camera_();
    // Com a câmera girada, a ponta direita muda de lugar: corrige até sobrar o espaço dos rótulos
    for (let k = 0; k < 6; k++) {
      P.set(x1, 0, 0.06).project(camera);
      x1 -= ((P.x + 1) / 2 - (W - sobra) / W) * larg * 0.8;
    }
    montar();
  }

  function camera_() {
    // Olhada de baixo e da direita: o presente fica mais perto do que o passado
    const giro = (W < 720 ? 0.2 : 0.36) + cx * 0.07, incl = -0.17 + cy * 0.05;
    const dist = 1.2 / (2 * Math.tan((camera.fov * Math.PI) / 360));
    // Sobe um pouco o quadro: as lâminas mais altas saem para a frente e encostariam na borda de cima
    const alto = 0.035;
    camera.position.set(Math.sin(giro) * Math.cos(incl) * dist, Math.sin(incl) * dist + alto, Math.cos(giro) * Math.cos(incl) * dist);
    camera.lookAt(W < 720 ? 0 : larg * 0.012, alto, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function quadro(dt: number) {
    if (!malha) return false;
    const n = c.faixas.length, k = imovel ? 1 : 1 - Math.exp(-dt * 11);
    let mexeu = false;
    if (tocando >= 0) {
      tocando += dt;
      const p = tocando / 3.4;
      dia = Math.round(SUAVE(p) * nDias);
      if (p >= 1) { tocando = -1; dia = nDias; }
      mexeu = true;
    }
    if (mix !== mixAlvo) {
      const d = imovel ? 1 : dt / 1.1;
      mix = mix < mixAlvo ? Math.min(mixAlvo, mix + d) : Math.max(mixAlvo, mix - d);
      mexeu = true;
    }
    const dx = (x1 - x0) / nLam, fresta = dx * (W / larg) > 4.5 ? 0.86 : 0.93;
    for (let i = 0; i < n; i++) {
      const f = c.faixas[i], base = i * (nLam + 1);
      const topo1 = 0.5 - (c.topo + i * c.t) - c.t / 2;
      // Bloco de partida: os R$ 1.000 iguais, antes de o ano começar
      const xe = -larg / 2 - 1.2;
      M.compose(P.set((xe + x0) / 2, topo1, 0.055), Q, E.set(x0 - xe, c.t * 0.985, 0.05));
      malha.setMatrixAt(base, M);
      for (let j = 0; j < nLam; j++) {
        const d = Math.min((j + 1) * passo, nDias), q = i * nLam + j;
        const m = SUAVE(mix * 1.6 - (0.6 * j) / nLam);
        const dv = Math.min(d, dia), alvo = valor(f, dv, m);
        const ontem = f.nominal ? f.nominal[Math.max(0, d - passo)] : 1, hoje = f.nominal ? f.nominal[d] : 1;
        const mov = d <= dia ? Math.min(1, Math.abs(hoje / ontem - 1) / (SALTO * Math.sqrt(passo))) : 0;
        const perto = foco === null ? 0 : Math.exp(-(((d - foco) / (2.2 * passo)) ** 2));
        const sAlvo = mov * 0.085 + perto * 0.13;
        const da = alvo - atual[q], ds = sAlvo - salto[q];
        if (Math.abs(da) > 1e-5 || Math.abs(ds) > 1e-4) { atual[q] += da * k; salto[q] += ds * k; mexeu = true; }
        else { atual[q] = alvo; salto[q] = sAlvo; }
        M.compose(P.set(x0 + dx * (j + 0.5), topo1 + c.s * (atual[q] - 1), 0.055 + salto[q] / 2 + i * 0.0012), Q, E.set(dx * fresta, c.t * 0.985, 0.05 + salto[q]));
        malha.setMatrixAt(base + 1 + j, M);
      }
    }
    malha.instanceMatrix.needsUpdate = true;
    return mexeu;
  }

  function projetar() {
    const px = (x: number, y: number, z: number): Rotulo => { P.set(x, y, z).project(camera); return { x: ((P.x + 1) / 2) * W, y: ((1 - P.y) / 2) * H }; };
    const xe = -larg / 2 + larg * 0.012;
    op.aoProjetar({
      inicio: c.faixas.map((_, i) => px(xe, 0.5 - (c.topo + i * c.t) - c.t / 2, 0.08)),
      fim: c.faixas.map((_, i) => px(x1, 0.5 - (c.topo + i * c.t) - c.t / 2 + c.s * (atual[i * nLam + nLam - 1] - 1), 0.08)),
    });
  }

  function laco(t: number) {
    raf = 0;
    const dt = antes ? Math.min(0.05, (t - antes) / 1000) : 0.016;
    antes = t;
    let vivo = false;
    if (!imovel) {
      const ax = gx - cx, ay = gy - cy;
      if (Math.abs(ax) + Math.abs(ay) > 0.002) { cx += ax * (1 - Math.exp(-dt * 5)); cy += ay * (1 - Math.exp(-dt * 5)); vivo = true; }
    }
    if (quadro(dt)) vivo = true;
    camera_();
    renderer.render(scene, camera);
    projetar();
    if (vivo && visivel) pedir();
    else antes = 0;
  }
  const pedir = () => { if (!raf) raf = requestAnimationFrame(laco); };

  const ro = new ResizeObserver(() => { medir(); if (tocando < 0) assentar(); pedir(); });
  function assentar() {
    // Depois de redimensionar, não repete a animação: já entra no lugar
    const era = imovel; imovel = true; quadro(0.016); imovel = era;
  }
  const io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) pedir(); });
  const ponteiro = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || imovel) return;
    gx = (e.clientX / innerWidth - 0.5) * 2; gy = (e.clientY / innerHeight - 0.5) * 2;
    if (visivel) pedir();
  };
  medir(); assentar();
  ro.observe(canvas); io.observe(canvas);
  addEventListener("pointermove", ponteiro, { passive: true });

  return {
    dados(novo) { const mesmo = novo.faixas.map((f) => f.id + !!f.nominal).join() === c.faixas.map((f) => f.id + !!f.nominal).join(); c = novo; if (!mesmo) { montar(); assentar(); } pedir(); },
    real(l, animar) { mixAlvo = l ? 1 : 0; if (!animar) mix = mixAlvo; pedir(); },
    ate(d) { tocando = -1; dia = d; pedir(); },
    destaque(d) { foco = d; pedir(); },
    tocar() {
      if (imovel) return;
      atual.fill(1); salto.fill(0); dia = 0; tocando = 0; pedir();
    },
    parado(sim) { imovel = sim; if (sim) { gx = gy = cx = cy = 0; if (tocando >= 0) { tocando = -1; dia = nDias; } } pedir(); },
    diaEm(px) {
      // Inverte a projeção só no eixo do tempo
      let a = x0, b = x1;
      for (let k = 0; k < 18; k++) { const m = (a + b) / 2; P.set(m, 0, 0.08).project(camera); if (((P.x + 1) / 2) * W < px) a = m; else b = m; }
      return Math.max(1, Math.min(nDias, Math.round((((a + b) / 2 - x0) / (x1 - x0)) * nDias)));
    },
    descartar() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener("pointermove", ponteiro);
      geo.dispose(); mat.dispose(); malha?.dispose(); parede.geometry.dispose(); renderer.dispose();
    },
  };
}
