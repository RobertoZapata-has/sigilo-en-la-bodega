# Perro nuevo de "Sigilo en la bodega" (kit de la playa), hecho con código en Blender.
# Mismas piezas que el anterior: perro (vacío) con perro_cuerpo, perro_collar, perro_cabeza, perro_cola y perro_pata_dd/di/td/ti.
# Trompa hacia +X, arriba +Z. El juego mueve las patas (giro en su eje de costado), la cabeza (cabeceo) y la cola (meneo).
import bpy, bmesh, math
import numpy as np
from mathutils import Vector, Matrix

COL = {
    'sk_pelaje': (0.40, 0.19, 0.055), 'sk_pelaje_claro': (0.78, 0.60, 0.36), 'sk_pelaje_osc': (0.10, 0.042, 0.015),
    'sk_nariz': (0.01, 0.008, 0.008), 'sk_ojo': (0.006, 0.004, 0.003), 'sk_brillo_ojo': (1, 1, 1),
    'sk_collar': (0.30, 0.02, 0.03), 'sk_chapita': (0.75, 0.50, 0.12), 'sk_lengua': (0.75, 0.18, 0.20),
}


def mat(n):
    m = bpy.data.materials.get(n) or bpy.data.materials.new(n)
    m.use_nodes = True
    bs = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    bs.inputs['Base Color'].default_value = (*COL[n], 1)
    bs.inputs['Roughness'].default_value = 0.35 if n in ('sk_nariz', 'sk_ojo', 'sk_brillo_ojo') else 0.85
    if n == 'sk_brillo_ojo':
        bs.inputs['Emission Color'].default_value = (1, 1, 1, 1); bs.inputs['Emission Strength'].default_value = 1.0
    return m


def tubo(bm, pts, rys, rzs, seg=16, tapas=(True, True), lado=Vector((0, 1, 0)), mi=0):
    """Tubo por una lista de centros con radios por punto (elipse ry de costado, rz en la otra dirección)."""
    pts = [Vector(p) for p in pts]; n = len(pts); rings = []
    for i, c in enumerate(pts):
        t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        s = (lado - t * lado.dot(t)).normalized(); u = t.cross(s)
        ring = []
        for k in range(seg):
            a = 2 * math.pi * k / seg
            ring.append(bm.verts.new(c + s * rys[i] * math.cos(a) + u * rzs[i] * math.sin(a)))
        rings.append(ring)
    fs = []
    for i in range(n - 1):
        for k in range(seg):
            k2 = (k + 1) % seg
            fs.append(bm.faces.new((rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k])))
    for end, (ring, c, sgn) in enumerate(((rings[0], pts[0], -1), (rings[-1], pts[-1], 1))):
        if not tapas[end]: continue
        t = (pts[1] - pts[0]).normalized() if end == 0 else (pts[-1] - pts[-2]).normalized()
        r = (rys[0] + rzs[0]) / 2 if end == 0 else (rys[-1] + rzs[-1]) / 2
        pole = bm.verts.new(c + t * sgn * r * 0.55)
        for k in range(seg):
            k2 = (k + 1) % seg
            f = bm.faces.new((ring[k2], ring[k], pole) if end == 0 else (ring[k], ring[k2], pole)); fs.append(f)
    for f in fs: f.material_index = mi
    return fs


def esfera(bm, c, r, mi=0, seg=12, anillos=8):
    c = Vector(c); r = Vector(r) if hasattr(r, '__len__') else Vector((r, r, r))
    m = Matrix.Diagonal((r.x, r.y, r.z, 1)); m.translation = c
    res = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=anillos, radius=1.0, matrix=m)
    fs = {f for v in res['verts'] for f in v.link_faces}
    for f in fs: f.material_index = mi
    return fs


def objeto(nombre, constructor, mats, pivote, sub=1, padre=None):
    me = bpy.data.meshes.new(nombre); bm = bmesh.new()
    constructor(bm)
    bm.normal_update(); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(mat(m))
    ob = bpy.data.objects.new(nombre, me); bpy.context.scene.collection.objects.link(ob)
    if sub:
        md = ob.modifiers.new('S', 'SUBSURF'); md.levels = sub; md.render_levels = sub
        bpy.context.view_layer.objects.active = ob
        for o in bpy.context.selected_objects: o.select_set(False)
        ob.select_set(True); bpy.ops.object.modifier_apply(modifier='S')
    for p in ob.data.polygons: p.use_smooth = True
    # mover el origen al pivote
    ob.data.transform(Matrix.Translation(-Vector(pivote))); ob.location = pivote
    if padre: ob.parent = padre; ob.location = Vector(pivote) - padre.location
    return ob


def pintar(ob, cond, mi):
    """Asigna el material mi a las caras cuyo centro (en coordenadas del perro) cumple cond(x, y, z, normal)."""
    off = ob.location if not ob.parent else ob.location + ob.parent.location
    for p in ob.data.polygons:
        c = p.center + off
        if p.material_index == 0 and cond(c.x, c.y, c.z, p.normal): p.material_index = mi


def armar_perro():
    for o in [o for o in bpy.data.objects if o.name.startswith('perro')]: bpy.data.objects.remove(o, do_unlink=True)
    root = bpy.data.objects.new('perro', None); bpy.context.scene.collection.objects.link(root)

    # cuerpo: perfil de costado (x, centro z, alto, ancho)
    perfil = [(-0.315, 0.535, 0.055, 0.050), (-0.29, 0.535, 0.095, 0.085), (-0.24, 0.53, 0.118, 0.105), (-0.17, 0.535, 0.108, 0.098),
              (-0.10, 0.545, 0.095, 0.090), (-0.02, 0.535, 0.112, 0.100), (0.06, 0.53, 0.130, 0.108), (0.14, 0.53, 0.140, 0.110),
              (0.21, 0.545, 0.128, 0.100), (0.265, 0.575, 0.098, 0.085), (0.295, 0.61, 0.07, 0.065)]
    def cuerpo(bm):
        tubo(bm, [(x, 0, z) for x, z, h, w in perfil], [w for x, z, h, w in perfil], [h for x, z, h, w in perfil], seg=18, mi=0)
    c = objeto('perro_cuerpo', cuerpo, ['sk_pelaje', 'sk_pelaje_claro', 'sk_pelaje_osc'], (0, 0, 0.47), padre=root)
    # panza y pecho claros
    pintar(c, lambda x, y, z, n: (n.z < -0.35 and x > -0.2) or (x > 0.17 and z < 0.56 and n.x > 0.1 and abs(y) < 0.07), 1)
    pintar(c, lambda x, y, z, n: n.z > 0.55 and -0.22 < x < 0.12, 2)

    # collar
    def collar(bm):
        m = Matrix.Translation((0.292, 0, 0.598)) @ Matrix.Rotation(math.radians(40), 4, 'Y')
        r = bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=0.079, radius2=0.079, depth=0.028, matrix=m)
        for f in {f for v in r['verts'] for f in v.link_faces}: f.material_index = 0
        esfera(bm, (0.352, 0, 0.535), (0.007, 0.022, 0.024), mi=1, seg=10, anillos=6)
    objeto('perro_collar', collar, ['sk_collar', 'sk_chapita'], (0, 0, 0.47), sub=0, padre=root)

    # cabeza (con el cuello), gira en la base del cuello
    piv_cab = (0.27, 0, 0.568)
    def cabeza(bm):
        tubo(bm, [(0.25, 0, 0.56), (0.30, 0, 0.62), (0.345, 0, 0.68), (0.37, 0, 0.71)], [0.068, 0.066, 0.062, 0.06], [0.072, 0.07, 0.065, 0.06], tapas=(False, False), mi=0)
        esfera(bm, (0.385, 0, 0.75), (0.112, 0.097, 0.102), mi=0, seg=16, anillos=12)
        # hocico
        tubo(bm, [(0.43, 0, 0.73), (0.47, 0, 0.72), (0.505, 0, 0.712), (0.535, 0, 0.707)], [0.064, 0.056, 0.048, 0.04], [0.056, 0.049, 0.042, 0.035], seg=14, tapas=(False, True), mi=1)
        esfera(bm, (0.545, 0, 0.724), (0.02, 0.03, 0.022), mi=2, seg=12, anillos=8)   # nariz
        for s in (1, -1):
            esfera(bm, (0.462, s * 0.05, 0.778), 0.019, mi=3, seg=10, anillos=8)       # ojo
            esfera(bm, (0.476, s * 0.057, 0.786), 0.0055, mi=4, seg=6, anillos=4)      # brillo
            # ceja clara
            esfera(bm, (0.452, s * 0.054, 0.806), (0.013, 0.017, 0.007), mi=1, seg=8, anillos=5)
            # oreja caída
            tubo(bm, [(0.35, s * 0.07, 0.83), (0.365, s * 0.105, 0.80), (0.375, s * 0.12, 0.745), (0.38, s * 0.118, 0.69)],
                 [0.012, 0.012, 0.011, 0.007], [0.036, 0.042, 0.038, 0.02], seg=10, lado=Vector((0, 0, 1)), mi=5)
        # lengüita
        esfera(bm, (0.525, 0, 0.678), (0.02, 0.017, 0.006), mi=6, seg=8, anillos=5)
    h = objeto('perro_cabeza', cabeza, ['sk_pelaje', 'sk_pelaje_claro', 'sk_nariz', 'sk_ojo', 'sk_brillo_ojo', 'sk_pelaje_osc', 'sk_lengua'], piv_cab, sub=1, padre=root)
    pintar(h, lambda x, y, z, n: x > 0.40 and z < 0.73 and n.z < 0.2, 1)   # mandíbula clara

    # patas: (nombre, pivote, puntos, radios)
    for nm, sx, sy in (('dd', 0.2, -0.07), ('di', 0.2, 0.07)):
        pts = [(sx, sy, 0.50), (sx + 0.005, sy, 0.40), (sx, sy, 0.30), (sx - 0.005, sy, 0.19), (sx, sy, 0.09), (sx + 0.01, sy, 0.04)]
        rr = [0.062, 0.054, 0.042, 0.035, 0.033, 0.036]
        def pata(bm, pts=pts, rr=rr, sx=sx, sy=sy):
            tubo(bm, pts, rr, rr, seg=12, tapas=(True, False), lado=Vector((1, 0, 0)), mi=0)
            esfera(bm, (sx + 0.022, sy, 0.026), (0.05, 0.04, 0.028), mi=1, seg=12, anillos=8)
        p = objeto('perro_pata_' + nm, pata, ['sk_pelaje', 'sk_pelaje_claro'], (sx, sy, 0.46), padre=root)
        pintar(p, lambda x, y, z, n: z < 0.11, 1)
    for nm, sx, sy in (('td', -0.25, -0.07), ('ti', -0.25, 0.07)):
        pts = [(sx + 0.01, sy, 0.52), (sx + 0.03, sy, 0.42), (sx + 0.03, sy, 0.33), (sx - 0.01, sy, 0.24), (sx - 0.035, sy, 0.16), (sx - 0.025, sy, 0.08), (sx - 0.02, sy, 0.04)]
        rr = [0.08, 0.076, 0.058, 0.043, 0.035, 0.033, 0.036]
        def pata(bm, pts=pts, rr=rr, sx=sx, sy=sy):
            tubo(bm, pts, rr, [r * 1.1 for r in rr], seg=12, tapas=(True, False), lado=Vector((1, 0, 0)), mi=0)
            esfera(bm, (sx, sy, 0.026), (0.05, 0.04, 0.028), mi=1, seg=12, anillos=8)
        p = objeto('perro_pata_' + nm, pata, ['sk_pelaje', 'sk_pelaje_claro'], (sx, sy, 0.46), padre=root)
        pintar(p, lambda x, y, z, n: z < 0.1, 1)

    # cola: sube en curva, punta clara
    def cola(bm):
        pts = [(-0.29, 0, 0.55), (-0.33, 0, 0.585), (-0.365, 0, 0.635), (-0.385, 0, 0.69), (-0.39, 0, 0.74), (-0.38, 0, 0.78)]
        rr = [0.034, 0.031, 0.027, 0.022, 0.017, 0.011]
        tubo(bm, pts, rr, rr, seg=10, mi=0)
    t = objeto('perro_cola', cola, ['sk_pelaje', 'sk_pelaje_claro'], (-0.265, 0, 0.51), padre=root)
    pintar(t, lambda x, y, z, n: z > 0.73, 1)
    return root


def exportar_perro(path):
    root = bpy.data.objects['perro']
    for o in bpy.context.selected_objects: o.select_set(False)
    root.select_set(True)
    for c in root.children: c.select_set(True)
    bpy.context.view_layer.objects.active = root
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True,
                              export_animations=False, export_yup=True)
    import os
    return os.path.getsize(path)
