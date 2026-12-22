import {
  AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, Mesh, MeshLambertMaterial, MeshStandardMaterial,
  OrthographicCamera, PlaneGeometry, RepeatWrapping, Scene, SphereGeometry, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer, type Material,
} from "three";

export type P2 = { x: number; y: number };
export type Cena = { w: number; h: number; linha: P2[]; guardado: P2[]; anos: P2[]; alfinete: P2 | null; progresso: number };

/** Fio torcido de três cabos ao longo de um caminho (em px, y para cima). Índices em ordem de comprimento, para "costurar" com drawRange. */
function fio(pts: Vector3[], r: number, passo: number, lados = 9): BufferGeometry {
  const n = pts.length, cabos = 3;
  const pos = new Float32Array(n * cabos * (lados + 1) * 3), nor = new Float32Array(pos.length), uv = new Float32Array(n * cabos * (lados + 1) * 2);
  const idx = new Uint32Array((n - 1) * cabos * lados * 6);
  const T = new Vector3(), N = new Vector3(), B = new Vector3(), up = new Vector3(0, 0, 1), c = new Vector3(), d = new Vector3();
  let s = 0, k = 0, q = 0;
  for (let i = 0; i < n; i++) {
    if (i) s += pts[i].distanceTo(pts[i - 1]);
    T.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
    N.crossVectors(up, T).normalize(); B.crossVectors(T, N);
    const ponta = Math.min(1, Math.sqrt(Math.min(s, 1e9) / (r * 1.2) + 0.12)); // começo arredondado
    for (let j = 0; j < cabos; j++) {
      const a = (s / passo) * Math.PI * 2 + (j / cabos) * Math.PI * 2;
      c.copy(pts[i]).addScaledVector(N, Math.cos(a) * r * 0.52).addScaledVector(B, Math.sin(a) * r * 0.52);
      for (let l = 0; l <= lados; l++) {
        const b = (l / lados) * Math.PI * 2;
        d.set(0, 0, 0).addScaledVector(N, Math.cos(b)).addScaledVector(B, Math.sin(b));
        pos[k * 3] = c.x + d.x * r * 0.6 * ponta; pos[k * 3 + 1] = c.y + d.y * r * 0.6 * ponta; pos[k * 3 + 2] = c.z + d.z * r * 0.6 * ponta;
        nor[k * 3] = d.x; nor[k * 3 + 1] = d.y; nor[k * 3 + 2] = d.z;
        uv[k * 2] = s / 14; uv[k * 2 + 1] = l / lados; k++;
      }
    }
  }
  const L = lados + 1;
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < cabos; j++) for (let l = 0; l < lados; l++) {
    const a = (i * cabos + j) * L + l, b = a + cabos * L;
    idx[q++] = a; idx[q++] = b; idx[q++] = a + 1; idx[q++] = b; idx[q++] = b + 1; idx[q++] = a + 1;
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3)); g.setAttribute("normal", new BufferAttribute(nor, 3)); g.setAttribute("uv", new BufferAttribute(uv, 2));
  g.setIndex(new BufferAttribute(idx, 1));
  return g;
}

/** Reamostra um caminho em passos iguais, para a torção não esticar. */
function reamostra(p: P2[], passo: number, z: number): Vector3[] {
  const out: Vector3[] = [];
  let resto = 0;
  for (let i = 1; i < p.length; i++) {
    const dx = p[i].x - p[i - 1].x, dy = p[i].y - p[i - 1].y, len = Math.hypot(dx, dy);
    for (let s = resto; s < len; s += passo) out.push(new Vector3(p[i - 1].x + (dx * s) / len, p[i - 1].y + (dy * s) / len, z));
    resto = (resto - len) % passo; if (resto < 0) resto += passo;
  }
  const f = p[p.length - 1]; out.push(new Vector3(f.x, f.y, z));
  return out;
}

/** Textura das fibras: riscos diagonais finos, que dão o brilho de linha mercerizada. */
function fibras() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 60; i++) {
    const v = 190 + ((i * 53) % 60); x.strokeStyle = `rgba(${v},${v},${v},0.5)`; x.lineWidth = 1 + (i % 3) * 0.6;
    const y = (i / 60) * 256 - 64; x.beginPath(); x.moveTo(-4, y); x.lineTo(132, y + 64); x.stroke();
  }
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace; return t;
}

/** Cena do gráfico: tecido de verdade, linha torcida e alfinete. Desenha só quando algo muda. */
export function criaLinha(canvas: HTMLCanvasElement, pronto: () => void) {
  const gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  gl.shadowMap.enabled = true;
  const cena = new Scene(), cam = new OrthographicCamera(0, 1, 1, 0, -200, 400);
  cam.position.z = 200;
  const amb = new AmbientLight(0xe9eeff, 1.75), sol = new DirectionalLight(0xfff4e6, 2.5);
  sol.castShadow = true; sol.shadow.mapSize.set(2048, 1024); sol.shadow.radius = 5; sol.shadow.intensity = 0.62; sol.shadow.bias = -0.0008;
  cena.add(amb, sol, sol.target);

  const f = fibras();
  const mLinha = new MeshStandardMaterial({ color: new Color("#ff4a1c"), emissive: new Color("#ff3a0a"), emissiveIntensity: 0.3, roughness: 0.7, map: f, bumpMap: f, bumpScale: 1.4 });
  const mAzul = new MeshStandardMaterial({ color: new Color("#3e74c9"), roughness: 0.7, map: f, bumpMap: f, bumpScale: 1.2 });
  const mVinho = new MeshStandardMaterial({ color: new Color("#6d1830"), roughness: 0.7, map: f, bumpMap: f, bumpScale: 1.2 });
  const mPano = new MeshLambertMaterial({ color: 0xffffff });
  const pano = new Mesh(new PlaneGeometry(1, 1), mPano); pano.receiveShadow = true; cena.add(pano);
  const malha = (m: Material) => { const x = new Mesh(new BufferGeometry(), m); x.castShadow = true; x.frustumCulled = false; cena.add(x); return x; };
  const linha = malha(mLinha), guardado: Mesh[] = [], presos: Mesh[] = [];
  const cabeca = new Mesh(new SphereGeometry(9, 32, 20), new MeshStandardMaterial({ color: new Color("#f6c945"), roughness: 0.22 }));
  const haste = new Mesh(new CylinderGeometry(1.5, 1.1, 40, 10), new MeshStandardMaterial({ color: 0xdfe5ee, roughness: 0.25, metalness: 0.8 }));
  for (const m of [cabeca, haste]) { m.castShadow = true; cena.add(m); }

  let morto = false, ultimo: Cena | null = null;
  new TextureLoader().load("/marca/trama-branco.webp", (t) => {
    if (morto) { t.dispose(); return; }
    t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace; t.anisotropy = 4; mPano.map = t; mPano.needsUpdate = true;
    if (ultimo) desenha(ultimo, true);
    pronto();
  });

  /** Pontos curtos que entram e saem do tecido. */
  const ajusta = (lista: Mesh[], n: number, m: Material) => {
    while (lista.length < n) lista.push(malha(m));
    lista.forEach((x, i) => { x.visible = i < n; });
  };
  const ponto = (a: P2, b: P2, r: number, alto: number) => {
    const v: Vector3[] = [], n = 14;
    for (let i = 0; i <= n; i++) { const t = i / n; v.push(new Vector3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, -r * 1.2 + Math.pow(Math.sin(Math.PI * t), 0.45) * (alto + r * 1.2))); }
    return fio(v, r, 22, 7);
  };

  let forma = "";
  function desenha(e: Cena, forca = false) {
    if (morto) return;
    ultimo = e;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const tam = `${e.w}x${e.h}x${dpr}`;
    if (canvas.dataset.tam !== tam) {
      canvas.dataset.tam = tam; gl.setPixelRatio(dpr); gl.setSize(e.w, e.h, false);
      cam.right = e.w; cam.top = e.h; cam.updateProjectionMatrix();
      pano.scale.set(e.w, e.h, 1); pano.position.set(e.w / 2, e.h / 2, 0);
      sol.position.set(e.w / 2 - 210, e.h / 2 + 300, 330); sol.target.position.set(e.w / 2, e.h / 2, 0);
      const s = sol.shadow.camera; s.left = -e.w * 0.62; s.right = e.w * 0.62; s.top = e.h * 0.8; s.bottom = -e.h * 0.8; s.near = 1; s.far = 1200; s.updateProjectionMatrix();
    }
    if (mPano.map) mPano.map.repeat.set(e.w / 230, e.h / 230);
    const chave = JSON.stringify([e.linha, e.guardado.at(-1), tam]);
    const r = e.w < 560 ? 5 : 7.4;
    if (forca || chave !== forma) {
      forma = chave;
      linha.geometry.dispose(); linha.geometry = fio(reamostra(e.linha, 3, r * 0.9), r, r * 6.2);
      const g = reamostra(e.guardado, 1, 0), t = e.w < 560 ? 15 : 22, vao = t * 0.62, qtd = Math.floor(g.length / (t + vao));
      ajusta(guardado, qtd, mAzul);
      for (let i = 0; i < qtd; i++) { const a = g[Math.floor(i * (t + vao))], b = g[Math.min(g.length - 1, Math.floor(i * (t + vao) + t))]; guardado[i].geometry.dispose(); guardado[i].geometry = ponto(a, b, r * 0.62, r * 0.9); }
      // a cada ano, um ponto miúdo prende a linha no pano
      ajusta(presos, e.anos.length, mVinho);
      e.anos.forEach((p, i) => {
        const v = e.anos[Math.min(e.anos.length - 1, i + 1)], u = e.anos[Math.max(0, i - 1)], L = Math.hypot(v.x - u.x, v.y - u.y) || 1, nx = (-(v.y - u.y) / L) * r * 2.1, ny = ((v.x - u.x) / L) * r * 2.1;
        presos[i].geometry.dispose(); presos[i].geometry = ponto({ x: p.x - nx, y: p.y - ny }, { x: p.x + nx, y: p.y + ny }, r * 0.42, r * 2.5);
      });
    }
    const p = e.progresso, tot = linha.geometry.index!.count, x0 = e.linha[0].x, x1 = e.linha[e.linha.length - 1].x;
    linha.geometry.setDrawRange(0, Math.floor((tot * p) / 162) * 162);
    const corte = x0 + (x1 - x0) * p;
    guardado.forEach((m, i) => { m.visible = m.visible && i / guardado.length <= p; if (p === 1 && i < guardado.length) m.visible = i < Math.floor(guardado.length) && !!m.geometry.index; });
    presos.forEach((m, i) => { m.visible = i < e.anos.length && e.anos[i].x <= corte; });
    const a = e.alfinete; cabeca.visible = haste.visible = !!a && p === 1;
    if (a) {
      const c = new Vector3(a.x + 15, a.y + 24, 40), b = new Vector3(a.x, a.y, 4), d = new Vector3().subVectors(c, b);
      cabeca.position.copy(c); haste.position.addVectors(b, c).multiplyScalar(0.5); haste.scale.y = d.length() / 40; haste.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.normalize());
    }
    gl.render(cena, cam);
  }

  return {
    desenha,
    fim() {
      morto = true;
      cena.traverse((o) => { if (o instanceof Mesh) { o.geometry.dispose(); (o.material as Material).dispose(); } });
      mPano.map?.dispose(); f.dispose(); gl.dispose();
    },
  };
}
