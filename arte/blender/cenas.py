"""
Cenas da marca Monixing. Uso:
  blender -b -P arte/blender/cenas.py -- <cena> <saida-%.png> [chave=valor ...]
Cenas: heroi (bolso remendado, com ou sem animação), rasgo, agulha, no, icone, amostra, trama.
"""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy
import tecido as T
from tecido import lin, smooth

args = sys.argv[sys.argv.index("--") + 1:]
CENA, SAIDA = args[0], args[1]
OPT = dict(a.split("=", 1) for a in args[2:])
num = lambda k, d: float(OPT.get(k, d))
W, H, SPP = int(num("w", 800)), int(num("h", 450)), int(num("spp", 24))
DENS = num("dens", 1)
KU, KT = max(3, int(6 * DENS)), max(4, int(9 * DENS))

# urdume e trama de cada pano, e as linhas
PANO = {
    "camisa": (lin("#7fa8e4"), lin("#f3f6fb")),
    "bolso": (lin("#769fdd"), lin("#f3f6fb")),
    "vinho": (lin("#4a0c1f"), lin("#75203a")),
    "linha": (lin("#ff3f08"), lin("#ff6a35")),
    "branco": (lin("#dfe7f3"), lin("#f8fafd")),
    "fita": (lin("#f2b705"), lin("#ffd54a")),
}
LINHA, VINHO, BRANCO, CEU = lin("#ff4a12"), lin("#4a0e1f"), lin("#f3f6fb"), lin("#a9c6f2")
FIO = {"linha": LINHA, "vinho": lin("#5a1026"), "branco": BRANCO, "ceu": CEU, "fita": lin("#f6bd16")}

def luzes(forca=1.0, contra=1.0):
    T.luz("chave", (-15, 12, 9.0), (0, 0, 0), 4.5, 4000 * forca, (1, .97, .92))
    T.luz("contra", (13, 3, 10), (2, 0, 0), 9, 480 * contra, (.82, .90, 1))

def render(sc, saida, regiao=None):
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA" if sc.render.film_transparent else "RGB"
    sc.render.filepath = saida
    if regiao:
        sc.render.use_border = True; sc.render.use_crop_to_border = True
        sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = regiao
    t = time.time(); bpy.ops.render.render(write_still=True); print("render", round(time.time() - t, 1), "s", saida, flush=True)

# ------------------------------------------------------------- o M: quatro pontos que cruzam a costura
def pontos_m(cx, cy, w, h):
    X = lambda u: cx + u * w; Y = lambda v: cy + v * h
    return [((X(-.50), Y(-.5)), (X(-.425), Y(.5))), ((X(-.265), Y(.5)), (X(-.075), Y(-.5))),
            ((X(.075), Y(-.5)), (X(.265), Y(.5))), ((X(.425), Y(.5)), (X(.50), Y(-.5)))]

def repuxo(z, x, y, furos, forca=1.0):
    for par in furos:
        for (px, py) in par:
            r2 = (x - px) ** 2 + (y - py) ** 2
            z = z - forca * 0.17 * np.exp(-r2 / 0.055) + forca * 0.035 * np.exp(-((np.sqrt(r2) - 0.5) / 0.2) ** 2)
    return z

def suave_min(ds, k):
    a = np.stack(ds); return -k * np.log(np.exp(-a / k).sum(0))

def dobra(d, r):
    """borda dobrada para dentro: quarto de círculo de raio r"""
    return np.where(d < r, np.sqrt(np.clip(r * r - (r - np.clip(d, 0, r)) ** 2, 0, None)) - r, 0)

def pesponto(f, sup, pts, cor, passo=0.44, raio=0.050, sem=0):
    pts = np.array(pts, float)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
    n = max(1, int(round(s[-1] / passo)))
    for i in range(n):
        a, b = ([np.interp((i + q) * s[-1] / n, s, pts[:, k]) for k in (0, 1)] for q in (.10, .90))
        T.cordao(f, T.eixo_ponto(sup, a, b, raio, n=24), raio, cor, fk=12, pelos=4, semente=sem * 1000 + i)

# ------------------------------------------------------------- herói: o bolso é remendado
def heroi(t=1.0, corpo="tudo"):
    """t de 0 (rasgo aberto, sem linha) a 1 (M pronto). Cada quarto é um ponto."""
    sc = T.nova_cena(W, H, SPP, exposure=num("exp", .12))
    w, h, bico = 7.4, 7.8, 1.5
    nn = np.hypot(bico, w / 2)
    dist = lambda x, y: suave_min([w / 2 - np.abs(x), h / 2 - y, (y + h / 2) * (w / 2) / nn - np.abs(x) * bico / nn], .10)
    furos = pontos_m(0, -.35, 3.9, 3.0)
    R = 0.262
    passos = np.clip(t * 4 - np.arange(4), 0, 1)
    aperto = smooth(.84, 1.0, passos)
    fecho = aperto.sum()
    y_slit = lambda x: -.35 + .05 * np.sin(x * 1.9) + .03 * np.sin(x * 4.3 + 1)
    A = 3.05
    def aberto(x):
        xf = -3.6 + fecho / 4 * 7.6
        fecha = 1 - smooth(xf - 1.0, xf + .5, x)
        return np.sqrt(np.clip(1 - (x / A) ** 2, 0, 1)) * (.66 * (1 - fecha) + .055)
    def ondas(x, y):
        z = .42 * np.exp(-((y - .42 * x + 5.6) / 1.5) ** 2) + .34 * np.exp(-((x + .35 * y + 8.4) / 1.3) ** 2)
        return z + .22 * np.sin(x * .36 + .7) * np.cos(y * .30 - .4)
    def base(x, y, lado=None):
        d = dist(x, y)
        return np.stack([x, y, ondas(x, y) - .10 * np.exp(-(np.clip(-d, 0, 9) / .22) ** 2) * (d < .3)], -1)
    def bolso(x, y, lado=None):
        d = dist(x, y)
        fofo = .20 * (1 - np.exp(-np.clip(d, 0, None) / .9))
        boca = .30 * np.exp(-np.clip(h / 2 - y, 0, None) / .8) * np.cos(np.clip(x / (w / 2), -1, 1) * np.pi / 2) ** 1.2
        pesp = -.055 * np.exp(-((d - .42) / .10) ** 2) * (y < h / 2 - 1) - .05 * np.exp(-((y - (h / 2 - 1.15)) / .09) ** 2)
        ab = aberto(x); dy = y - y_slit(x); q = np.abs(dy)
        s = np.sign(dy) if lado is None else lado
        Y = y + s * ab * np.exp(-q / .85)
        z = ondas(x, y) + .20 + dobra(d, .17) + fofo + boca + pesp + .50 * ab * np.exp(-q / .30)
        z = z - .06 * np.exp(-(q / .12) ** 2) * (np.abs(x) < A)
        for i in range(4):
            if passos[i] > .03: z = repuxo(z, x, Y, [furos[i][:1]], .6 + .4 * aperto[i])
            if passos[i] > .66: z = repuxo(z, x, Y, [furos[i][1:]], .6 + .4 * aperto[i])
        return np.stack([x, Y, z], -1)

    fibra = T.material_fibra()
    X0, X1, Y0, Y1 = (float(v) for v in OPT.get("area", "-13.8,6.4,-6.2,6.8").split(","))
    # o pano escondido debaixo do bolso não é tecido
    f = T.Feixe()
    T.tecer(f, base, X0, X1, Y0, Y1, *PANO["camisa"], ku=KU, kt=KT, dentro=lambda x, y: dist(x, y) < .55)
    T.penugem(f, base, X0, X1, Y0, Y1, 6000, BRANCO, dentro=lambda x, y: dist(x, y) < -.05)
    f.criar("camisa", fibra)
    # forro bordô por dentro do bolso
    T.plano_curvo(lambda x, y: np.stack([x, y, ondas(x, y) + .10], -1), -3.4, 3.4, -2.2, 1.6, VINHO)
    g = T.Feixe()
    corte = lambda x, i: None if abs(x) >= A - .02 or (i % 29 == 11 and fecho < 4) else (float(y_slit(x)), .35 + .65 * (1 - fecho / 4))
    T.tecer(g, bolso, -w / 2 - .1, w / 2 + .1, -h / 2 - .1, h / 2 + .1, *PANO["bolso"], dentro=lambda x, y: dist(x, y) > 0, corte=corte, ku=KU, kt=KT)
    T.penugem(g, bolso, -w / 2, w / 2, -h / 2, h / 2, 2200, BRANCO, dentro=lambda x, y: (dist(x, y) > .2) & (np.abs(y + .35) > .3))
    xl = w / 2 - .42; yb = lambda x: -h / 2 + abs(x) * bico / (w / 2) + .42 * nn / (w / 2)
    pesponto(g, bolso, [(-xl, h / 2 - .1), (-xl, yb(xl)), (0, yb(0)), (xl, yb(xl)), (xl, h / 2 - .1)], BRANCO, sem=1)
    pesponto(g, bolso, [(-xl + .15, h / 2 - 1.15), (xl - .15, h / 2 - 1.15)], BRANCO, sem=2)
    g.criar("bolso", fibra)

    # linha e agulha
    c = T.Feixe(); LN = 2.7; cima = np.array([0, 0, 1.])
    for i, (a, b) in enumerate(furos):
        q = passos[i]
        if q <= 0: break
        Pa, Pb = (bolso(np.array([p[0]]), np.array([p[1]]))[0] for p in (a, b))
        d = Pb - Pa; d /= np.linalg.norm(d)
        uA = d * 1.25 + cima; uA /= np.linalg.norm(uA)
        uC = d * 1.15 - cima; uC /= np.linalg.norm(uC)
        if q < .84:
            if q < .30:
                k = smooth(0, .30, q); u = uA; ponta = Pa + u * (-.1 + k * (LN + .5))
            elif q < .62:
                k = smooth(.30, .62, q); u = uA * (1 - k) + uC * k + d * .6 * np.sin(k * np.pi); u /= np.linalg.norm(u)
                p0, p3 = Pa + uA * (LN + .4), Pb - uC * .15
                p1, p2 = p0 + uA * .9, p3 - uC * 2.4
                ponta = p0 * (1 - k) ** 3 + 3 * p1 * k * (1 - k) ** 2 + 3 * p2 * k * k * (1 - k) + p3 * k ** 3
            else:
                k = smooth(.62, .84, q); u = uC; ponta = Pb + u * (-.15 + k * (LN + 1.1))
            fundo = ponta - u * LN
            olho = ponta - u * LN * .915
            T.agulha(ponta, fundo, .082)
            if olho[2] > Pa[2] + .05 or q >= .30:
                folga = max(.15, 1.0 - .5 * abs(q - .45))
                m1 = Pa + cima * (.35 + .6 * folga) + d * .1; m2 = olho - u * .8 + cima * .1
                k = np.linspace(0, 1, 90)[:, None]
                E = (Pa - cima * .35) * (1 - k) ** 3 + 3 * m1 * k * (1 - k) ** 2 + 3 * m2 * k * k * (1 - k) + olho * k ** 3
                T.cordao(c, E, R * .92, LINHA, pelos=40, semente=900 + i)
        else:
            T.cordao(c, T.eixo_ponto(bolso, a, b, R, alto=.86 + 5.5 * (1 - aperto[i]) ** 2), R, LINHA, pelos=46, semente=900 + i)
    c.criar("linha", T.material_fibra("fibra_linha", .5, .22))
    luzes()
    if OPT.get("cam") == "retrato":
        T.camera((.3, -4.4, 30), (.15, 2.75, 0), 64, foco=(0, -.4, .5), fstop=1.4, giro=5)
    else:
        T.camera((-1.6, -6.5, 29), (-3.95, .15, 0), 62, foco=(0, -.4, .5), fstop=1.2, giro=5)
    return sc

# ------------------------------------------------------------- rasgo que cresce com o tempo parado
def rasgo(g):
    sc = T.nova_cena(W, H, SPP, exposure=num("exp", .12))
    A = .5 + 6.0 * g ** .8; Wd = .02 + 1.95 * g
    ys = lambda x: .10 * np.sin(x * .9 + .4) + .05 * np.sin(x * 2.7 + 1)
    def sup(x, y, lado=None):
        ab = np.clip(1 - (x / A) ** 2, 0, 1) ** 1.4 * Wd
        dy = y - ys(x); q = np.abs(dy); s = np.sign(dy) if lado is None else lado
        Y = y + s * ab * np.exp(-q / 2.6)
        z = .22 * np.sin(x * .33 + 1) * np.cos(y * .4) + .42 * ab * np.exp(-q / .45) + .16 * ab * np.sin(x * 2.2) * np.exp(-q / 1.1)
        return np.stack([x, Y, z], -1)
    f = T.Feixe()
    corte = lambda x, i: None if abs(x) >= A - .02 or i % 31 == 7 else (float(ys(x)), 1.6)
    ax, ay = num("ax", 10.6), num("ay", 5.2)
    T.tecer(f, sup, -ax, ax, -ay, ay, *PANO["camisa"], corte=corte, ku=KU, kt=KT)
    T.penugem(f, sup, -ax, ax, -ay, ay, 5000, BRANCO, dentro=lambda x, y: np.abs(y) > .5)
    f.criar("pano", T.material_fibra())
    T.plano(-.9, 60, VINHO)
    luzes()
    T.camera((0, -3.0, 30), (0, 0, 0), num("lente", 58), foco=(0, 0, .2), fstop=2.2)
    return sc

# ------------------------------------------------------------- a agulha do FinAgent
def agulha():
    sc = T.nova_cena(W, H, SPP, exposure=num("exp", .55))
    sup = lambda x, y, lado=None: np.stack([x, y, .28 * np.sin(x * .5 + .4) * np.cos(y * .42) + .30 * np.exp(-((y - .5 * x - 2.6) / 1.2) ** 2)], -1)
    f = T.Feixe()
    T.tecer(f, sup, -12, 12, -10, num("ay", 11), *PANO["vinho"], ku=KU, kt=KT, var=.06)
    T.penugem(f, sup, -11, 11, -9, 10, 5000, lin("#a8405c"))
    f.criar("pano", T.material_fibra(sheen=.6))
    ponta, fundo = np.array([-4.8, -3.9, .62]), np.array([3.0, 2.75, 1.35])
    furo = np.array([.34, -.52, .80]); furo /= np.linalg.norm(furo)
    T.agulha(ponta, fundo, .27, olho_dir=furo, aco=(.62, .63, .67), olho_larg=.66)
    olho = ponta + (fundo - ponta) * .915; R = .165
    pts = np.array([[10.5, -8.0, .5], [7.2, -4.6, .40], [5.9, -1.2, .45], [4.6, .6, 1.3], olho + furo * .85 + [.35, -.10, 0], olho + furo * .12, olho - furo * .45 + [-.12, .1, 0],
                    [.7, 3.3, .42], [-1.6, 3.5, .36], [-4.4, 2.0, .36], [-6.6, 3.3, .40], [-10.5, 6.9, .4]])
    c = T.Feixe(); T.cordao(c, T.curva(pts), R, LINHA, pelos=260, semente=5, fk=44)
    c.criar("linha", T.material_fibra("fl", .5, .22))
    T.plano(-.6, 60, VINHO)
    luzes(1.15, 1.8)
    T.camera((.5, -13, 20), (0, .2, .4), num("lente", 66), foco=(1.9, 1.7, 1.1), fstop=.55, giro=0)
    return sc

# ------------------------------------------------------------- o nó, apertado por simulação
def no_eixo(aperto):
    """Corda com nó simples: parte do trevo polinomial e puxa as pontas, com colisão entre voltas."""
    arq = os.path.join(bpy.app.tempdir, "no.npy")
    N, R = 220, .50
    t = np.linspace(-2.0, 2.0, 1200)
    P = np.stack([(t ** 3 - 3 * t) * 1.25, (t ** 4 - 4 * t ** 2) * .70 + 1.4, (t ** 5 / 5 - 2 * t) * .75], -1)
    k = np.linspace(0, 1, 160)[1:, None]
    def ponta(p, sinal): return p + np.c_[sinal * k * 9.5, 1.5 * np.sin(k * np.pi * .9) * (1 - k) - k * p[1], k * (R - p[2])]
    P = np.r_[ponta(P[0], -1)[::-1], P, ponta(P[-1], 1)]
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    u = np.linspace(0, s[-1], N); P = np.stack([np.interp(u, s, P[:, k]) for k in range(3)], -1); L = u[1]
    ij = np.arange(N); longe = np.abs(ij[:, None] - ij[None]) > int(2.6 * R / L) + 1
    guarda = []
    alvo = np.array([12.0, .0, .5])
    passos = 2600
    for it in range(passos):
        k = min(1, it / 500)
        P[0] += np.clip((-alvo * [1, 1, -1]) - P[0], -.02, .02); P[-1] += np.clip(alvo - P[-1], -.02, .02)
        P[1:-1] += .16 * ((P[:-2] + P[2:]) / 2 - P[1:-1])
        for _ in range(6):
            D = P[1:] - P[:-1]; n = np.linalg.norm(D, axis=1, keepdims=True); c = D * (n - L) / n * .5
            P[:-1] += c; P[1:] -= c
        D = P[:, None] - P[None]; n = np.linalg.norm(D, axis=2) + 1e-9
        pen = np.where(longe & (n < 2 * R), 2 * R - n, 0)
        P += (D / n[..., None] * pen[..., None]).sum(1) * .32
        P[:, 2] = np.maximum(P[:, 2], R) * .995 + .005 * R
        if it % 40 == 0: guarda.append(P.copy())
    guarda.append(P.copy())
    i = aperto * (len(guarda) - 1); a = int(i); b = min(a + 1, len(guarda) - 1)
    return guarda[a] * (1 - i + a) + guarda[b] * (i - a), R

def no(ap):
    sc = T.nova_cena(W, H, SPP, exposure=num("exp", .1))
    P, R = no_eixo(ap)
    sup = lambda x, y, lado=None: np.stack([x, y, -.05 + .16 * np.sin(x * .4) * np.cos(y * .5 + 1) - .16 * np.exp(-(y / .7) ** 2)], -1)
    f = T.Feixe()
    T.tecer(f, sup, -12, 12, -8, 8, *PANO["linha"], ku=KU, kt=KT, var=.05)
    f.criar("pano", T.material_fibra(sheen=.3))
    c = T.Feixe(); T.cordao(c, T.curva(P, 900), R * .97, CEU, pelos=420, semente=3, fk=70, passo=4.6)
    c.criar("corda", T.material_fibra("fl", .55, .3))
    luzes(.85)
    T.camera((0, -9, 25), (0, 0, .3), num("lente", 62), foco=(0, -.3, 1), fstop=1.0)
    return sc

# ------------------------------------------------------------- ícone 3D: duas metades unidas pelo M
def icone():
    sc = T.nova_cena(W, H, SPP, True, exposure=num("exp", .12))
    L = 6.4; r0 = 1.45
    def dist(x, y):
        qx, qy = np.abs(x) - L / 2 + r0, np.abs(y) - L / 2 + r0
        return r0 - np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) - np.minimum(np.maximum(qx, qy), 0)
    furos = pontos_m(0, 0, 3.7, 3.1)
    def sup(x, y, lado=None):
        d = dist(x, y); q = np.abs(y); s = np.sign(y) if lado is None else lado
        Y = y + s * .075 * np.exp(-q / .5)
        z = .55 + .34 * (1 - np.exp(-np.clip(d, 0, None) / .8)) + dobra(d, .34) * 1.5 - .30 * np.exp(-(q / .16) ** 2)
        return np.stack([x, Y, repuxo(z, x, Y, furos)], -1)
    f = T.Feixe()
    T.tecer(f, sup, -L / 2, L / 2, -L / 2, L / 2, *PANO["bolso"], dentro=lambda x, y: dist(x, y) > 0, corte=lambda x, i: (0.0, .05), ku=KU + 2, kt=KT + 2)
    T.penugem(f, sup, -L / 2, L / 2, -L / 2, L / 2, 900, BRANCO, dentro=lambda x, y: dist(x, y) > .1)
    f.criar("pano", T.material_fibra())
    c = T.Feixe()
    for i, (a, b) in enumerate(furos): T.cordao(c, T.eixo_ponto(sup, a, b, .30), .30, LINHA, pelos=40, semente=900 + i, fk=44)
    c.criar("linha", T.material_fibra("fl", .5, .22))
    T.placa(dist, L, .46, VINHO); T.placa(dist, L, .03, PANO["bolso"][0], folga=.03)
    luzes(1.0, 1.2)
    if OPT.get("cam") == "lado":
        bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0)); bpy.context.object.is_shadow_catcher = True
        T.camera((-4.5, -13, 24), (0, -.05, .3), 80, foco=(-.4, -1.0, .9), fstop=1.2, giro=-7)
    else: T.camera((0, 0, 40), (0, 0, .3), 85, orto=num("orto", 6.75))
    return sc

# ------------------------------------------------------------- amostras picotadas com pictogramas bordados
def arco(cx, cy, r, a0, a1, n, folga=.10):
    a = np.radians(np.linspace(a0, a1, n + 1)); o = []
    for i in range(n):
        p, q = a[i] + (a[i + 1] - a[i]) * folga, a[i + 1] - (a[i + 1] - a[i]) * folga
        o.append(((cx + r * np.cos(p), cy + r * np.sin(p)), (cx + r * np.cos(q), cy + r * np.sin(q))))
    return o

def trilha(*pts, folga=.16):
    o = []
    for a, b in zip(pts[:-1], pts[1:]):
        a, b = np.array(a, float), np.array(b, float); d = (b - a) / np.linalg.norm(b - a) * folga
        o.append((tuple(a + d), tuple(b - d)))
    return o

DESENHOS = {  # desenho em um quadro de -2 a 2; cor do pano, cor da linha
    "gestao": ("camisa", "linha", trilha((-1.6, 1.7), (-1.6, -.7), (0, -1.7), (1.6, -.7), (1.6, 1.7)) + trilha((-1.6, 1.7), (0, 1.7), (1.6, 1.7)) + trilha((-.85, .55), (0, .55), (.85, .55), folga=.12)),
    "carteira": ("vinho", "ceu", arco(0, 0, 1.7, 100, 440, 9) + trilha((0, .1), (0, 1.6), folga=.1) + trilha((.1, -.05), (1.45, -.75), folga=.1) + trilha((-.1, -.05), (-1.45, -.75), folga=.1)),
    "investimentos": ("fita", "vinho", trilha((-1.5, -1.7), (-1.5, -.5)) + trilha((-.5, -1.7), (-.5, .2)) + trilha((.5, -1.7), (.5, .9)) + trilha((1.5, -1.7), (1.5, 1.7))),
    "mercado": ("linha", "branco", trilha((-1.9, -1.1), (-1.0, .25), (-.35, -.65), (.6, 1.0), (1.0, .35), (1.9, 1.6), folga=.13)),
    "estudos": ("branco", "linha", trilha((0, -1.3), (0, 1.0)) + trilha((0, 1.1), (-1.8, 1.5), (-1.8, -1.0), (0, -1.4)) + trilha((0, 1.1), (1.8, 1.5), (1.8, -1.0), (0, -1.4))),
    "ferramentas": ("camisa", "vinho", trilha((-1.7, 1.05), (-.4, 1.05), folga=.05) + trilha((-1.05, 1.7), (-1.05, .4), folga=.05) + trilha((.4, 1.05), (1.7, 1.05), folga=.05)
                    + trilha((-1.55, -.55), (-.55, -1.55), folga=.05) + trilha((-.55, -.55), (-1.55, -1.55), folga=.05) + trilha((.4, -.75), (1.7, -.75), folga=.05) + trilha((.4, -1.35), (1.7, -1.35), folga=.05)),
    "radar": ("vinho", "fita", [t for g in range(0, 180, 45) for t in trilha((.35 * np.cos(np.radians(g)), .35 * np.sin(np.radians(g))), (1.75 * np.cos(np.radians(g)), 1.75 * np.sin(np.radians(g))), folga=.05)]
              + [t for g in range(180, 360, 45) for t in trilha((.35 * np.cos(np.radians(g)), .35 * np.sin(np.radians(g))), (1.75 * np.cos(np.radians(g)), 1.75 * np.sin(np.radians(g))), folga=.05)]),
    "laboratorio": ("branco", "vinho", trilha((-.55, 1.6), (-.55, .4), (-1.6, -1.6), (0, -1.6), (1.6, -1.6), (.55, .4), (.55, 1.6)) + trilha((-.95, 1.75), (.95, 1.75), folga=.1) + trilha((-1.0, -.65), (1.0, -.65), folga=.12)),
    "noticias": ("camisa", "linha", trilha((-1.7, 1.45), (1.7, 1.45), folga=.05) + trilha((-1.7, .5), (-.2, .5), folga=.05) + trilha((-1.7, -.45), (-.2, -.45), folga=.05) + trilha((-1.7, -1.4), (-.2, -1.4), folga=.05)
                 + trilha((.35, .5), (1.7, .5), (1.7, -1.4), (.35, -1.4), (.35, .5), folga=.13)),
    "newsletter": ("fita", "linha", trilha((-1.8, 1.2), (0, 1.2), (1.8, 1.2), (1.8, -1.2), (0, -1.2), (-1.8, -1.2), (-1.8, 1.2)) + trilha((-1.6, .95), (0, -.25), (1.6, .95), folga=.14)),
    "agente": ("vinho", "linha", []),
}

def amostra(nome):
    sc = T.nova_cena(W, H, SPP, True, exposure=num("exp", .12))
    pano, fio, pontos = DESENHOS[nome]
    L, dente = 6.0, .30
    tri = lambda v: np.abs(((v / dente) % 1) - .5) * 2 * dente * .62      # borda picotada
    dist = lambda x, y: np.minimum(L / 2 - np.abs(x) - tri(y), L / 2 - np.abs(y) - tri(x))
    pontos = [tuple((px * 1.02, py * 1.02) for px, py in p) for p in pontos]
    def sup(x, y, lado=None):
        z = .30 + .10 * np.sin(x * .6 + len(nome)) * np.cos(y * .55 + 1) + .16 * smooth(1.8, 3.4, np.hypot(x, y)) * np.sin(np.arctan2(y, x) * 2 + len(nome))
        return np.stack([x, y, repuxo(z, x, y, pontos, .55)], -1)
    f = T.Feixe()
    T.tecer(f, sup, -L / 2, L / 2, -L / 2, L / 2, *PANO[pano], dentro=lambda x, y: dist(x, y) > 0, ku=KU, kt=KT, var=.07)
    T.penugem(f, sup, -L / 2, L / 2, -L / 2, L / 2, 700, PANO[pano][1], dentro=lambda x, y: dist(x, y) > .1)
    f.criar("pano", T.material_fibra())
    c = T.Feixe(); R = .175
    for i, (a, b) in enumerate(pontos): T.cordao(c, T.eixo_ponto(sup, a, b, R, n=60), R, FIO[fio], pelos=14, semente=700 + i, fk=30)
    if nome == "agente":
        ponta, fundo = np.array([-2.0, -1.75, .52]), np.array([1.55, 1.7, .72]); furo = np.array([.25, -.35, .9]); furo /= np.linalg.norm(furo)
        T.agulha(ponta, fundo, .19, olho_dir=furo, aco=(.70, .71, .75), olho_larg=.68)
        olho = ponta + (fundo - ponta) * .915
        T.cordao(c, T.curva([[2.0, -2.1, -.1], [2.0, -1.95, .45], [1.25, -.9, .50], [1.95, .2, .55], olho + furo * .5 + [.25, -.1, 0], olho, olho - furo * .28 + [-.1, .1, 0],
                             [.0, 1.75, .48], [-1.0, 1.1, .48], [-1.95, 1.75, .45], [-2.05, 1.95, -.1]]), .13, FIO[fio], pelos=40, semente=8, fk=30)
    c.criar("linha", T.material_fibra("fl", .5, .22))
    # chão que só recebe sombra
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0)); bpy.context.object.is_shadow_catcher = True
    luzes(.95, 1.2)
    T.camera((0, -5, 40), (.06, -.12, .2), 85, orto=num("orto", 6.9), giro={"g": 4, "c": -5, "i": 3, "m": -3, "e": 5, "f": -4, "r": 4, "l": -5, "n": 3, "a": -4}[nome[0]])
    return sc

# ------------------------------------------------------------- etiqueta de composição, em cetim branco
def etiqueta():
    sc = T.nova_cena(W, H, SPP, True, exposure=num("exp", .1))
    LX, LY = 11.0, 11.0 * H / W * .90
    dist = lambda x, y: np.minimum(LX / 2 - np.abs(x), LY / 2 - np.abs(y))
    furos = [((s * 4.95, y0), (s * 4.95, y0 + .62)) for s in (-1, 1) for y0 in np.arange(-LY / 2 + .35, LY / 2 - .8, .92)]
    def sup(x, y, lado=None):
        z = .16 + .24 * np.cos(np.clip(x / 4.9, -1, 1) * np.pi / 2) ** .8 + .05 * np.sin(x * .9 + 1) * np.sin(y * .7) + dobra(dist(x, y), .10) * 1.2
        return np.stack([x, y, repuxo(z, x, y, furos, .45)], -1)
    f = T.Feixe()
    T.tecer(f, sup, -LX / 2, LX / 2, -LY / 2, LY / 2, *PANO["branco"], dentro=lambda x, y: dist(x, y) > 0, sx=.024, sy=.036, amp=.006, ku=4, kt=5, var=.03)
    f.criar("pano", T.material_fibra(rough=.42, sheen=.1))
    c = T.Feixe()
    for i, (a, b) in enumerate(furos): T.cordao(c, T.eixo_ponto(sup, a, b, .085, n=40), .085, LINHA, pelos=8, semente=40 + i, fk=20)
    c.criar("linha", T.material_fibra("fl", .5, .22))
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0)); bpy.context.object.is_shadow_catcher = True
    luzes(.95, 1.1)
    T.camera((0, 0, 40), (0, 0, 0), 85, orto=11.8)
    return sc

# ------------------------------------------------------------- trama que se repete (textura do gráfico em 3D)
def trama():
    sc = T.nova_cena(W, H, SPP, exposure=num("exp", .1))
    nx, ny = 48, 26                          # fios por ladrilho (pares): o desenho fecha nas quatro bordas
    lx, ly = nx * .042, ny * .078
    sup = lambda x, y, lado=None: np.stack([x, y, np.zeros_like(x)], -1)
    f = T.Feixe()
    T.tecer(f, sup, -lx, 2 * lx, -ly, 2 * ly, *PANO[OPT.get("pano", "branco")], ku=KU, kt=KT, var=.05, ciclo=(nx, ny))
    f.criar("pano", T.material_fibra())
    T.luz("chave", (-40, 34, 30), (lx / 2, ly / 2, 0), 10, 42000, (1, .985, .96))
    sc.render.resolution_y = int(round(W * ly / lx))
    T.camera((lx / 2, ly / 2, 40), (lx / 2, ly / 2, 0), 85, orto=max(lx, ly))
    return sc

faz = {"heroi": heroi, "rasgo": rasgo, "no": no, "amostra": amostra}
if CENA in faz:
    for v in OPT.get("v", "1").split(","):
        if ":" in v:                                   # intervalo de quadros a:b:total -> t = quadro / total
            a, b, n = (int(q) for q in v.split(":")); lista = [(f"{q:03d}", q / n) for q in range(a, b + 1)]
        else: lista = [(v, v if CENA == "amostra" else float(v))]
        for rot, val in lista:
            alvo = SAIDA.replace("%", rot)
            if OPT.get("pula") and os.path.exists(alvo): continue
            sc = faz[CENA](val)
            render(sc, alvo, tuple(float(q) for q in OPT["regiao"].split(",")) if "regiao" in OPT else None)
else:
    render({"agulha": agulha, "icone": icone, "trama": trama, "etiqueta": etiqueta}[CENA](), SAIDA)
