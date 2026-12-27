"""Racimo de malbec para la pantalla de victoria (render con Cycles, fondo transparente).
Uso: python3 tools/racimo.py salida.png [muestras] [ancho]     (necesita `pip install bpy`)
o dentro de Blender: exec(open(ruta).read())"""
import bpy, math, random, sys
from mathutils import Vector, noise
args = [a for a in sys.argv[1:] if not a.startswith('-')]
OUT = args[0] if args else '/tmp/racimo.png'
SAMPLES = int(args[1]) if len(args) > 1 else 128
WIDTH = int(args[2]) if len(args) > 2 else 480
random.seed(11)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def nodo(nt, tipo, **v):
    n = nt.nodes.new(tipo)
    for k, x in v.items():
        n.inputs[k.replace('_', ' ')].default_value = x
    return n

def principled(name, **v):
    m = bpy.data.materials.new(name)
    try: m.use_nodes = True
    except Exception: pass
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    for k, x in v.items(): b.inputs[k].default_value = x
    return m, nt, b

# --- uva: piel oscura con brillo, y la "pruina" (el polvillo claro) en manchas
def mat_uva(i, base, tinte):
    m, nt, b = principled(f'uva{i}', **{'Roughness': 0.3, 'Subsurface Weight': 0.25, 'Subsurface Radius': (0.09, 0.02, 0.04), 'Subsurface Scale': 0.5, 'Coat Weight': 0.35, 'Coat Roughness': 0.12, 'Specular IOR Level': 0.5})
    tc = nt.nodes.new('ShaderNodeTexCoord'); oi = nt.nodes.new('ShaderNodeObjectInfo')
    add = nt.nodes.new('ShaderNodeVectorMath'); add.operation = 'ADD'
    nt.links.new(tc.outputs['Object'], add.inputs[0]); nt.links.new(oi.outputs['Location'], add.inputs[1])
    n1 = nodo(nt, 'ShaderNodeTexNoise', Scale=1.7, Detail=4.0, Roughness=0.5); nt.links.new(add.outputs[0], n1.inputs['Vector'])
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = 0.36; r.color_ramp.elements[1].position = 0.86
    nt.links.new(n1.outputs[0], r.inputs[0])
    esc = nt.nodes.new('ShaderNodeMath'); esc.operation = 'MULTIPLY'; esc.inputs[1].default_value = 0.42; nt.links.new(r.outputs[0], esc.inputs[0])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    A = [s for s in mix.inputs if s.type == 'RGBA']; A[0].default_value = base; A[1].default_value = tinte
    nt.links.new(esc.outputs[0], mix.inputs[0])
    nt.links.new([s for s in mix.outputs if s.type == 'RGBA'][0], b.inputs['Base Color'])
    ro = nt.nodes.new('ShaderNodeMapRange'); ro.inputs[3].default_value = 0.2; ro.inputs[4].default_value = 0.62
    nt.links.new(r.outputs[0], ro.inputs[0]); nt.links.new(ro.outputs[0], b.inputs['Roughness'])
    return m
UVAS = [mat_uva(0, (0.062, 0.005, 0.034, 1), (0.40, 0.30, 0.52, 1)), mat_uva(1, (0.100, 0.006, 0.036, 1), (0.48, 0.32, 0.50, 1)),
        mat_uva(2, (0.045, 0.006, 0.050, 1), (0.34, 0.30, 0.55, 1)), mat_uva(3, (0.150, 0.008, 0.034, 1), (0.52, 0.34, 0.48, 1))]
tallo, _, _ = principled('tallo', **{'Base Color': (0.20, 0.17, 0.045, 1), 'Roughness': 0.6})
sarm, nts, bs = principled('sarmiento', **{'Base Color': (0.16, 0.075, 0.032, 1), 'Roughness': 0.75})

# --- ubicación: se tiran bolitas en un cono y se empujan hasta que apenas se tocan
pts = []
for _ in range(74):
    t = random.random() ** 0.8
    rmax = 0.98 * (1 - t) ** 0.62 + 0.10
    a = random.random() * 6.283; r = rmax * math.sqrt(random.random())
    pts.append([Vector((r * math.cos(a), r * math.sin(a) * 0.85, 1.05 - 2.5 * t)), random.uniform(0.205, 0.25)])
for it in range(260):
    for i in range(len(pts)):
        for j in range(i):
            d = pts[i][0] - pts[j][0]; L = d.length or 1e-3; m = (pts[i][1] + pts[j][1]) * 0.96
            if L < m:
                k = d * ((m - L) / L * 0.5); pts[i][0] += k; pts[j][0] -= k
    for p in pts:      # la gravedad y el eje las mantienen juntas
        p[0].x *= 0.997; p[0].y *= 0.996; p[0].z = p[0].z * 0.9985
bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=1); base = bpy.context.object
for q in base.data.polygons: q.use_smooth = True
top = max(p[0].z for p in pts)
def tubo(name, P, r, mat, r1=None):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1; c.bevel_resolution = 5; c.use_fill_caps = True
    s = c.splines.new('BEZIER'); s.bezier_points.add(len(P) - 1)
    for i, (bp, p) in enumerate(zip(s.bezier_points, P)):
        bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'; bp.radius = r + ((r1 if r1 is not None else r) - r) * i / (len(P) - 1)
    o = bpy.data.objects.new(name, c); o.data.materials.append(mat); sc.collection.objects.link(o); return o
for i, (p, r) in enumerate(pts):
    o = base if i == 0 else bpy.data.objects.new(f'uva{i}', base.data)
    if i: sc.collection.objects.link(o)
    o.location = p; o.scale = (r, r, r * random.uniform(1.02, 1.12)); eje = Vector((p.x, p.y, 0)); o.rotation_euler = (random.uniform(-.4, .4), random.uniform(-.4, .4), random.random() * 6)
    if not o.material_slots: o.data.materials.append(UVAS[0])
    o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = random.choices(UVAS, [5, 4, 4, 1])[0]
    tubo('p', [Vector((p.x * .25, p.y * .25, p.z + .34)), p + Vector((0, 0, r * .9))], 0.018, tallo)
tubo('eje', [Vector((0, 0, -1.2)), Vector((0.02, 0, 0.4)), Vector((-0.02, 0.02, top)), Vector((0.05, 0.03, top + .34)), Vector((0.02, .05, top + .62))], 0.035, tallo, 0.05)
tubo('sarmiento', [Vector((-.62, .16, top + .52)), Vector((-.15, .08, top + .60)), Vector((.25, .06, top + .66)), Vector((.66, .1, top + .60))], 0.075, sarm, 0.06)
# zarcillo
Z = [Vector((.45 + .06 * i * .5 + .085 * math.cos(i * .95), -.05 + .085 * math.sin(i * .95), top + .60 - .035 * i)) for i in range(15)]
tubo('zarcillo', Z, 0.016, tallo, 0.008)

# --- hoja de parra: cinco lóbulos con borde dentado y nervaduras en relieve
def hoja(loc, rot, s, verde):
    LOB = [(90, 1.0, 34), (30, .93, 31), (150, .93, 31), (-28, .74, 32), (208, .74, 32)]
    def R(a):
        v = 0.60
        for c, h, w in LOB:
            d = (a - c + 180) % 360 - 180; v = max(v, h * math.exp(-(d / w) ** 2 * 0.8))
        d = (a + 90 + 180) % 360 - 180; v *= 1 - 0.86 * math.exp(-(d / 13) ** 2)      # la entrada del cabo
        return v * (1 + 0.10 * (2 * abs((a / 12.0) % 1 - .5)))
    N, M = 240, 26; V = []; F = []
    for i in range(M + 1):
        for j in range(N):
            a = 360 * j / N; r = R(a) * i / M; x, y = r * math.cos(math.radians(a)), r * math.sin(math.radians(a))
            ner = 0
            for c, h, w in LOB:
                ang = math.radians(c); u = x * math.cos(ang) + y * math.sin(ang); d = abs(-x * math.sin(ang) + y * math.cos(ang))
                if u > 0: ner = max(ner, math.exp(-(d / .022) ** 2) * (1 - .5 * u))
                if u > 0.1:                                                         # nervaduras chicas
                    q = abs(((u - d * .9) / .17) % 1 - .5) * .17; 
                    if d < .34: ner = max(ner, .45 * math.exp(-((.085 - q) / .013) ** 2) * (1 - d / .34))
            z = -.16 * r * r + .05 * math.sin(3 * math.radians(a) + 1) * r - .030 * ner + .035 * noise.noise(Vector((x * 3, y * 3, loc[0])))
            V.append((x, y, z, ner))
    for i in range(M):
        for j in range(N):
            k = (j + 1) % N; F.append((i * N + j, i * N + k, (i + 1) * N + k, (i + 1) * N + j))
    me = bpy.data.meshes.new('hoja'); me.from_pydata([v[:3] for v in V], [], F); me.update()
    ca = me.color_attributes.new('ner', 'FLOAT_COLOR', 'POINT')
    for i, v in enumerate(V): ca.data[i].color = (v[3],) * 3 + (1,)
    for p in me.polygons: p.use_smooth = True
    m, nt, b = principled('hoja', **{'Roughness': .48, 'Subsurface Weight': .12, 'Subsurface Radius': (.03, .06, .01), 'Specular IOR Level': .4})
    at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'ner'
    n = nodo(nt, 'ShaderNodeTexNoise', Scale=5.0, Detail=5.0); ra = nt.nodes.new('ShaderNodeValToRGB')
    ra.color_ramp.elements[0].color = tuple(c * .55 for c in verde) + (1,); ra.color_ramp.elements[1].color = tuple(min(1, c * 1.5) for c in verde) + (1,)
    ra.color_ramp.elements[0].position = .3; ra.color_ramp.elements[1].position = .72
    tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'], n.inputs['Vector']); nt.links.new(n.outputs[0], ra.inputs[0])
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; C = [q for q in mx.inputs if q.type == 'RGBA']; nt.links.new(ra.outputs[0], C[0]); C[1].default_value = (.42, .52, .16, 1)
    mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = .75; nt.links.new(at.outputs[0], mu.inputs[0]); nt.links.new(mu.outputs[0], mx.inputs[0])
    nt.links.new([q for q in mx.outputs if q.type == 'RGBA'][0], b.inputs['Base Color'])
    o = bpy.data.objects.new('hoja', me); o.data.materials.append(m); o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]; o.scale = (s,) * 3; sc.collection.objects.link(o)
hoja((-.40, -.50, top + .36), (64, 10, 150), 0.86, (.085, .20, .026))
hoja((.46, -.12, top + .50), (58, -22, -118), 0.66, (.13, .24, .03))

# --- luces, cámara y render
w = bpy.data.worlds.new('w'); sc.world = w
try: w.use_nodes = True
except Exception: pass
bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.55, .48, .52, 1); bg.inputs[1].default_value = .42
def area(loc, e, size, col):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('a', l); o.location = loc
    o.rotation_euler = (Vector((0, 0, -.1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
area((-3.2, -4.2, 4.2), 520, 1.5, (1, .93, .82)); area((4, -1.5, 1.5), 240, 1.4, (1, .62, .42)); area((1.5, 3.8, 2.8), 520, 2, (.80, .74, 1)); area((-2.5, -4, -2.5), 60, 3, (1, .6, .75))
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; cam = bpy.data.objects.new('c', c); sc.collection.objects.link(cam); sc.camera = cam
bot = min(p[0].z - p[1] for p in pts); H = top + 1.12 - bot + .1; cam.location = (0, -9, (top + 1.12 + bot) / 2 + 1.1); cam.rotation_euler = (Vector((0, 0, (top + 1.12 + bot) / 2)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
sc.render.resolution_x = WIDTH; sc.render.resolution_y = int(WIDTH * 1.28); c.ortho_scale = H * 1.02
sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.cycles.device = 'CPU'
sc.render.film_transparent = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .35
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
