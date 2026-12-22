import {
  ACESFilmicToneMapping, BackSide, Color, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera,
  PlaneGeometry, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, Vector3, WebGLRenderer,
} from "three";
import { createPiece } from "./geometry";
import { drawCore, drawRing } from "./relief";
import { reliefTextures } from "./textures";

export const METAIS = { imposto: "#d9764c", inflacao: "#d4d6d5", real: "#f0b545" } as const;
export type Peca = keyof typeof METAIS;
const T = 0.15; // espessura da moeda

export type Pose = { /** distância entre as peças */ gap: number; /** giro em torno do eixo vertical (rad) */ yaw: number; pitch: number; roll: number; x: number; y: number; scale: number };

/** Estúdio de luz: as mesmas caixas de luz usadas nos renders do Blender, viradas em mapa de ambiente. */
function studioEnvironment(renderer: WebGLRenderer) {
  const s = new Scene();
  const sky = new Mesh(new SphereGeometry(20, 32, 32), new ShaderMaterial({
    side: BackSide, depthWrite: false,
    uniforms: { floor: { value: new Color("#86bca9") } },
    vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: `varying vec3 p; uniform vec3 floor; void main(){
      float y = p.y; vec3 c = mix(floor*.2, floor*.34, smoothstep(-1.,-.12,y));
      c = mix(c, vec3(.055), smoothstep(-.12,.0,y)); c = mix(c, vec3(.13), smoothstep(.0,.16,y));
      c = mix(c, vec3(.5,.49,.48), smoothstep(.16,.5,y)); c = mix(c, vec3(1.,.98,.95), smoothstep(.5,1.,y));
      gl_FragColor = vec4(c,1.); }`,
  }));
  s.add(sky);
  const geos: Array<{ dispose(): void }> = [sky.geometry, sky.material as ShaderMaterial];
  const box = (x: number, y: number, z: number, w: number, h: number, k: number, tint = "#ffffff") => {
    const g = new PlaneGeometry(w, h), m = new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(k) });
    const o = new Mesh(g, m); o.position.set(-x, y, z); o.lookAt(0, 0, 0); s.add(o); geos.push(g, m);
  };
  box(-6, 6.5, 6.5, 7, 4.2, 9, "#fff6ea");
  box(8.4, 3, 2.6, 1.3, 9.5, 11);
  box(-1, 5.4, -7.5, 11, 2, 6);
  box(-9, -1.8, 2, 1.1, 7.5, 5, "#ffe6cb");
  box(1.5, -1, 11, 3.2, .5, 2.2);
  // painel lateral em degradê: é o que as faces da moeda refletem quando ela gira
  [1.7, 2.3, 2.7, 2.8, 3, 2.2, 1.3, 0.8, 0.6].forEach((k, i) => {
    const a = Math.PI * (1.18 - i * 0.075);
    box(Math.cos(a) * 11, 3.4, Math.sin(a) * 11, 2.7, 7.5, k * 0.62, "#fffaf2");
  });
  const pm = new PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.012);
  pm.dispose(); geos.forEach((g) => g.dispose());
  return rt;
}

export function createCoinScene(canvas: HTMLCanvasElement, quality: "alta" | "leve") {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  const scene = new Scene();
  const env = studioEnvironment(renderer);
  scene.environment = env.texture;
  const camera = new PerspectiveCamera(20, 1, 0.1, 60);
  camera.position.set(0, 0, 9);

  const k = quality === "alta" ? 1 : 0.5;
  const tx = {
    imposto: reliefTextures(4096 * k, 192 * k, true),
    inflacao: reliefTextures(4096 * k, 320 * k, true),
    real: reliefTextures(1280 * k, 1280 * k, false),
  };
  const piece = {
    imposto: createPiece({ ring: true, thickness: T, reeds: 150 }),
    inflacao: createPiece({ ring: true, thickness: T }),
    real: createPiece({ ring: false, thickness: T }),
  };
  const mats: MeshStandardMaterial[] = [];
  const root = new Group();
  scene.add(root);
  const mesh = {} as Record<Peca, Mesh>;
  (Object.keys(METAIS) as Peca[]).forEach((id) => {
    const color = new Color(METAIS[id]);
    const face = new MeshStandardMaterial({ color, metalness: 1, roughness: 0.27, normalMap: tx[id].normalMap, map: tx[id].map });
    const side = new MeshStandardMaterial({ color, metalness: 1, roughness: 0.24 });
    mats.push(face, side);
    mesh[id] = new Mesh(piece[id].geo, [face, side]);
    root.add(mesh[id]);
  });

  let r1 = 0.67, r2 = 0.908;
  const GAP = 0.002;
  const setRadii = (a: number, b: number) => {
    r1 = Math.max(0.12, a); r2 = Math.max(r1 + 0.02, b);
    piece.real.shape(0, r1 - GAP);
    piece.inflacao.shape(r1 + GAP, r2 - GAP);
    mesh.imposto.visible = r2 < 0.996;
    if (mesh.imposto.visible) piece.imposto.shape(r2 + GAP, 1);
  };
  /** Regrava as inscrições com os raios atuais (chame quando a animação dos raios terminar). */
  const engrave = (value: string, only?: "real") => {
    const c = tx.real;
    drawCore(c.ctx, c.w, { radius: r1, value });
    c.bake(c.w / (2 * r1), c.h / (2 * r1), 0.03);
    if (only) return;
    const i = tx.inflacao;
    drawRing(i.ctx, i.w, i.h, { inner: r1, outer: r2, kind: "inflacao" });
    i.bake(i.w / (Math.PI * (r1 + r2)), i.h / (r2 - r1), 0.026);
    if (r2 < 0.996) {
      const o = tx.imposto;
      drawRing(o.ctx, o.w, o.h, { inner: r2, outer: 1, kind: "imposto" });
      o.bake(o.w / (Math.PI * (1 + r2)), o.h / (1 - r2), 0.02);
    }
  };

  let W = 1, H = 1;
  const resize = (w: number, h: number) => {
    W = Math.max(1, w); H = Math.max(1, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality === "alta" ? 2 : 1.5));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  };
  /** Altura visível no plano da moeda, em raios de moeda. */
  const viewHeight = () => 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);

  const pose = (p: Pose) => {
    root.position.set(p.x, p.y, 0);
    root.rotation.set(p.pitch, p.yaw, p.roll, "YXZ");
    root.scale.setScalar(p.scale);
    mesh.imposto.position.z = -p.gap;
    mesh.real.position.z = p.gap;
  };
  const v = new Vector3();
  /** Ponto da borda de uma peça em pixels do canvas (para as linhas de chamada). */
  const anchor = (id: Peca, angle: number) => {
    const r = id === "real" ? r1 : id === "inflacao" ? (r1 + r2) / 2 : (mesh.imposto.visible ? (1 + r2) / 2 : r2);
    const m = id === "imposto" && !mesh.imposto.visible ? mesh.inflacao : mesh[id];
    v.set(Math.cos(angle) * r, Math.sin(angle) * r, T / 2).applyMatrix4(m.matrixWorld).project(camera);
    return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H };
  };
  const render = () => renderer.render(scene, camera);
  const dispose = () => {
    Object.values(tx).forEach((t) => t.dispose());
    Object.values(piece).forEach((p) => p.geo.dispose());
    mats.forEach((m) => m.dispose());
    env.dispose();
    renderer.dispose();
  };
  return { setRadii, engrave, resize, pose, anchor, render, dispose, viewHeight, root };
}
export type CoinScene = ReturnType<typeof createCoinScene>;
