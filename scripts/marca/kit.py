# Kit comum: geometria da moeda, metais, luz de estúdio e render (Blender 5.x)
import bpy, math, numpy as np, os
from mathutils import Vector, Matrix
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'relevo', '')

def reset(engine_samples=96, w=1200, h=1200, transparent=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    try:
        pr = bpy.context.preferences.addons['cycles'].preferences
        pr.compute_device_type = 'METAL'; pr.get_devices()
        for d in pr.devices: d.use = d.type == 'METAL'
        s.cycles.device = 'GPU'
    except Exception as e: print('cpu', e)
    s.cycles.samples = engine_samples
    s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = 0.02
    s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.cycles.max_bounces = 8
    s.render.film_transparent = transparent
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.use_persistent_data = True
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'AgX'
    try: s.view_settings.look = 'AgX - Medium High Contrast'
    except Exception: pass
    return s

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple(((x/12.92) if x <= .04045 else ((x+.055)/1.055)**2.4) for x in c) + (1,)

METAL = {'cobre': ('#D9784F', .27), 'niquel': ('#D7D8D6', .25), 'latao': ('#F0B84A', .25), 'tinta': ('#0B3029', .35)}

def metal(name, relief=None, strength=.95, dist=.02, uv='strip', rough=None, brushed=True):
    m = bpy.data.materials.new(name + (os.path.basename(relief) if relief else ''))
    m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    col, r0 = METAL[name]
    b.inputs['Base Color'].default_value = srgb(col)
    b.inputs['Metallic'].default_value = 1
    b.inputs['Roughness'].default_value = rough if rough is not None else r0
    prev = None
    # micro-riscos: variação de rugosidade, para o metal não parecer plástico
    tc = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 9; n.inputs['Detail'].default_value = 9
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    mr = nt.nodes.new('ShaderNodeMapRange'); r = rough if rough is not None else r0
    mr.inputs['To Min'].default_value = r*.88; mr.inputs['To Max'].default_value = r*1.15; mr.inputs['From Min'].default_value = .3; mr.inputs['From Max'].default_value = .7
    nt.links.new(n.outputs[0], mr.inputs['Value']); nt.links.new(mr.outputs[0], b.inputs['Roughness'])
    if relief:
        im = bpy.data.images.load(relief, check_existing=True); im.colorspace_settings.name = 'Non-Color'
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; t.interpolation = 'Cubic'
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = strength; bp.inputs['Distance'].default_value = dist
        nt.links.new(t.outputs['Color'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
        # fundo do relevo um pouco mais escuro e fosco (pátina nos cantos)
        rp = nt.nodes.new('ShaderNodeMapRange'); rp.inputs['From Min'].default_value = .3; rp.inputs['From Max'].default_value = .8; rp.inputs['To Min'].default_value = .55; rp.inputs['To Max'].default_value = 1.08
        nt.links.new(t.outputs['Color'], rp.inputs['Value'])
        mx = nt.nodes.new('ShaderNodeVectorMath'); mx.operation = 'SCALE'; mx.inputs[0].default_value = srgb(col)[:3]
        nt.links.new(rp.outputs[0], mx.inputs['Scale']); nt.links.new(mx.outputs[0], b.inputs['Base Color'])
    return m

def lathe(name, ri, ro, t, bevel=.008, reeds=0, reed_depth=.008, a0=0, a1=2*math.pi, seg=512):
    """Anel (ou disco, ri=0) com faces de UV própria: faixa (anel) ou plana (disco)."""
    full = abs(a1-a0-2*math.pi) < 1e-6
    if reeds: seg = max(seg, reeds*6)
    th = np.linspace(a0, a1, seg+1)
    b = min(bevel, (ro-ri)*.2, t*.3); h = t/2
    prof = [(ri+b if ri else 0, h, 0), (ro-b, h, 0), (ro-b*.3, h-b*.3, 0), (ro, h-b, 1), (ro, -h+b, 1), (ro-b*.3, -h+b*.3, 0), (ro-b, -h, 0), (ri+b if ri else 0, -h, 0)]
    if ri: prof += [(ri+b*.3, -h+b*.3, 0), (ri, -h+b, 0), (ri, h-b, 0), (ri+b*.3, h-b*.3, 0)]
    verts = []; n = len(prof)
    for a in th:
        k = 0 if not reeds else reed_depth*(.5-.5*math.cos(a*reeds))**1.0
        for r, z, isr in prof:
            rr = r - (k if isr else 0); verts.append((rr*math.cos(a), rr*math.sin(a), z))
    faces, mats, uvs = [], [], []
    rng = range(n) if ri else range(n-1)
    for i in range(seg):
        for j in rng:
            j2 = (j+1) % n
            f = (i*n+j, (i+1)*n+j, (i+1)*n+j2, i*n+j2)
            faces.append(f[::-1]); front = j == 0; back = j == 6
            mats.append(0 if (front or back) else 1)
            q = []
            for idx in f[::-1]:
                ii, jj = divmod(idx, n); r = prof[jj][0]
                if ri: q.append((1-(ii/seg) if front else ii/seg, (r-ri)/(ro-ri)))
                else:
                    x, y, _ = verts[idx]; q.append(((x if front else -x)/ro*.5+.5, y/ro*.5+.5))
            uvs.append(q)
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); 
    uvl = me.uv_layers.new(name='uv'); k = 0
    for q in uvs:
        for u in q: uvl.data[k].uv = u; k += 1
    me.polygons.foreach_set('material_index', mats); 
    me.polygons.foreach_set('use_smooth', [True]*len(faces)); me.update()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    mod = ob.modifiers.new('n', 'EDGE_SPLIT'); mod.split_angle = math.radians(28)
    return ob

def aim(ob, target):
    ob.rotation_euler = (Vector(target)-ob.location).to_track_quat('-Z', 'Y').to_euler()

def area(loc, target, size, power, color='#ffffff', size_y=None, vis=True):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = power; l.color = srgb(color)[:3]; l.shape = 'RECTANGLE'; l.size = size; l.size_y = size_y or size
    o = bpy.data.objects.new('a', l); o.location = loc; bpy.context.collection.objects.link(o); aim(o, target); o.visible_camera = False
    return o

def world(floor='#86BCA9', strength=1.0):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True
    nt = w.node_tree; bg = nt.nodes['Background']; bg.inputs['Strength'].default_value = strength
    tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); cr = nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tc.outputs['Generated'], sx.inputs[0])
    mp = nt.nodes.new('ShaderNodeMapRange'); mp.inputs['From Min'].default_value = -1; mp.inputs['From Max'].default_value = 1
    nt.links.new(sx.outputs['Z'], mp.inputs['Value']); nt.links.new(mp.outputs[0], cr.inputs[0])
    c = srgb(floor)[:3]; e = cr.color_ramp.elements
    e[0].position = 0; e[0].color = tuple(x*.22 for x in c)+(1,)
    e[1].position = 1; e[1].color = (.95, .93, .9, 1)
    for pos, col in ((.40, tuple(x*.30 for x in c)), (.49, (.06, .06, .06)), (.56, (.10, .10, .10)), (.72, (.42, .41, .40))):
        m = e.new(pos); m.color = tuple(col)+(1,)
    nt.links.new(cr.outputs[0], bg.inputs['Color'])

def camera(loc, target, lens=85, ortho=None):
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); o.location = loc; bpy.context.collection.objects.link(o); aim(o, target)
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    else: c.lens = lens
    bpy.context.scene.camera = o; return o

def coin(r1, r2, gap=0, t=.15, T3=None):
    """Imposto (cobre, anel de fora), inflação (níquel, anel do meio), real (latão, miolo)."""
    T3 = T3 or t
    out = lathe('imposto', r2+.002, 1, t, reeds=150)
    mid = lathe('inflacao', r1+.002, r2-.002, t)
    core = lathe('real', 0, r1-.002, T3)
    for o, m, f in ((out, 'cobre', 'imposto'), (mid, 'niquel', 'inflacao'), (core, 'latao', 'miolo')):
        o.data.materials.append(metal(m, R+f+'.png')); o.data.materials.append(metal(m))
    out.location.z = -gap; core.location.z = gap
    root = bpy.data.objects.new('moeda', None); bpy.context.collection.objects.link(root)
    for o in (out, mid, core): o.parent = root
    return root, out, mid, core

def studio(k=1):
    area((-3.4, -3.2, 3.6), (0, 0, 0), 3.4, 420*k, '#FFF8EE', 2.2)   # principal, de cima e da esquerda
    area((4.2, -1.4, 1.6), (0, 0, 0), .55, 170*k, '#FFFFFF', 4.6)     # filete vertical à direita
    area((-.4, 3.6, 2.8), (0, 0, 0), 5.0, 160*k, '#FFFFFF', .9)       # contraluz
    area((-4.4, -1.0, -.9), (0, 0, 0), .5, 70*k, '#FFE9D2', 3.4)      # filete baixo à esquerda

def render(path):
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True); print('OK', path)
