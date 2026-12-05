import bpy
SRC = '# Kit del Trasandino para "Sigilo en la bodega": utilidades comunes (se corre dentro de Blender)\nimport bpy, bmesh, math, random\nfrom mathutils import Vector, Matrix\n\nSC = bpy.data.scenes.get(\'SigiloKit\') or bpy.data.scenes.new(\'SigiloKit\')\nwin = bpy.context.window or bpy.context.window_manager.windows[0]\nwin.scene = SC\nCOL = SC.collection\n\ndef lin(c):  # sRGB 0..1 -> lineal\n    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4\ndef hexc(h):\n    return [lin(((h >> 16) & 255) / 255), lin(((h >> 8) & 255) / 255), lin((h & 255) / 255), 1.0]\n\nMATS = {}\ndef mat(name, color, rough=0.75, metal=0.0, emit=None, es=1.0):\n    key = \'sk_\' + name\n    if key in MATS: return MATS[key]\n    m = bpy.data.materials.get(key) or bpy.data.materials.new(key)\n    m.use_nodes = True\n    b = m.node_tree.nodes.get(\'Principled BSDF\')\n    b.inputs[\'Base Color\'].default_value = hexc(color)\n    b.inputs[\'Roughness\'].default_value = rough\n    b.inputs[\'Metallic\'].default_value = metal\n    if emit is not None:\n        b.inputs[\'Emission Color\'].default_value = hexc(emit)\n        b.inputs[\'Emission Strength\'].default_value = es\n    MATS[key] = m\n    return m\n\nclass Asset:\n    def __init__(self, name):\n        self.name = name; self.parts = []\n    def add(self, bm, material, smooth=False):\n        me = bpy.data.meshes.new(self.name + \'_p\')\n        bm.to_mesh(me); bm.free()\n        for p in me.polygons: p.use_smooth = smooth\n        o = bpy.data.objects.new(self.name + \'_p\', me)\n        o.data.materials.append(material)\n        COL.objects.link(o); self.parts.append(o)\n        return o\n    def finish(self, sharp_angle=40):\n        old = bpy.data.objects.get(self.name)\n        if old: bpy.data.objects.remove(old, do_unlink=True)\n        main = self.parts[0]\n        with bpy.context.temp_override(active_object=main, selected_editable_objects=self.parts, object=main):\n            bpy.ops.object.join()\n        main.name = self.name; main.data.name = self.name\n        # bordes duros por ángulo, el resto suave\n        bm = bmesh.new(); bm.from_mesh(main.data)\n        for e in bm.edges:\n            if len(e.link_faces) == 2:\n                a = e.link_faces[0].normal.angle(e.link_faces[1].normal)\n                e.smooth = a < math.radians(sharp_angle)\n        bm.to_mesh(main.data); bm.free()\n        for p in main.data.polygons: p.use_smooth = True\n        return main\n\ndef tr(bm, loc=(0, 0, 0), rot=None, scale=None):\n    M = Matrix.Identity(4)\n    if scale: M = Matrix.Diagonal((*scale, 1)) @ M\n    if rot:\n        for ax, ang in rot:\n            M = Matrix.Rotation(math.radians(ang), 4, ax) @ M\n    M = Matrix.Translation(Vector(loc)) @ M\n    bmesh.ops.transform(bm, matrix=M, verts=bm.verts)\n    return bm\n\ndef bevel(bm, w=0.02, seg=1):\n    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=w, segments=seg, affect=\'EDGES\', profile=0.5, clamp_overlap=True)\n    return bm\n\ndef cube(size, loc=(0, 0, 0), bev=0.015, rot=None):\n    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)\n    tr(bm, scale=size)\n    if bev: bevel(bm, min(bev, min(size) * 0.3))\n    return tr(bm, loc, rot)\n\ndef cyl(r, h, loc=(0, 0, 0), axis=\'Z\', seg=20, r2=None, bev=0.0):\n    bm = bmesh.new()\n    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)\n    if bev: bevel(bm, bev)\n    rot = {\'Z\': None, \'X\': [(\'Y\', 90)], \'Y\': [(\'X\', 90)]}[axis]\n    return tr(bm, loc, rot)\n\ndef sphere(r, loc=(0, 0, 0), sub=2, scale=(1, 1, 1)):\n    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)\n    tr(bm, scale=scale)\n    return tr(bm, loc)\n\ndef prism(points2d, depth, axis=\'Y\', loc=(0, 0, 0)):\n    """Polígono en el plano XZ extruido a lo largo de Y (centrado)."""\n    bm = bmesh.new()\n    vs = [bm.verts.new((x, -depth / 2, z)) for x, z in points2d]\n    f = bm.faces.new(vs)\n    r = bmesh.ops.extrude_face_region(bm, geom=[f])\n    nv = [g for g in r[\'geom\'] if isinstance(g, bmesh.types.BMVert)]\n    bmesh.ops.translate(bm, vec=(0, depth, 0), verts=nv)\n    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)\n    return tr(bm, loc)\n\ndef export(obj, path):\n    for o in SC.objects: o.select_set(False)\n    obj.select_set(True)\n    bpy.context.view_layer.objects.active = obj\n    bpy.ops.export_scene.gltf(filepath=path, export_format=\'GLB\', use_selection=True,\n                              export_apply=True, export_yup=True, export_materials=\'EXPORT\')\n'
ns = {}
exec(SRC, ns)
bpy.app.driver_namespace['sk'] = ns

FIX = """
def mat(name, color, rough=0.75, metal=0.0, emit=None, es=1.0):
    key = 'sk_' + name
    if key in MATS and MATS[key].name in bpy.data.materials: return MATS[key]
    m = bpy.data.materials.get(key) or bpy.data.materials.new(key)
    try: m.use_nodes = True
    except Exception: pass
    nt = m.node_tree
    b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if b is None:
        b = nt.nodes.new('ShaderNodeBsdfPrincipled')
        out = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'), None) or nt.nodes.new('ShaderNodeOutputMaterial')
        nt.links.new(b.outputs[0], out.inputs[0])
    b.inputs['Base Color'].default_value = hexc(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit is not None:
        b.inputs['Emission Color'].default_value = hexc(emit)
        b.inputs['Emission Strength'].default_value = es
    m.diffuse_color = hexc(color)
    MATS[key] = m
    return m

def blob(r, loc, scale, amp, freq, seed, sub=2, flat=True):
    from mathutils import noise
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r); bm.normal_update()
    o = Vector((seed * 7.1, seed * 3.3, seed * 1.9))
    for v in bm.verts: v.co += v.normal * noise.noise(v.co * freq + o) * amp
    tr(bm, scale=scale)
    if flat:
        for v in bm.verts:
            if v.co.z < 0: v.co.z = 0
    return tr(bm, loc)
"""
exec(FIX, ns)

print('kit listo', ns['SC'].name, len(ns['SC'].objects))
