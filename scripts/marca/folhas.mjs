// Monta as folhas 4 × 4 de public/marca/ a partir dos quadros do Blender. Precisa do sharp: npm i --no-save sharp
import sharp from "sharp";
const aqui = new URL(".", import.meta.url).pathname, D = aqui + "quadros/", O = aqui + "../../public/marca/";
await Promise.all(["gestao","carteira","investimentos","estudos","ferramentas","daily","marca"].map(async (n) => {
  const idx = Array.from({ length: 16 }, (_, i) => Math.round((i * 23) / 15)), f = idx.map((i) => D + n + "_" + String(i).padStart(2, "0") + ".png");
  let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0;
  for (const p of f) { const { data, info } = await sharp(p).raw().toBuffer({ resolveWithObject: true });
    for (let y = 0; y < info.height; y += 2) for (let x = 0; x < info.width; x += 2) if (data[(y * info.width + x) * 4 + 3] > 12) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  const s = Math.min(560, Math.max(x1 - x0, y1 - y0) + 16), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const left = Math.round(Math.max(0, Math.min(560 - s, cx - s / 2))), top = Math.round(Math.max(0, Math.min(560 - s, cy - s / 2)));
  for (const [suf, px, q] of [["", 520, 80], ["-p", 300, 76]]) {
    const tiles = await Promise.all(f.map((p) => sharp(p).extract({ left, top, width: Math.round(s), height: Math.round(s) }).resize(px, px).png().toBuffer()));
    const r = await sharp({ create: { width: px * 4, height: px * 4, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(tiles.map((input, i) => ({ input, left: (i % 4) * px, top: Math.floor(i / 4) * px }))).webp({ quality: q, alphaQuality: 90, effort: 5 }).toFile(O + n + suf + ".webp");
    console.log(n + suf, Math.round(r.size / 1024) + "KB");
  }
}));
