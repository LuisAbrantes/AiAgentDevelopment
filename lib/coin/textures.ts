import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping, SRGBColorSpace } from "three";

/** Transforma um mapa de altura em mapa de normais + sombreado de cavidade, com as medidas físicas da peça. */
export function reliefTextures(w: number, h: number, wrap: boolean) {
  const make = () => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const height = make(), normal = make(), shade = make();
  const hc = height.getContext("2d", { willReadFrequently: true })!, nc = normal.getContext("2d")!, sc = shade.getContext("2d")!;
  const nImg = nc.createImageData(w, h), sImg = sc.createImageData(w, h);
  const H = new Float32Array(w * h), B = new Float32Array(w * h);
  const tex = (c: HTMLCanvasElement, srgb: boolean) => {
    const t = new CanvasTexture(c);
    t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
    t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 8;
    if (wrap) t.wrapS = RepeatWrapping;
    return t;
  };
  const normalMap = tex(normal, false), map = tex(shade, true);

  /** `sx`, `sy`: pixels por raio de moeda; `depth`: altura do relevo em raios de moeda. */
  const bake = (sx: number, sy: number, depth: number) => {
    const d = hc.getImageData(0, 0, w, h).data;
    for (let i = 0; i < H.length; i++) H[i] = d[i * 4] / 255;
    // suaviza 3x3: vira o arredondado da cunhagem
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - 1) * w, y1 = y * w, y2 = Math.min(h - 1, y + 1) * w;
      for (let x = 0; x < w; x++) {
        const x0 = x ? x - 1 : wrap ? w - 1 : 0, x2 = x < w - 1 ? x + 1 : wrap ? 0 : x;
        B[y1 + x] = (H[y0 + x0] + H[y0 + x2] + H[y2 + x0] + H[y2 + x2] + 2 * (H[y0 + x] + H[y1 + x0] + H[y1 + x2] + H[y2 + x]) + 4 * H[y1 + x]) / 16;
      }
    }
    const N = nImg.data, S = sImg.data;
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - 1) * w, y1 = y * w, y2 = Math.min(h - 1, y + 1) * w;
      for (let x = 0; x < w; x++) {
        const x0 = x ? x - 1 : wrap ? w - 1 : 0, x2 = x < w - 1 ? x + 1 : wrap ? 0 : x;
        const dx = (B[y1 + x2] - B[y1 + x0]) * 0.5 * depth * sx;
        const dy = (B[y0 + x] - B[y2 + x]) * 0.5 * depth * sy; // canvas cresce para baixo, v cresce para cima
        const l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (y1 + x) * 4;
        N[i] = (-dx * l * 0.5 + 0.5) * 255; N[i + 1] = (-dy * l * 0.5 + 0.5) * 255; N[i + 2] = (l * 0.5 + 0.5) * 255; N[i + 3] = 255;
        const v = Math.max(0, Math.min(1, 0.6 + (B[y1 + x] - 0.3) * 0.95)) * 255;
        S[i] = S[i + 1] = S[i + 2] = v; S[i + 3] = 255;
      }
    }
    nc.putImageData(nImg, 0, 0); sc.putImageData(sImg, 0, 0);
    normalMap.needsUpdate = map.needsUpdate = true;
  };
  return { ctx: hc, w, h, normalMap, map, bake, dispose: () => { normalMap.dispose(); map.dispose(); } };
}
