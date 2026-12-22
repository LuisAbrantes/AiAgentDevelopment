import { BufferAttribute, BufferGeometry } from "three";

/**
 * Peça torneada da moeda: anel (ri > 0) ou disco (ri = 0), com chanfro e, se pedido, serrilha.
 * A topologia é fixa: `shape()` só reescreve posições, então os raios podem ser animados a cada quadro.
 * Grupo 0 = faces gravadas (UV da faixa ou plana); grupo 1 = laterais lisas.
 */
export function createPiece(opts: { ring: boolean; thickness: number; reeds?: number; bevel?: number }) {
  const { ring, thickness, reeds = 0, bevel = 0.012 } = opts;
  const seg = reeds ? reeds * 6 : 256;
  // cada faixa: [raio A, z A, normal A(r,z), raio B, z B, normal B(r,z), serrilha, face]
  type Strip = { a: (ri: number, ro: number, b: number) => [number, number]; b: (ri: number, ro: number, b: number) => [number, number]; na: [number, number]; nb: [number, number]; reed?: boolean; face?: "f" | "v" };
  const h = thickness / 2;
  const strips: Strip[] = [
    { a: (ri, _o, b) => [ring ? ri + b : 0, h], b: (_i, ro, b) => [ro - b, h], na: [0, 1], nb: [0, 1], face: "f" },
    { a: (ri, _o, b) => [ring ? ri + b : 0, -h], b: (_i, ro, b) => [ro - b, -h], na: [0, -1], nb: [0, -1], face: "v" },
    { a: (_i, ro, b) => [ro - b, h], b: (_i, ro, b) => [ro, h - b], na: [0, 1], nb: [1, 0], reed: false },
    { a: (_i, ro, b) => [ro, h - b], b: (_i, ro, b) => [ro, -h + b], na: [1, 0], nb: [1, 0], reed: true },
    { a: (_i, ro, b) => [ro, -h + b], b: (_i, ro, b) => [ro - b, -h], na: [1, 0], nb: [0, -1] },
  ];
  if (ring) strips.push(
    { a: (ri, _o, b) => [ri + b, h], b: (ri, _o, b) => [ri, h - b], na: [0, 1], nb: [-1, 0] },
    { a: (ri, _o, b) => [ri, h - b], b: (ri, _o, b) => [ri, -h + b], na: [-1, 0], nb: [-1, 0] },
    { a: (ri, _o, b) => [ri, -h + b], b: (ri, _o, b) => [ri + b, -h], na: [-1, 0], nb: [0, -1] },
  );
  const per = (seg + 1) * 2, count = per * strips.length;
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), uv = new Float32Array(count * 2);
  const index = new Uint32Array(strips.length * seg * 6);
  const geo = new BufferGeometry();
  let k = 0;
  strips.forEach((s, si) => {
    const base = si * per;
    for (let i = 0; i < seg; i++) {
      const a = base + i * 2, b = a + 1, c = a + 2, d = a + 3;
      // orientação: normal para fora em cada faixa
      const flip = si === 0 || (si >= 2 && si <= 4);
      if (flip) index.set([a, b, c, b, d, c], k); else index.set([a, c, b, b, c, d], k);
      k += 6;
    }
  });
  geo.setAttribute("position", new BufferAttribute(pos, 3));
  geo.setAttribute("normal", new BufferAttribute(nor, 3));
  geo.setAttribute("uv", new BufferAttribute(uv, 2));
  geo.setIndex(new BufferAttribute(index, 1));
  geo.addGroup(0, seg * 12, 0);
  geo.addGroup(seg * 12, index.length - seg * 12, 1);

  const cos = new Float32Array(seg + 1), sin = new Float32Array(seg + 1);
  for (let i = 0; i <= seg; i++) { const t = (i / seg) * Math.PI * 2; cos[i] = Math.cos(t); sin[i] = Math.sin(t); }
  const depth = reeds ? 0.011 : 0;

  const shape = (ri: number, ro: number) => {
    const b = Math.max(0.0005, Math.min(bevel, (ro - ri) * 0.2));
    let v = 0;
    for (const s of strips) {
      const [ra, za] = s.a(ri, ro, b), [rb, zb] = s.b(ri, ro, b);
      for (let i = 0; i <= seg; i++) {
        const th = (i / seg) * Math.PI * 2;
        const cut = s.reed ? depth * (0.5 - 0.5 * Math.cos(th * reeds)) : 0;
        const slope = s.reed ? (depth * 0.5 * reeds * Math.sin(th * reeds)) / ro : 0; // inclinação tangencial da serrilha
        for (let e = 0; e < 2; e++) {
          const r = (e ? rb : ra) - cut, z = e ? zb : za, n = e ? s.nb : s.na;
          pos[v * 3] = r * cos[i]; pos[v * 3 + 1] = r * sin[i]; pos[v * 3 + 2] = z;
          const nl = Math.hypot(1, slope);
          nor[v * 3] = (n[0] * (cos[i] - slope * sin[i])) / nl;
          nor[v * 3 + 1] = (n[0] * (sin[i] + slope * cos[i])) / nl;
          nor[v * 3 + 2] = n[1];
          if (s.face) {
            const m = s.face === "v";
            if (ring) { uv[v * 2] = m ? i / seg : 1 - i / seg; uv[v * 2 + 1] = e; }
            else { uv[v * 2] = ((m ? -1 : 1) * cos[i] * e) * 0.5 + 0.5; uv[v * 2 + 1] = sin[i] * e * 0.5 + 0.5; }
          }
          v++;
        }
      }
    }
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = geo.attributes.uv.needsUpdate = true;
    geo.computeBoundingSphere();
  };
  return { geo, shape };
}
