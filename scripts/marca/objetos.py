# Objetos da página inicial. Uso: blender -b -P scripts/marca/objetos.py -- <nomes,separados,por,vírgula> <quadros> <resolução> <amostras> [só este quadro]
import sys, os, math, bmesh; AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
from kit import *
OUT = os.path.join(AQUI, 'quadros', '')
args = sys.argv[sys.argv.index('--')+1:]; which = args[0].split(','); NF = int(args[1]); RES = int(args[2]); SMP = int(args[3]); only = int(args[4]) if len(args) > 4 else None
METAL['esmalte'] = ('#1F6B58', .3); METAL['patina'] = ('#86BCA9', .38)

def ease(x): x = max(0, min(1, x)); return x*x*(3-2*x)
def mat(ob, m, face=None):
    ob.data.materials.append(face or m); ob.data.materials.append(m); return ob
def arc(name, ri, ro, t, a0, a1, m, face=None, bevel=.02):
    ob = lathe(name, ri, ro, t, bevel=bevel, a0=a0, a1=a1, seg=200)
    # tampas nas pontas do arco
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    ed = [e for e in bm.edges if e.is_boundary]
    fs = bmesh.ops.holes_fill(bm, edges=ed, sides=0)['faces']
    for f in fs: f.material_index = 1; f.smooth = False
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free()
    return mat(ob, m, face)
def gear(name, r, t, teeth, depth, m, hole=.0):
    n = teeth*32; pts = []
    for i in range(n):
        a = i/n*2*math.pi; w = math.sin(a*teeth); k = max(-1, min(1, w*2.6)); pts.append((( r+depth*.5*k)*math.cos(a), (r+depth*.5*k)*math.sin(a)))
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = t/2-.02; c.bevel_depth = .02; c.bevel_resolution = 3
    def sp(P):
        s = c.splines.new('POLY'); s.points.add(len(P)-1); s.use_cyclic_u = True
        for q, p in zip(s.points, P): q.co = (*p, 0, 1)
    sp(pts)
    if hole: sp([(hole*math.cos(i/160*2*math.pi), hole*math.sin(i/160*2*math.pi)) for i in range(160)])
    ob = bpy.data.objects.new(name, c); bpy.context.collection.objects.link(ob); c.materials.append(m); return ob
def empty(name): 
    e = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(e); return e

def gestao():
    m = metal('latao'); f = metal('latao', R+'bolso.png'); f2 = metal('cobre', R+'bolso.png'); m2 = metal('cobre')
    a, b = math.radians(18), math.radians(72)
    arc('corpo', 0, 1, .2, b, a+2*math.pi, m, f); w = arc('cunha', 0, 1, .2, a+.012, b-.012, m2, f2)
    root = empty('g')
    for o in bpy.data.objects:
        if o.type == 'MESH': o.parent = root
    def fr(t):
        k = 1-ease(t*1.35); mid = (a+b)/2
        w.location = (math.cos(mid)*.42*k, math.sin(mid)*.42*k, .55*k); w.rotation_euler = (.5*k, -.35*k, .5*k)
        root.rotation_euler = (0, 0, math.radians(-8+12*t))
    return fr
def carteira():
    cols = [('latao', 40), ('cobre', 22), ('niquel', 18), ('esmalte', 12), ('patina', 8)]; a = 0; ps = []; root = empty('c')
    for i, (c, p) in enumerate(cols):
        s = p/100*2*math.pi; o = arc('s%d' % i, .52, 1, .16+.10*(4-i)*.55, a+.035, a+s-.035, metal(c)); o.parent = root; ps.append((o, a+s/2, .16+.055*(4-i))); a += s
    def fr(t):
        for i, (o, mid, h) in enumerate(ps):
            k = ease(t*2.2-i*.24); e = .22*(1-k)
            o.location = (math.cos(mid)*e, math.sin(mid)*e, h/2-.1+.18*(1-k))
        root.rotation_euler = (0, 0, math.radians(30+70*t))
    return fr
def investimentos():
    cs = []; root = empty('i'); fs = {c: metal(c, R+'pct.png') for c in ('cobre', 'niquel', 'latao')}; ms = {c: metal(c) for c in fs}
    for j, (c, n, x, y) in enumerate((('cobre', 3, -.78, -.28), ('niquel', 6, .02, .12), ('latao', 10, .80, -.2))):
        for i in range(n):
            o = mat(lathe('m', 0, .37, .1, reeds=80, reed_depth=.006, bevel=.01), ms[c], fs[c]); o.parent = root
            h = (j*7+i*13) % 5; cs.append((o, x+(h-2)*.006, y+((h*3) % 5-2)*.006, i, j, n)); o.rotation_euler[2] = h*.9 if i < n-1 else .15
    def fr(t):
        for o, x, y, i, j, n in cs:
            k = ease(t*3.4-(j*3+i)*.17); o.location = (x, y, -.45+i*.104+(1-k)*1.3); o.scale = (1, 1, 1) if k > 0 or i == 0 else (0, 0, 0)
        root.rotation_euler = (0, 0, math.radians(-12+24*t))
    return fr
def estudos():
    root = empty('e'); c = mat(lathe('moeda', 0, 1, .14, reeds=150), metal('niquel'), metal('niquel', R+'pct.png')); c.parent = root; c.location = (-.12, .1, -.2)
    l = empty('lupa'); r = mat(lathe('aro', .47, .56, .13, bevel=.03), metal('latao')); r.parent = l
    bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=64, radius=1); g = bpy.context.object; g.scale = (.475, .475, .10); g.parent = l; bpy.ops.object.shade_smooth()
    gm = bpy.data.materials.new('vidro'); gm.use_nodes = True; b = gm.node_tree.nodes['Principled BSDF']; b.inputs['Transmission Weight'].default_value = 1; b.inputs['Roughness'].default_value = 0; b.inputs['IOR'].default_value = 1.5; b.inputs['Base Color'].default_value = (.96, .99, .98, 1); g.data.materials.append(gm)
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=.062, depth=.95, location=(.56+.46, 0, 0), rotation=(0, math.pi/2, 0)); h = bpy.context.object; h.parent = l; h.data.materials.append(metal('cobre')); bpy.ops.object.shade_smooth()
    bv = h.modifiers.new('b', 'BEVEL'); bv.width = .03; bv.segments = 4
    l.rotation_euler = (0, 0, math.radians(-42)); l.parent = root
    def fr(t):
        a = math.radians(205-150*ease(t)); l.location = (-.12+.42*math.cos(a), .1+.42*math.sin(a)-.05, .32); l.rotation_euler[2] = math.radians(-50+16*t)
    return fr
def ferramentas():
    a = gear('a', .66, .22, 20, .115, metal('latao'), .2); b = gear('b', .396, .22, 12, .115, metal('cobre'), .13); c = gear('c', .264, .22, 8, .115, metal('niquel'), .08)
    a.location = (-.38, -.12, 0); d = .66+.396+.012; an = math.radians(28); b.location = (-.38+d*math.cos(an), -.12+d*math.sin(an), 0)
    d2 = .396+.264+.012; an2 = math.radians(-78); b2 = b.location; c.location = (b2[0]+d2*math.cos(an2), b2[1]+d2*math.sin(an2), 0)
    def fr(t):
        r = math.radians(36*t); a.rotation_euler[2] = r
        # encaixe: no ponto de contato, dente de um cai no vão do outro
        b.rotation_euler[2] = -(20/12)*(r-an) + an + math.pi + math.pi/12
        rb = b.rotation_euler[2]; c.rotation_euler[2] = -(12/8)*(rb-an2) + an2 + math.pi + math.pi/8
    return fr
def daily():
    root = empty('d'); pm = metal('patina', rough=.42); pl = metal('niquel', rough=.3)
    def poly(name, P, z, t, m):
        c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = t/2; c.bevel_depth = .008; c.bevel_resolution = 2
        s = c.splines.new('POLY'); s.points.add(len(P)-1); s.use_cyclic_u = True
        for q, p in zip(s.points, P): q.co = (*p, 0, 1)
        o = bpy.data.objects.new(name, c); bpy.context.collection.objects.link(o); c.materials.append(m); o.location.z = z; o.parent = root; return o
    w, h = 1.05, .7
    poly('corpo', [(-w, -h), (w, -h), (w, h), (-w, h)], -.06, .05, pl)
    poly('base', [(-w+.02, -h+.01), (w-.02, -h+.01), (.1, .06), (-.1, .06)], -.012, .012, pl)
    poly('aba', [(-w+.01, h-.01), (w-.01, h-.01), (.1, -.10), (-.1, -.10)], .022, .012, pl)
    c = mat(lathe('selo', 0, .36, .1, reeds=80, reed_depth=.006), metal('latao'), metal('latao', R+'daily.png')); c.parent = root
    def fr(t):
        k = ease(t*1.3); c.location = (0, -.1, .1+1.0*(1-k)); c.rotation_euler = (math.radians(-200*(1-k)), 0, math.radians(-10+10*k)); root.rotation_euler = (0, 0, math.radians(14-18*t))
    return fr
def liso():
    # latão polido, sem ruído de rugosidade: as faces do m são grandes e planas
    m = bpy.data.materials.new('liso'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb('#F2B640'); b.inputs['Metallic'].default_value = 1; b.inputs['Roughness'].default_value = .24
    return m

def marca():
    c = bpy.data.curves.new('m', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'
    P = []; k = 1/32
    def A(cx, cy, r, a0, a1, n=48):
        for i in range(n+1): a = math.radians(a0+(a1-a0)*i/n); P.append((cx+r*math.cos(a), cy-r*math.sin(a)))
    th = math.degrees(math.asin(12.49/16))
    P.append((6, 60)); A(22, 22, 16, 180, th if False else 51.3); A(42, 22, 16, 128.7, 0); P.append((58, 31)); P.append((46, 31)); A(42, 22, 4, 0, 180); P.append((38, 50)); P.append((26, 50)); A(22, 22, 4, 0, 180); P.append((18, 60))
    s = c.splines.new('POLY'); s.points.add(len(P)-1); s.use_cyclic_u = True
    for q, (x, y) in zip(s.points, P): q.co = ((x-32)*k, (33-y)*k, 0, 1)
    c.extrude = .2; c.bevel_depth = .06; c.bevel_resolution = 8
    o = bpy.data.objects.new('m', c); bpy.context.collection.objects.link(o); c.materials.append(liso()); o.rotation_euler = (math.radians(0), 0, 0); root = empty('r'); o.parent = root; o.location.z = 0
    def fr(t): root.rotation_euler = (math.radians(10-2*t), math.radians(-82+60*(1-(1-t)**2)), 0)
    return fr

os.makedirs(OUT, exist_ok=True)
for w in which:
    s = reset(SMP, RES, RES); world('#0B3029', .8); studio(.8)
    area((-1.5, -2.0, 5.0), (0, 0, 0), 2.2, 34, '#FFFFFF', 2.2)
    fr = globals()[w]()
    if w == 'marca':
        camera((0, 0, 9), (0, 0, 0), 118)
        area((-7, .5, 1.5), (0, 0, 0), 3, 620, '#FFF1DC', 7)
        area((7, 0, 0), (0, 0, 0), 2.5, 520, '#FFFFFF', 7)
        area((0, 7, 3), (0, 0, 0), 7, 420, '#FFFFFF', 2)
        area((0, -6, 1), (0, 0, 0), 6, 160, '#FFD9A8', 2)
        area((-3.5, 5.5, 9), (0, 0, 0), 5, 900, '#FFF6EA', 2.5)
    elif w == 'estudos': camera((0, -5.6, 6.2), (.12, 0, -.03), 90)
    else: camera((0, -5.6, 6.2), (0, 0, -.03), 108)
    for i in range(NF):
        if only is not None and i != only: continue
        fr(i/(NF-1) if NF > 1 else 1); render(OUT+'%s_%02d.png' % (w, i))
