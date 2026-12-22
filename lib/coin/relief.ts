/**
 * Relevo da moeda: mapas de altura (cinza = altura) desenhados em canvas.
 * O mesmo desenho alimenta a moeda ao vivo (three.js) e os renders do Blender, para as duas serem a mesma peça.
 * Medidas em "raios de moeda": 1 = raio da moeda inteira.
 */
export type Ctx = CanvasRenderingContext2D;

const FIELD = 112; // altura do campo liso
const gray = (v: number) => `rgb(${v},${v},${v})`;
export const RELIEF_FONT = '"Anybody Variable", "Archivo Variable", sans-serif';

const setFont = (c: Ctx, px: number, weight: number, stretch: number) => {
  c.font = `${weight} ${px}px ${RELIEF_FONT}`;
  // fontStretch no canvas só aceita palavras-chave; as larguras da Anybody caem nelas
  (c as Ctx & { fontStretch?: string }).fontStretch =
    stretch >= 150 ? "extra-expanded" : stretch >= 125 ? "expanded" : stretch >= 100 ? "normal" : stretch >= 75 ? "condensed" : "extra-condensed";
};

/** Onda de guilhochê: feixe de senoides defasadas, como na gravação de cédulas. */
function guilloche(c: Ctx, w: number, y: number, amp: number, waves: number, lines: number, lw: number, tone: number) {
  c.strokeStyle = gray(tone);
  c.lineWidth = lw;
  for (let k = 0; k < lines; k++) {
    const ph = (k / lines) * Math.PI * 2;
    c.beginPath();
    for (let x = 0; x <= w; x += 0.004) {
      const a = (x / w) * Math.PI * 2 * waves;
      const v = y + amp * Math.sin(a + ph) * (0.72 + 0.28 * Math.cos(a / 3 + ph));
      if (x === 0) c.moveTo(x, v); else c.lineTo(x, v);
    }
    c.stroke();
  }
}

/** Faixa de um anel, desenrolada: x = arco (raio médio), y = da borda de fora para a de dentro. */
export function drawRing(c: Ctx, W: number, H: number, p: { inner: number; outer: number; kind: "imposto" | "inflacao" }) {
  const len = Math.PI * (p.inner + p.outer), wid = Math.max(1e-4, p.outer - p.inner);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = gray(FIELD);
  c.fillRect(0, 0, W, H);
  c.setTransform(W / len, 0, 0, H / wid, 0, 0);
  const rim = Math.min(0.016, wid * 0.13);
  c.textBaseline = "alphabetic";

  if (p.kind === "imposto") {
    const cap = Math.min(0.05, wid * 0.46);
    if (wid > 0.03) {
      const word = "IMPOSTO DE RENDA";
      setFont(c, cap / 0.7, 700, 150);
      const n = Math.max(2, Math.floor(len / (c.measureText(word).width * 1.28)));
      c.fillStyle = gray(222);
      for (let i = 0; i < n; i++) {
        const x = (i / n) * len, w = c.measureText(word).width;
        c.fillText(word, x + (len / n - w) / 2, wid / 2 + cap / 2);
        c.beginPath(); c.arc(x, wid / 2, cap * 0.2, 0, 7); c.fill();
        if (i === 0) { c.beginPath(); c.arc(len, wid / 2, cap * 0.2, 0, 7); c.fill(); }
      }
    }
  } else {
    const mid = wid * 0.5;
    guilloche(c, len, wid * 0.17, wid * 0.052, 64, 5, 0.0034, 176);
    guilloche(c, len, wid * 0.83, wid * 0.052, 48, 5, 0.0034, 176);
    // A palavra perde tamanho a cada repetição: é o que a inflação faz com o dinheiro
    if (wid > 0.05) {
      const n = 9, sizes = Array.from({ length: n }, (_, i) => Math.pow(0.86, i));
      const cap0 = Math.min(0.105, wid * 0.44);
      let total = 0;
      const ws = sizes.map((s) => { setFont(c, (cap0 * s) / 0.7, 700, 150); const w = c.measureText("INFLAÇÃO").width; total += w; return w; });
      const k = Math.min(1, (len * 0.86) / total), gap = (len - total * k) / n;
      let x = gap / 2;
      c.fillStyle = gray(226);
      sizes.forEach((s, i) => {
        const cap = cap0 * s * k;
        setFont(c, cap / 0.7, 700, 150);
        c.fillText("INFLAÇÃO", x, mid + cap / 2);
        x += ws[i] * k + gap;
      });
    }
  }
  c.fillStyle = gray(205);
  c.fillRect(0, 0, len, rim);
  c.fillRect(0, wid - rim, len, rim);
}

/** Miolo: roseta de guilhochê, inscrição na borda e o valor real gravado no centro. */
export function drawCore(c: Ctx, S: number, p: { radius: number; value: string; legend?: string; unit?: string }) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = gray(FIELD);
  c.fillRect(0, 0, S, S);
  c.setTransform(S / 2, 0, 0, S / 2, S / 2, S / 2); // aqui 1 = raio do miolo
  // borda
  c.strokeStyle = gray(205);
  c.lineWidth = 0.034;
  c.beginPath(); c.arc(0, 0, 0.955, 0, 7); c.stroke();
  // roseta
  c.lineWidth = 0.0052;
  c.strokeStyle = gray(182);
  for (let k = 0; k < 14; k++) {
    c.beginPath();
    for (let i = 0; i <= 1440; i++) {
      const a = (i / 1440) * Math.PI * 2;
      const r = 0.575 + 0.105 * Math.sin(a * 12 + (k / 14) * Math.PI * 2) + 0.035 * Math.sin(a * 24 - (k / 14) * Math.PI * 4);
      const x = r * Math.cos(a), y = r * Math.sin(a);
      if (!i) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();
  }
  // inscrição circular
  const text = p.legend ?? "SEU DE VERDADE";
  setFont(c, 0.098, 700, 150);
  const rep = 3;
  c.fillStyle = gray(222);
  c.textAlign = "center";
  const rt = 0.79;
  const chars = [...text];
  for (let r = 0; r < rep; r++) {
    const w = chars.map((ch) => c.measureText(ch).width + 0.008);
    const tot = w.reduce((a, b) => a + b, 0);
    let a = -Math.PI / 2 + (r / rep) * Math.PI * 2 - tot / rt / 2;
    chars.forEach((ch, i) => {
      a += w[i] / rt / 2;
      c.save(); c.rotate(a + Math.PI / 2); c.translate(0, -rt); c.fillText(ch, 0, 0); c.restore();
      a += w[i] / rt / 2;
    });
    const d = -Math.PI / 2 + ((r + 0.5) / rep) * Math.PI * 2;
    c.beginPath(); c.arc(Math.cos(d) * (rt + 0.034), Math.sin(d) * (rt + 0.034), 0.016, 0, 7); c.fill();
  }
  // valor: placa lisa no centro
  c.fillStyle = gray(FIELD - 26);
  c.beginPath(); c.arc(0, 0, 0.47, 0, 7); c.fill();
  c.fillStyle = gray(236);
  const max = 0.8;
  let px = 0.36;
  setFont(c, px, 700, 100);
  const w = c.measureText(p.value).width;
  if (w > max) { px *= max / w; setFont(c, px, 700, 100); }
  const unit = p.unit ?? "R$";
  c.fillText(p.value, 0, px * 0.36 + (unit ? 0.03 : 0));
  if (unit) { setFont(c, 0.12, 700, 150); c.fillText(unit, 0, -px * 0.36 - 0.045); }
  c.textAlign = "left";
}
