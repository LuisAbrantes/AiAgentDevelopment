"""
Tecido, linha e agulha da Monixing, gerados fibra por fibra.

Nada aqui é textura: cada fio do oxford é um feixe de fibras torcidas (curvas do Cycles), trama e urdume se
cruzam de verdade e a linha laranja é um cordão de três cabos. Usado por cenas.py para gerar toda a arte da marca.
Unidade: 1 = cerca de 1 cm.
"""
import bpy
import numpy as np
from mathutils import Matrix, Vector

TAU = np.pi * 2
rng = np.random.default_rng(7)

def semear(*k):
    """Mesma semente para o mesmo fio em todo quadro: nada cintila na animação."""
    global rng
    rng = np.random.default_rng([abs(int(v)) + (10 ** 6 if v < 0 else 0) for v in k])

# ---------------------------------------------------------------- cores (sRGB -> linear)
def lin(hexa):
    c = np.array([int(hexa[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

# ---------------------------------------------------------------- cena
def nova_cena(w, h, samples=96, transparente=False, exposure=0.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "METAL"
    sc.cycles.device = "GPU"
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.02
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = "OPENIMAGEDENOISE"
    sc.cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    sc.cycles.max_bounces = 5
    sc.cycles.diffuse_bounces = 3
    sc.cycles.glossy_bounces = 2
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.film_transparent = transparente
    sc.render.use_persistent_data = False
    sc.view_settings.view_transform = "Khronos PBR Neutral"
    sc.view_settings.exposure = exposure
    try:
        sc.cycles_curves.shape = "THICK"
        sc.cycles_curves.subdivisions = 2
    except Exception as e:
        print("curvas:", e)
    world = bpy.data.worlds.new("mundo")
    sc.world = world
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value = (0.80, 0.88, 1.0, 1)
    bg.inputs[1].default_value = 0.55
    return sc

def luz(nome, pos, alvo, tam, energia, cor=(1, 1, 1), tam_y=None):
    d = bpy.data.lights.new(nome, "AREA")
    d.energy, d.size, d.color = energia, tam, cor
    if tam_y:
        d.shape = "RECTANGLE"; d.size_y = tam_y
    o = bpy.data.objects.new(nome, d)
    o.location = pos
    o.rotation_euler = (Vector(alvo) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)
    return o

def camera(pos, alvo, lente=85, foco=None, fstop=None, orto=None, giro=0.0):
    """giro em graus: inclina o quadro mantendo o eixo Y do pano para cima"""
    c = bpy.data.cameras.new("cam")
    o = bpy.data.objects.new("cam", c)
    fr = (Vector(alvo) - Vector(pos)).normalized()
    up = Vector((np.sin(np.radians(giro)), np.cos(np.radians(giro)), 0))
    di = fr.cross(up).normalized(); up = di.cross(fr)
    o.matrix_world = Matrix(((di.x, up.x, -fr.x, pos[0]), (di.y, up.y, -fr.y, pos[1]), (di.z, up.z, -fr.z, pos[2]), (0, 0, 0, 1)))
    c.lens = lente
    c.clip_end = 500
    if orto:
        c.type = "ORTHO"; c.ortho_scale = orto
    if fstop:
        c.dof.use_dof = True
        c.dof.focus_distance = (Vector(foco if foco is not None else alvo) - Vector(pos)).length
        c.dof.aperture_fstop = fstop
    bpy.context.scene.collection.objects.link(o)
    bpy.context.scene.camera = o
    return o

_mats = {}
def material_fibra(nome="fibra", rough=0.62, sheen=0.35):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    a = nt.nodes.new("ShaderNodeAttribute"); a.attribute_name = "cor"
    nt.links.new(a.outputs["Color"], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = rough
    for k, v in (("Sheen Weight", sheen), ("Sheen Roughness", 0.5), ("Specular IOR Level", 0.25)):
        if k in p.inputs: p.inputs[k].default_value = v
    return m

def material_liso(nome, cor, metal=0.0, rough=0.5):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = (*cor, 1)
    p.inputs["Metallic"].default_value = metal
    p.inputs["Roughness"].default_value = rough
    return m

# ---------------------------------------------------------------- curvas -> Blender
class Feixe:
    """Acumula curvas (pontos, raio, cor) e cria um único objeto de curvas."""
    def __init__(self): self.p, self.r, self.n, self.c = [], [], [], []
    def add(self, pts, raio, cor):
        """pts: (curvas, pontos, 3); raio: escalar ou (curvas, pontos); cor: (3,) ou (curvas, 3)"""
        k, n, _ = pts.shape
        if k == 0 or n < 2: return
        self.p.append(pts.reshape(-1, 3).astype(np.float32))
        self.r.append(np.broadcast_to(np.asarray(raio, np.float32), (k, n)).reshape(-1) if np.ndim(raio) != 1
                      else np.repeat(np.asarray(raio, np.float32), n))
        self.n.append(np.full(k, n, np.int32))
        self.c.append(np.broadcast_to(np.asarray(cor, np.float32), (k, 3)).reshape(-1, 3))
    def criar(self, nome, mat):
        if not self.p: return None
        P, R, N, C = np.concatenate(self.p), np.concatenate(self.r), np.concatenate(self.n), np.concatenate(self.c)
        cu = bpy.data.hair_curves.new(nome)
        cu.add_curves(N.tolist())
        cu.attributes["position"].data.foreach_set("vector", P.ravel())
        ra = cu.attributes.get("radius") or cu.attributes.new("radius", "FLOAT", "POINT")
        ra.data.foreach_set("value", R.ravel())
        co = cu.attributes.new("cor", "FLOAT_COLOR", "CURVE")
        co.data.foreach_set("color", np.c_[C, np.ones(len(C), np.float32)].ravel())
        cu.materials.append(mat)
        o = bpy.data.objects.new(nome, cu)
        bpy.context.scene.collection.objects.link(o)
        print(f"{nome}: {len(N)} fibras, {len(P)} pontos")
        return o

# ---------------------------------------------------------------- superfície: função (x, y) -> (x', y', z)
def normal_de(sup, x, y, e=0.012):
    a = sup(x + e, y); b = sup(x - e, y); c = sup(x, y + e); d = sup(x, y - e)
    n = np.cross(a - b, c - d)
    return n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9)

def fibras_do_fio(centro, normal, raio, k, torcao, comp, fase, espalha=None):
    """centro (n,3), normal (n,3) -> (k,n,3): fibras em dois anéis, torcidas ao longo do fio."""
    T = np.gradient(centro, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
    B = np.cross(T, normal); B /= np.linalg.norm(B, axis=1, keepdims=True) + 1e-9
    N = np.cross(B, T)
    ks = np.arange(k)
    fora = ks < int(round(k * 0.72))
    rr = np.where(fora, 0.72, 0.30) * raio * rng.uniform(0.9, 1.12, k)
    ang = np.where(fora, ks / max(1, fora.sum()), (ks - fora.sum()) / max(1, (~fora).sum())) * TAU + fase + rng.uniform(-.2, .2, k)
    a = ang[:, None] + torcao * comp[None, :]
    rr = rr[:, None] * (1 + 0.10 * np.sin(comp[None, :] * rng.uniform(3, 9, k)[:, None] + rng.uniform(0, TAU, k)[:, None]))
    if espalha is not None: rr = rr * (1 + espalha[None, :])
    return centro[None] + (np.cos(a) * rr)[..., None] * B[None] + (np.sin(a) * rr)[..., None] * N[None]

def corridas(m, minimo=4):
    """trechos contínuos verdadeiros de uma máscara"""
    b = np.flatnonzero(np.diff(np.r_[False, m, False].astype(int)))
    return [(a, z) for a, z in zip(b[::2], b[1::2]) if z - a >= minimo]

def tecer(f, sup, x0, x1, y0, y1, cor_urd, cor_tra, dentro=None, corte=None, sx=0.042, sy=0.078, ku=6, kt=9, amp=0.020, ppp=3, var=0.10, ciclo=None):
    """
    Oxford: pares de fios finos coloridos (urdume, vertical) cruzando um fio branco mais grosso (trama, horizontal).
    dentro(x, y) -> bool recorta a peça; corte(x, i) -> (y, desfiado) ou None abre um rasgo nos fios verticais; sup recebe então o lado (-1 ou 1).
    """
    ru, rt = sx * 0.50, sy * 0.44
    ys = np.arange(y0, y1, sy / ppp)
    for i in range(int(np.floor(x0 / sx)), int(np.ceil(x1 / sx))):
        semear(1, i % ciclo[0] if ciclo else i)
        x = i * sx + rng.normal(0, sx * 0.05)
        par = i // 2
        cor = np.clip(cor_urd * (1 + rng.normal(0, var, 3).mean() * 2), 0, 1)
        trechos = [(ys, None)]
        if corte is not None:
            c = corte(x, i)
            if c is not None:
                fr = np.clip(np.abs(rng.normal(0, 0.11, 2)), .02, .30) * c[1]
                trechos = [(np.append(ys[ys < c[0] - .02], np.linspace(c[0] - .01, c[0] + fr[0], 5)), -1),
                           (np.append(np.linspace(c[0] - fr[1], c[0] + .01, 5), ys[ys > c[0] + .02]), 1)]
        if dentro is not None:
            trechos = [(yy[a:b], lado) for yy, lado in trechos for a, b in corridas(dentro(np.full_like(yy, x), yy))]
        for yy, lado in trechos:
            if len(yy) < 4: continue
            z = amp * np.cos(np.pi * yy / sy + np.pi * par)
            xx = np.full_like(yy, x) + 0.004 * np.sin(yy * 2.1 + i)
            esp = None
            su = sup
            if lado:
                d = np.clip(-lado * (yy - c[0]), None, 0) if False else np.abs(yy - c[0]) * (np.sign(yy - c[0]) != lado)
                esp = 1.1 * np.exp(-np.abs(yy - c[0]) / 0.05)
                xx = xx + rng.normal(0, 0.5) * d
                su = lambda X, Y, L=lado: sup(X, Y, L)
            P = su(xx, yy); N = normal_de(su, xx, yy)
            C = P + N * z[:, None]
            f.add(fibras_do_fio(C, N, ru, ku, 26, yy, rng.uniform(0, TAU), esp), ru * 0.33, cor)
    xs = np.arange(x0, x1, 2 * sx / ppp)
    for j in range(int(np.floor(y0 / sy)), int(np.ceil(y1 / sy))):
        semear(2, j % ciclo[1] if ciclo else j)
        y = j * sy + rng.normal(0, sy * 0.012)
        cor = np.clip(cor_tra * (1 + rng.normal(0, var * .5)), 0, 1); fase = rng.uniform(0, TAU)
        for a, b in (corridas(dentro(xs, np.full_like(xs, y))) if dentro is not None else [(0, len(xs))]):
            xx = xs[a:b]
            z = -amp * np.cos(np.pi * (xx / (2 * sx)) + np.pi * j)
            yy = np.full_like(xx, y) + 0.006 * np.sin(xx * 1.7 + j)
            P = sup(xx, yy); N = normal_de(sup, xx, yy)
            C = P + N * z[:, None]
            f.add(fibras_do_fio(C, N, rt, kt, 15, xx, fase), rt * 0.30, cor)

def penugem(f, sup, x0, x1, y0, y1, n, cor, dentro=None, comp=(0.10, 0.34), raio=0.0022):
    semear(3, n)
    x = rng.uniform(x0, x1, n); y = rng.uniform(y0, y1, n)
    if dentro is not None:
        m = dentro(x, y); x, y = x[m], y[m]
    n = len(x); t = np.linspace(0, 1, 7)[None]
    L = rng.uniform(*comp, n)[:, None]; a = rng.uniform(0, TAU, n)[:, None]; g = rng.normal(0, 2.4, n)[:, None]
    X = x[:, None] + np.cos(a + g * t) * L * t * .7; Y = y[:, None] + np.sin(a + g * t) * L * t * .7
    P = sup(X.ravel(), Y.ravel()); N = normal_de(sup, X.ravel(), Y.ravel())
    h = (0.035 + np.sin(t * np.pi * .8) * rng.uniform(.02, .10, n)[:, None]).ravel()
    P = (P + N * h[:, None]).reshape(n, 7, 3)
    f.add(P, raio, cor * rng.uniform(.85, 1.1, (n, 1)))

# ---------------------------------------------------------------- linha de três cabos
def cordao(f, eixo, raio, cor, cabos=3, passo=5.2, fk=34, pelos=60, ref=(0, 0, 1), semente=0):
    """eixo (n,3) já reamostrado por comprimento. Cada cabo é um feixe torcido em sentido contrário."""
    semear(4, semente)
    seg = np.linalg.norm(np.diff(eixo, axis=0), axis=1); s = np.r_[0, np.cumsum(seg)]
    n = max(12, int(s[-1] / (raio * 0.16)))
    u = np.linspace(0, s[-1], n)
    C = np.c_[[np.interp(u, s, eixo[:, k]) for k in range(3)]].T
    T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    # referencial transportado, para a torção não pular
    N = np.zeros_like(T); v = np.cross(T[0], np.cross(np.array(ref, float), T[0]))
    if np.linalg.norm(v) < 1e-4: v = np.cross(T[0], [1, 0, 0.3])
    N[0] = v / np.linalg.norm(v)
    for i in range(1, n):
        v = N[i - 1] - T[i] * np.dot(N[i - 1], T[i]); N[i] = v / (np.linalg.norm(v) + 1e-9)
    B = np.cross(T, N)
    rc = raio * 0.53
    for c in range(cabos):
        a = TAU * c / cabos + TAU * u / (raio * passo)
        A = C + (np.cos(a) * raio * 0.50)[:, None] * N + (np.sin(a) * raio * 0.50)[:, None] * B
        for anel, k, rr in ((0, int(fk * .68), .86), (1, int(fk * .32), .45)):
            ph = np.arange(k) / k * TAU + rng.uniform(0, 1)
            w = ph[:, None] - TAU * u[None] / (raio * passo * 1.15)
            r = rc * rr * (1 + 0.05 * np.sin(u[None] / raio * rng.uniform(.8, 2.4, k)[:, None] + rng.uniform(0, TAU, k)[:, None]))
            P = A[None] + (np.cos(w) * r)[..., None] * N[None] + (np.sin(w) * r)[..., None] * B[None]
            f.add(P, rc * 0.125, np.clip(cor * rng.uniform(.88, 1.08, (k, 1)), 0, 1))
    # fiapos
    k = pelos
    i0 = rng.integers(0, n - 2, k); t = np.linspace(0, 1, 8)
    ang = rng.uniform(0, TAU, k); L = rng.uniform(.5, 1.6, k) * raio; giro = rng.normal(0, 1.8, k)
    P = np.zeros((k, 8, 3))
    for q in range(k):
        i = i0[q]; a = ang[q] + giro[q] * t
        r = raio * 0.9 + L[q] * .45 * t ** 1.4
        P[q] = C[i] + T[i] * (t * L[q])[:, None] + N[i] * (np.cos(a) * r)[:, None] + B[i] * (np.sin(a) * r)[:, None]
    f.add(P, rc * 0.055, cor)

def eixo_ponto(sup, a, b, raio, alto=0.86, fundo=1.5, p=4.2, n=90):
    """Um ponto de costura: sobe no furo a, corre rente ao tecido e mergulha no furo b."""
    a, b = np.array(a, float), np.array(b, float)
    L = np.linalg.norm(b - a); d = (b - a) / L
    th = np.linspace(np.pi, 0, n)
    c, s = np.cos(th), np.sin(th)
    l = np.sign(c) * np.abs(c) ** (2 / p); h = np.abs(s) ** (2 / 2.2)
    X = a[0] + d[0] * (l + 1) / 2 * L; Y = a[1] + d[1] * (l + 1) / 2 * L
    P = sup(X, Y)
    meio = sup(np.linspace(a[0], b[0], n), np.linspace(a[1], b[1], n))[:, 2]
    base = np.convolve(np.pad(meio, 12, mode="edge"), np.ones(25) / 25, "valid")
    zb = np.interp((l + 1) / 2, np.linspace(0, 1, n), base)
    P[:, 2] = zb + raio * (alto + 0.12 * np.sin((l + 1) / 2 * np.pi)) * h - (1 - h) * raio * fundo
    return P

# ---------------------------------------------------------------- agulha
def agulha(ponta, fundo, raio=0.085, nome="agulha", olho_dir=None, aco=(0.36, 0.37, 0.41), olho_larg=.52):
    """Agulha de aço com olho alongado. ponta e fundo em coordenadas do mundo."""
    ponta, fundo = Vector(ponta), Vector(fundo)
    L = (fundo - ponta).length
    n, m = 90, 28
    vs, fs = [], []
    for i in range(n):
        t = i / (n - 1)
        r = raio * min(1, (t / 0.55) ** 0.62) * (1 if t < .985 else max(0.05, (1 - ((t - .985) / .015) ** 2)) ** .5)
        ch = 1 + 0.25 * float(smooth(.80, .90, np.array(t)))
        for j in range(m):
            a = TAU * j / m
            vs.append((np.cos(a) * r * ch, np.sin(a) * r * (2 - ch), t * L))
    for i in range(n - 1):
        for j in range(m):
            fs.append((i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j))
    fs.append(tuple(range(m))[::-1]); fs.append(tuple((n - 1) * m + j for j in range(m)))
    me = bpy.data.meshes.new(nome); me.from_pydata(vs, [], fs); me.update()
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(nome, me)
    bpy.context.scene.collection.objects.link(o)
    # olho: furo alongado atravessando a largura
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16)
    fu = bpy.context.object; fu.scale = (raio * olho_larg, raio * 3, L * .042); fu.location = (0, 0, L * .915); fu.hide_render = True
    b = o.modifiers.new("olho", "BOOLEAN"); b.object = fu; b.operation = "DIFFERENCE"; b.solver = "EXACT"
    o.location = ponta
    ez = (fundo - ponta).normalized()
    if olho_dir is None:
        o.rotation_euler = ez.to_track_quat("Z", "X").to_euler()
    else:                                              # o furo do olho (eixo Y local) aponta para olho_dir
        ey = Vector(olho_dir); ey = (ey - ez * ey.dot(ez)).normalized(); ex = ey.cross(ez)
        o.matrix_world = Matrix(((ex.x, ey.x, ez.x, ponta.x), (ex.y, ey.y, ez.y, ponta.y), (ex.z, ey.z, ez.z, ponta.z), (0, 0, 0, 1)))
    fu.parent = o
    me.materials.append(material_liso("aco", aco, 1.0, 0.13))
    return o

def plano(z, tam, cor, rough=0.9, nome="forro"):
    bpy.ops.mesh.primitive_plane_add(size=tam, location=(0, 0, z))
    o = bpy.context.object; o.name = nome
    o.data.materials.append(material_liso(nome, cor, 0, rough))
    return o

def curva(pts, n=700):
    """Catmull-Rom centrípeta, reamostrada por comprimento."""
    P = np.asarray(pts, float); P = np.r_[[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]
    o = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1:i + 3]
        t = [0]
        for a, b in ((p0, p1), (p1, p2), (p2, p3)): t.append(t[-1] + max(1e-4, np.linalg.norm(b - a)) ** .5)
        u = np.linspace(t[1], t[2], 60, endpoint=False)[:, None]
        A1 = (t[1] - u) / (t[1] - t[0]) * p0 + (u - t[0]) / (t[1] - t[0]) * p1
        A2 = (t[2] - u) / (t[2] - t[1]) * p1 + (u - t[1]) / (t[2] - t[1]) * p2
        A3 = (t[3] - u) / (t[3] - t[2]) * p2 + (u - t[2]) / (t[3] - t[2]) * p3
        B1 = (t[2] - u) / (t[2] - t[0]) * A1 + (u - t[0]) / (t[2] - t[0]) * A2
        B2 = (t[3] - u) / (t[3] - t[1]) * A2 + (u - t[1]) / (t[3] - t[1]) * A3
        o.append((t[2] - u) / (t[2] - t[1]) * B1 + (u - t[1]) / (t[2] - t[1]) * B2)
    C = np.concatenate(o + [P[-2:-1]])
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
    u = np.linspace(0, s[-1], n)
    return np.stack([np.interp(u, s, C[:, k]) for k in range(3)], -1)

def plano_curvo(sup, x0, x1, y0, y1, cor, n=60, nome="forro"):
    x, y = np.meshgrid(np.linspace(x0, x1, n), np.linspace(y0, y1, n))
    P = sup(x.ravel(), y.ravel())
    q = [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(n - 1) for j in range(n - 1)]
    me = bpy.data.meshes.new(nome); me.from_pydata(P.tolist(), [], q); me.materials.append(material_liso(nome, cor, 0, .9))
    o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o)
    return o

def placa(dist, L, z, cor, n=120, folga=.22):
    """miolo escuro sob o ícone: aparece só na costura"""
    g = np.linspace(-L / 2, L / 2, n); v = {}; vs, fs = [], []
    for i, x in enumerate(g):
        for j, y in enumerate(g):
            if dist(np.array(x), np.array(y)) > folga: v[i, j] = len(vs); vs.append((x, y, z))
    for (i, j) in v:
        q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
        if all(k in v for k in q): fs.append(tuple(v[k] for k in q))
    me = bpy.data.meshes.new("miolo"); me.from_pydata(vs, [], fs); me.materials.append(material_liso("miolo", cor, 0, .9))
    o = bpy.data.objects.new("miolo", me); bpy.context.scene.collection.objects.link(o)
