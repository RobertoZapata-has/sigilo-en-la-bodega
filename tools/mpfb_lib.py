# Personajes de "Sigilo en la bodega" hechos con MPFB (MakeHuman para Blender).
# Uso dentro de Blender:  exec(open(r"C:\Users\User\3D Objects\banda\mpfb\mpfb_lib.py", encoding="utf-8").read())
import bpy, os, math
import numpy as np
from mathutils import Vector
exec(open(r"C:\Users\User\3D Objects\banda\pipe.py", encoding="utf-8").read())
from bl_ext.user_default.mpfb.services.humanservice import HumanService as HS
from bl_ext.user_default.mpfb.services.assetservice import AssetService as AS
from bl_ext.user_default.mpfb.services.targetservice import TargetService as TS
from bl_ext.user_default.mpfb.services.locationservice import LocationService as LS

MP = r"C:\Users\User\3D Objects\banda\mpfb"


def A(kind, name):
    L = AS.list_mhmat_assets(kind) if kind in ('skins',) else AS.list_mhclo_assets(kind)
    for p in L:
        if os.path.basename(str(p)).split('.')[0] == name: return str(p)
    raise Exception('no encuentro ' + kind + '/' + name)


def crear(nombre, macros, skin, pelo=None, ropa=(), cejas='eyebrow001', cabeza=(0.5, 0.45, 0.4), targets=None):
    """macros: gender, age, muscle, weight, height, proportions. ropa: nombres de mhclo (ropa, barba, gorro, zapatos)."""
    m = TS.get_default_macro_info_dict(); m.update(macros)
    m['race'] = {'caucasian': 0.9, 'african': 0.05, 'asian': 0.05}
    b = HS.create_human(macro_detail_dict=m); b.name = nombre
    td = os.path.join(LS.get_mpfb_data(), 'targets')
    tg = {'head/head-scale-vert-incr': cabeza[0], 'head/head-scale-horiz-incr': cabeza[1], 'head/head-scale-depth-incr': cabeza[2]}
    tg.update(targets or {})
    for t, w in tg.items():
        if w: TS.load_target(b, os.path.join(td, t + '.target.gz'), weight=w)
    rig = HS.add_builtin_rig(b, 'game_engine'); rig.name = nombre + '.rig'
    HS.set_character_skin(A('skins', skin), b, skin_type='MAKESKIN')
    HS.add_mhclo_asset(A('eyes', 'low-poly'), b, asset_type='Eyes', material_type='MAKESKIN')
    if cejas: HS.add_mhclo_asset(A('eyebrows', cejas), b, asset_type='Eyebrows', material_type='MAKESKIN')
    if pelo: HS.add_mhclo_asset(A('hair', pelo), b, asset_type='Hair', material_type='MAKESKIN')
    for r in ropa: HS.add_mhclo_asset(A('clothes', r), b, asset_type='Clothes', material_type='MAKESKIN')
    return b


def piezas(b):
    return [o for o in bpy.data.objects if o.type == 'MESH' and (o == b or o.name.startswith(b.name + '.')) and not o.hide_get()]


# ---------- color ----------
def _img(mat):
    for n in mat.node_tree.nodes:
        if n.type == 'TEX_IMAGE' and n.name == 'diffuseTexture': return n
    return None


def tenir(mat_name, reglas, nombre=None, detalle=0.65):
    """Recolorea la textura difusa de un material.
    reglas: lista de (origen, destino, tolerancia). origen=None -> todo lo que no esté transparente.
    origen/destino en RGB 0..1 (sRGB). Se conserva el detalle (luz y sombra) de la tela."""
    mat = bpy.data.materials[mat_name]; n = _img(mat); src = n.image
    w, h = src.size; px = np.empty(w * h * 4, np.float32); src.pixels.foreach_get(px); px = px.reshape(-1, 4)
    rgb = px[:, :3]; lum = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
    out = rgb.copy()
    for org, dst, tol in reglas:
        if org is None: m = px[:, 3] > 0.02
        elif callable(org):
            try: m = org(rgb) & (px[:, 3] > 0.02)
            except TypeError:
                ii = np.arange(len(rgb)); uv = np.stack([(ii % w) / w, (ii // w) / h], 1)
                m = org(rgb, uv) & (px[:, 3] > 0.02)
        else: m = np.linalg.norm(rgb - np.array(org, np.float32), axis=1) < tol
        if not m.any(): continue
        ml = max(float(np.median(lum[m])), 0.05)
        k = np.clip(lum[m] / ml, 0.25, 1.8)[:, None]
        out[m] = np.clip(np.array(dst, np.float32)[None, :] * ((1 - detalle) + detalle * k), 0, 1)
    px[:, :3] = out
    img = bpy.data.images.new(nombre or (src.name.split('.')[0] + '_t'), w, h, alpha=True)
    img.pixels.foreach_set(px.ravel()); img.pack()
    n.image = img
    mi = mat.node_tree.nodes.get('diffuseIntensity')
    return img


def color_medio(mat_name, region=None):
    n = _img(bpy.data.materials[mat_name]); im = n.image; w, h = im.size
    px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(-1, 4)
    m = px[:, 3] > 0.5
    rgb = px[m, :3]
    # los colores más comunes (cuantizado)
    q = (rgb * 7).round().astype(int); keys, cnt = np.unique(q[:, 0] * 64 + q[:, 1] * 8 + q[:, 2], return_counts=True)
    top = np.argsort(-cnt)[:6]
    return [((k // 64) / 7, ((k // 8) % 8) / 7, (k % 8) / 7, round(c / len(q), 3)) for k, c in zip(keys[top], cnt[top])]


# ---------- de MPFB al juego ----------
MAPA = {'pelvis': 'hips', 'spine_01': 'spine', 'spine_02': 'chest', 'spine_03': 'chest', 'neck_01': 'neck', 'head': 'head'}
for s, S in (('l', 'L'), ('r', 'R')):
    MAPA.update({f'clavicle_{s}': f'shoulder.{S}', f'upperarm_{s}': f'upper_arm.{S}', f'lowerarm_{s}': f'forearm.{S}',
                 f'hand_{s}': f'hand.{S}', f'thigh_{s}': f'thigh.{S}', f'calf_{s}': f'shin.{S}', f'foot_{s}': f'foot.{S}',
                 f'ball_{s}': f'toe.{S}'})
    for f in ('index', 'middle', 'pinky', 'ring', 'thumb'):
        for i in (1, 2, 3): MAPA[f'{f}_0{i}_{s}'] = f'hand.{S}'


def _copia(o, con_pose=False):
    dg = bpy.context.evaluated_depsgraph_get()
    arms = [] if con_pose else [m for m in o.modifiers if m.type == 'ARMATURE']
    for m in arms: m.show_viewport = False
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    for m in arms: m.show_viewport = True
    c = bpy.data.objects.new(o.name + '_g', me); bpy.context.scene.collection.objects.link(c)
    c.matrix_world = o.matrix_world.copy()
    for vg in o.vertex_groups: c.vertex_groups.new(name=vg.name)
    return c


def _decimar(o, t):
    if t and tris(o) > t:
        m = o.modifiers.new('Dec', 'DECIMATE'); m.ratio = t / tris(o); m.use_collapse_triangulate = True
        seleccionar([o]); bpy.ops.object.modifier_apply(modifier='Dec')


def enderezar_brazos(rig0):
    """MPFB trae los antebrazos doblados hacia adelante: los pongo en línea con el brazo (la pose queda como reposo)."""
    from mathutils import Matrix
    bpy.context.view_layer.update()
    for s in ('l', 'r'):
        for hueso, padre in ((f'lowerarm_{s}', f'upperarm_{s}'), (f'hand_{s}', f'lowerarm_{s}')):
            pb = rig0.pose.bones[hueso]; pp = rig0.pose.bones[padre]
            d0 = (pb.tail - pb.head).normalized(); d1 = (pp.tail - pp.head).normalized()
            q = d0.rotation_difference(d1)
            M = pb.matrix.copy(); loc = M.translation.copy()
            R3 = q.to_matrix().to_4x4()
            M2 = Matrix.Translation(loc) @ R3 @ Matrix.Translation(-loc) @ M
            pb.matrix = M2; bpy.context.view_layer.update()


def juntar(b, nombre, presup=None, alto=H, enderezar=True):
    """Copia todas las piezas visibles (máscaras aplicadas), las achica, las junta en un objeto y deja los pesos en los 21 huesos del juego."""
    presup = presup or {}
    rig0 = bpy.data.objects[b.name + '.rig']
    if enderezar: enderezar_brazos(rig0)
    cs = []
    for o in piezas(b):
        c = _copia(o, con_pose=enderezar); suf = o.name[len(b.name) + 1:] if o != b else 'body'
        t = presup.get(suf, 7000 if o == b else 3000)
        _decimar(c, t); cs.append(c)
    body = cs[0]
    seleccionar(cs, body); bpy.ops.object.join()
    body.name = nombre + '_juego'
    # pesos -> 21 huesos
    ob = body; nv = len(ob.data.vertices)
    acc = {}
    for vg in list(ob.vertex_groups):
        dst = MAPA.get(vg.name)
        if dst:
            w = np.zeros(nv, np.float32)
            for v in ob.data.vertices:
                for g in v.groups:
                    if g.group == vg.index: w[v.index] = g.weight
            acc[dst] = acc.get(dst, 0) + w
    for vg in list(ob.vertex_groups): ob.vertex_groups.remove(vg)
    tot = sum(acc.values()); tot[tot == 0] = 1
    for k, w in acc.items():
        g = ob.vertex_groups.new(name=k); w = w / tot
        idx = np.nonzero(w > 0.001)[0]
        for i in idx: g.add([int(i)], float(w[i]), 'REPLACE')
    # escala a 1,80 m con los pies en el piso
    P = coords(ob); hmax = P[:, 2].max(); hmin = P[:, 2].min(); f = alto / (hmax - hmin)
    ob.data.transform(ob.matrix_world); ob.matrix_world.identity()
    from mathutils import Matrix
    ob.data.transform(Matrix.Translation((0, 0, -hmin))); ob.data.transform(Matrix.Scale(f, 4))
    # medidas desde el rig de MPFB
    mw = rig0.matrix_world
    def J(n, end='head'):
        pb = rig0.pose.bones[n]; p = mw @ (pb.head if end == 'head' else pb.tail)
        return tuple(float(x) for x in ((p - Vector((0, 0, hmin))) * f))
    L = {}
    for s, S in (('l', 'L'), ('r', 'R')):
        sh, el, wr = J(f'upperarm_{s}'), J(f'lowerarm_{s}'), J(f'hand_{s}')
        L['arm' + S] = dict(sh=sh, el=el, wr=wr, tip=J(f'middle_03_{s}', 'tail'),
                            ang=math.degrees(math.atan2(abs(sh[2] - wr[2]), abs(sh[0] - wr[0]))))
        L['leg' + S] = dict(hip=J(f'thigh_{s}'), knee=J(f'calf_{s}'), ank=J(f'foot_{s}'), ball=J(f'ball_{s}'), toe=J(f'ball_{s}', 'tail'))
    top = J('head', 'tail')
    L['spine'] = dict(hips=J('pelvis'), sp1=J('spine_01'), sp2=J('spine_02'), nb=J('neck_01'), nt=J('head'), top=(0, top[1], alto))
    L['H'] = alto; L['crotch'] = 0
    return ob, L


def rig_juego(ob, L, nombre):
    """Como esqueleto() de pipe.py pero usando los pesos de MPFB (sin pesos automáticos)."""
    if nombre in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[nombre], do_unlink=True)
    arm = bpy.data.armatures.new(nombre); rig = bpy.data.objects.new(nombre, arm)
    bpy.context.scene.collection.objects.link(rig); rig.show_in_front = True
    seleccionar([rig]); bpy.ops.object.mode_set(mode='EDIT'); eb = arm.edit_bones
    def B(n, h, t, parent=None, conn=False):
        b = eb.new(n); b.head = Vector(h); b.tail = Vector(t)
        if (b.tail - b.head).length < 1e-4: b.tail = b.head + Vector((0, 0, 0.02))
        if parent: b.parent = eb[parent]; b.use_connect = conn
        d = (b.tail - b.head).normalized()
        b.align_roll(Vector((0, -1, 0)) if abs(d.y) < 0.9 else Vector((0, 0, 1)))
    S = L['spine']
    B('root', (0, 0, 0), (0, 0.25, 0))
    B('hips', S['hips'], S['sp1'], 'root'); B('spine', S['sp1'], S['sp2'], 'hips', True)
    B('chest', S['sp2'], S['nb'], 'spine', True)
    B('neck', S['nb'], S['nt'], 'chest'); B('head', S['nt'], S['top'], 'neck', True)
    for s in ('L', 'R'):
        Am = L['arm' + s]; G = L['leg' + s]; sg = 1 if s == 'L' else -1
        B(f'shoulder.{s}', (0.03 * sg, S['nb'][1], Am['sh'][2] + 0.01), Am['sh'], 'chest')
        B(f'upper_arm.{s}', Am['sh'], Am['el'], f'shoulder.{s}', True)
        B(f'forearm.{s}', Am['el'], Am['wr'], f'upper_arm.{s}', True)
        B(f'hand.{s}', Am['wr'], Am['tip'], f'forearm.{s}', True)
        B(f'thigh.{s}', G['hip'], G['knee'], 'hips')
        B(f'shin.{s}', G['knee'], G['ank'], f'thigh.{s}', True)
        B(f'foot.{s}', G['ank'], G['ball'], f'shin.{s}', True)
        B(f'toe.{s}', G['ball'], G['toe'], f'foot.{s}', True)
    eb['root'].use_deform = False
    bpy.ops.object.mode_set(mode='OBJECT')
    seleccionar([ob, rig], rig); bpy.ops.object.parent_set(type='ARMATURE_NAME')
    for vg in list(ob.vertex_groups):
        if vg.name not in arm.bones: ob.vertex_groups.remove(vg)
    rig['arm_ang'] = (L['armL']['ang'] + L['armR']['ang']) / 2
    return rig


def materiales_juego(ob, alfa=('eyebrow', 'hair', 'beard', 'moustache', 'short0', 'braid', 'ponytail', 'eyelash', 'bun')):
    """Deja materiales simples: color de la textura, sin brillo; pelo/cejas/barba con recorte por alfa."""
    for i, ms in enumerate(ob.material_slots):
        m = ms.material
        if not m or not m.use_nodes: continue
        nt = m.node_tree; img = _img(m)
        bs = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if not bs: continue
        for l in list(bs.inputs['Base Color'].links): nt.links.remove(l)
        for l in list(bs.inputs['Normal'].links): nt.links.remove(l)
        if img: nt.links.new(img.outputs['Color'], bs.inputs['Base Color'])
        bs.inputs['Roughness'].default_value = 0.85
        bs.inputs['Metallic'].default_value = 0.0
        if 'Specular IOR Level' in bs.inputs: bs.inputs['Specular IOR Level'].default_value = 0.2
        es_alfa = any(a in m.name.lower() for a in alfa)
        for l in list(bs.inputs['Alpha'].links): nt.links.remove(l)
        if es_alfa and img:
            nt.links.new(img.outputs['Alpha'], bs.inputs['Alpha'])
            try: m.surface_render_method = 'DITHERED'
            except Exception: pass
            m['gltf_alpha_mask'] = 1
        else:
            bs.inputs['Alpha'].default_value = 1.0


def unir_piel(ob):
    names = [ms.material.name for ms in ob.material_slots]
    bi = [i for i, n in enumerate(names) if n.endswith('.body')][0]
    otros = [i for i, n in enumerate(names) if n.split('.')[-1] in ('nipple', 'lips', 'fingernails', 'toenails', 'ears', 'genitals')]
    for p in ob.data.polygons:
        if p.material_index in otros: p.material_index = bi
    seleccionar([ob])
    for i in sorted(otros, reverse=True):
        ob.active_material_index = i; bpy.ops.object.material_slot_remove()


def limpiar_materiales(ob, tex_ropa=512, tex_alfa=512):
    for ms in ob.material_slots:
        m = ms.material; nt = m.node_tree
        bs = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if not bs: continue
        for s in ('Roughness', 'Metallic', 'Specular IOR Level', 'Specular Tint', 'Emission Color'):
            if s in bs.inputs:
                for l in list(bs.inputs[s].links): nt.links.remove(l)
        n = _img(m)
        alfa = bool(bs.inputs['Alpha'].links)
        if alfa and bs.inputs['Alpha'].links[0].from_node.type == 'TEX_IMAGE':
            img = bs.inputs['Alpha'].links[0].from_node
            nt.links.remove(bs.inputs['Alpha'].links[0])
            r = nt.nodes.new('ShaderNodeMath'); r.operation = 'ROUND'
            nt.links.new(img.outputs['Alpha'], r.inputs[0]); nt.links.new(r.outputs[0], bs.inputs['Alpha'])
        if n and n.image and not m.name.endswith('.body'):
            lim = tex_alfa if alfa else tex_ropa
            if max(n.image.size) > lim:
                if not n.image.name.endswith('_t'):
                    n.image = n.image.copy()
                n.image.scale(lim, lim)


def cabezon(ob, L, fh=1.25, fm=1.12):
    """Estiliza: agranda la cabeza (desde el cuello) y un poco las manos (desde la muñeca), siguiendo los pesos."""
    me = ob.data; gi = {g.name: g.index for g in ob.vertex_groups}
    piv = {'head': Vector(L['spine']['nt'])}
    fs = {'head': fh}
    for s in ('L', 'R'): piv['hand.' + s] = Vector(L['arm' + s]['wr']); fs['hand.' + s] = fm
    for v in me.vertices:
        d = Vector((0, 0, 0))
        for g in v.groups:
            for k, idx in gi.items():
                if idx == g.group and k in fs:
                    d += (v.co - piv[k]) * (fs[k] - 1) * g.weight
        v.co += d
    me.update()
    zt = max(v.co.z for v in me.vertices)
    t = L['spine']['top']; L['spine']['top'] = (t[0], t[1], zt)
    for s in ('L', 'R'):
        w = Vector(L['arm' + s]['wr']); tip = Vector(L['arm' + s]['tip'])
        L['arm' + s]['tip'] = tuple(w + (tip - w) * fm)


def armar(b, nombre, presup=None, tied=True, enderezar=True, fh=1.25, fm=1.12):
    """Todo junto: copia al juego, esqueleto de 21 huesos, materiales simples y animaciones."""
    for n in (nombre + '_juego', 'Rig'):
        if n in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[n], do_unlink=True)
    ob, L = juntar(b, nombre, presup, enderezar=enderezar)
    cabezon(ob, L, fh, fm)
    rig = rig_juego(ob, L, 'Rig')
    materiales_juego(ob); unir_piel(ob); limpiar_materiales(ob)
    for o in piezas(b): o.hide_set(True)
    bpy.data.objects[b.name + '.rig'].hide_set(True)
    animar(rig)
    if tied:
        exec(open(r"C:\Users\User\3D Objects\banda\tied.py", encoding="utf-8").read(), globals())
        add_tied(rig)
    for a in list(bpy.data.actions):
        if a.users == 0 and not a.use_fake_user: bpy.data.actions.remove(a)
    return ob, rig, L


def soltar(obj):
    bpy.context.view_layer.update(); mw = obj.matrix_world.copy(); obj.parent = None; obj.matrix_world = mw


def ver_quieto(rig):
    for t in rig.animation_data.nla_tracks: t.mute = True
    rig.animation_data.action = None
    for pb in rig.pose.bones: pb.location = (0, 0, 0); pb.rotation_euler = (0, 0, 0)
    bpy.context.scene.frame_set(1)


def exportar_juego(nombre, extras=()):
    ob = bpy.data.objects[nombre + '_juego']; rig = bpy.data.objects['Rig']
    for ms in ob.material_slots:
        n = _img(ms.material) if ms.material and ms.material.use_nodes else None
        if n and n.image and not ms.material.name.endswith('.body') and max(n.image.size) > 512:
            n.image.scale(512, 512)
    for t in rig.animation_data.nla_tracks: t.mute = False
    p = os.path.join(MP, nombre.lower() + '.glb')
    sz = exportar([ob] + [bpy.data.objects[e] for e in extras], rig, p, {}, tex=1024)
    return p, sz, tris(ob)


def original(mat_name):
    """Vuelve a poner la textura original (sin teñir) en el material."""
    m = bpy.data.materials[mat_name]; n = _img(m); im = n.image
    base = im.name[:-2] if im.name.endswith('_t') else im.name
    cand = [i for i in bpy.data.images if i.filepath and os.path.splitext(i.name)[0].split('.')[0] == base.split('.')[0]]
    if cand:
        o = cand[0]; o.reload(); n.image = o
    return n.image.name


def cambiar(b, viejo, nuevo, kind='clothes', tipo='Clothes'):
    o = bpy.data.objects.get(b.name + '.' + viejo)
    if o: HS.unload_mhclo_asset(b, o)
    HS.add_mhclo_asset(A(kind, nuevo), b, asset_type=tipo, material_type='MAKESKIN')


def ojos_grandes(b, w=0.6):
    td = os.path.join(LS.get_mpfb_data(), 'targets', 'eyes')
    for s in ('l', 'r'):
        n = f'{s}-eye-scale-incr'
        if TS.has_target(b, n): TS.set_target_value(b, n, w)
        else: TS.load_target(b, os.path.join(td, n + '.target.gz'), weight=w)


def ojos_color(mat_name, color=(0.30, 0.19, 0.10)):
    return tenir(mat_name, [((0.45, 0.10, 0.06), color, 0.25)])


def panuelo(ob, color=(0.30, 0.62, 0.70), grosor=0.024, nombre='panuelo', frente=0.03, nuca=-0.05):
    """Pañuelo en la cabeza: copia el cuero cabelludo del cuerpo, lo infla y lo pinta de un color liso."""
    import bmesh
    mi = [i for i, ms in enumerate(ob.material_slots) if ms.material.name.endswith('.body')][0]
    gi = ob.vertex_groups['head'].index
    me = ob.data; bm = bmesh.new(); bm.from_mesh(me)
    dl = bm.verts.layers.deform.active
    hv = [v for v in bm.verts if dl and v[dl].get(gi, 0) > 0.95]
    zs = np.array([v.co.z for v in hv]); ys = np.array([v.co.y for v in hv])
    ztop = zs.max(); ymin, ymax = ys.min(), ys.max()
    ceja = ztop - 0.115  # altura aproximada de las cejas
    def corte(y):
        t = (y - ymin) / (ymax - ymin)  # 0 frente, 1 nuca
        return ceja + frente + t * (nuca - frente)
    sel = [f for f in bm.faces if f.material_index == mi and all(dl and v[dl].get(gi, 0) > 0.9 and v.co.z > corte(v.co.y) for v in f.verts)]
    r = bmesh.ops.duplicate(bm, geom=sel)
    nf = [g for g in r['geom'] if isinstance(g, bmesh.types.BMFace)]
    nv = list({v for f in nf for v in f.verts})
    bm.normal_update()
    nfs = set(nf)
    borde = {v for f in nf for e in f.edges if sum(1 for lf in e.link_faces if lf in nfs) == 1 for v in e.verts}
    for v in nv: v.co += v.normal * grosor
    for v in borde: v.co.z = corte(v.co.y) - 0.004   # borde parejo
    mat = bpy.data.materials.new(ob.name + '.' + nombre); mat.use_nodes = True
    bs = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); bs.inputs['Base Color'].default_value = (*[c ** 2.2 for c in color], 1)
    bs.inputs['Roughness'].default_value = 0.9
    ob.data.materials.append(mat); k = len(ob.data.materials) - 1
    for f in nf: f.material_index = k; f.smooth = True
    bm.to_mesh(me); bm.free(); me.update()
    return len(nf)


def _bvh(ob, sin_cabeza=False):
    from mathutils.bvhtree import BVHTree
    import bmesh
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.transform(ob.matrix_world)
    if sin_cabeza and 'head' in ob.vertex_groups:
        gi = ob.vertex_groups['head'].index; dl = bm.verts.layers.deform.active
        malas = [f for f in bm.faces if any(v[dl].get(gi, 0) > 0.3 for v in f.verts)]
        bmesh.ops.delete(bm, geom=malas, context='FACES')
    t = BVHTree.FromBMesh(bm); bm.free(); return t


def _pesos_cercanos(ob, verts_new, zmin=0.0, excluir=()):
    """Para cada punto nuevo, los pesos del vértice del cuerpo más cercano (solo vértices por encima de zmin)."""
    from mathutils.kdtree import KDTree
    me = ob.data; gnames = {g.index: g.name for g in ob.vertex_groups}
    cand = [v for v in me.vertices if v.co.z > zmin]
    kd = KDTree(len(cand))
    for i, v in enumerate(cand): kd.insert(v.co, i)
    kd.balance()
    out = []
    for p in verts_new:
        ws = {}
        for co, i, d in kd.find_n(p, 6):
            v = cand[i]; f = 1.0 / (d + 0.01)
            for g in v.groups:
                n = gnames[g.group]
                if n in excluir: continue
                ws[n] = ws.get(n, 0) + g.weight * f
        s = sum(ws.values()) or 1
        out.append({k: w / s for k, w in ws.items() if w / s > 0.02})
    return out


def _agregar_malla(ob, verts, faces, uvs, pesos, mat):
    """Suma una malla nueva (con UV y pesos) dentro del objeto del juego."""
    import bmesh
    me = ob.data; bm = bmesh.new(); bm.from_mesh(me)
    dl = bm.verts.layers.deform.verify(); uvl = bm.loops.layers.uv.active or bm.loops.layers.uv.new()
    gi = {g.name: g.index for g in ob.vertex_groups}
    for n in {k for w in pesos for k in w}:
        if n not in gi: gi[n] = ob.vertex_groups.new(name=n).index
    bv = []
    for p, w in zip(verts, pesos):
        v = bm.verts.new(p)
        for k, x in w.items(): v[dl][gi[k]] = x
        bv.append(v)
    bm.verts.ensure_lookup_table()
    ob.data.materials.append(mat); k = len(ob.data.materials) - 1
    for f, fu in zip(faces, uvs):
        try: face = bm.faces.new([bv[i] for i in f])
        except ValueError: continue
        face.material_index = k; face.smooth = True
        for loop, uv in zip(face.loops, fu): loop[uvl].uv = uv
    bm.normal_update(); bm.to_mesh(me); bm.free(); me.update()


def _mat_imagen(nombre, px):
    h, w = px.shape[:2]
    img = bpy.data.images.new(nombre, w, h, alpha=False)
    rgba = np.concatenate([px, np.ones((h, w, 1), np.float32)], axis=2)
    img.pixels.foreach_set(rgba.ravel()); img.pack()
    mat = bpy.data.materials.new(nombre); mat.use_nodes = True; nt = mat.node_tree
    bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = img; tx.name = 'diffuseTexture'
    nt.links.new(tx.outputs['Color'], bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value = 0.95
    if 'Specular IOR Level' in bs.inputs: bs.inputs['Specular IOR Level'].default_value = 0.1
    return mat


def tela_rayada(nombre, base, rayas, n=256):
    """Textura de poncho: color base y rayas (v0, v1, color) a lo largo de la tela (v = 0 cuello, 1 borde)."""
    v = np.linspace(0, 1, n, dtype=np.float32)[:, None]
    px = np.ones((n, n, 3), np.float32) * np.array(base, np.float32)
    rng = np.random.default_rng(3); px *= (0.93 + 0.07 * rng.random((n, n, 1))).astype(np.float32)
    for a, b2, c in rayas:
        m = ((v >= a) & (v <= b2))[:, 0]
        px[m, :, :] = np.array(c, np.float32)
    return np.clip(px, 0, 1)


def poncho(ob, L, largo_frente=0.52, largo_costado=0.42, base=(0.42, 0.08, 0.10),
           rayas=((0.70, 0.74, (0.90, 0.80, 0.62)), (0.78, 0.80, (0.15, 0.10, 0.08)), (0.84, 0.88, (0.90, 0.80, 0.62))),
           separacion=0.018, segs=56, paso=0.022):
    """Poncho que cae sobre los hombros: sigue el cuerpo mientras puede y después cuelga."""
    bvh = _bvh(ob, sin_cabeza=True)
    nb = Vector(L['spine']['nb']); nt = Vector(L['spine']['nt'])
    cz = nb.z + 0.03; cy = (nb.y + nt.y) / 2
    rings = []
    for i in range(segs):
        th = 2 * math.pi * i / segs
        d = Vector((math.cos(th), math.sin(th), 0))
        # largo: más largo adelante y atrás (forma de rombo suave)
        Lm = largo_costado + (largo_frente - largo_costado) * abs(math.sin(th))
        r0 = 0.075 if abs(math.sin(th)) < 0.7 else 0.065
        p = Vector((0, cy, cz)) + d * r0
        hit = bvh.ray_cast(p + Vector((0, 0, 0.06)), Vector((0, 0, -1)))
        if hit[0]: p.z = max(p.z, hit[0].z + separacion)
        pts = [p.copy()]; colg = False; s = 0
        while s < Lm:
            s += paso
            if not colg:
                q = p + d * paso * 0.97 + Vector((0, 0, -paso * 0.25))
                hit = bvh.ray_cast(Vector((q.x, q.y, p.z + 0.04)), Vector((0, 0, -1)))
                sup = hit[0].z + separacion if hit[0] else -9
                if sup > p.z - paso * 1.6:      # el cuerpo sigue sosteniendo la tela
                    q.z = max(q.z, sup) if sup < p.z + 0.05 else sup
                else:
                    colg = True
                    q = p + d * paso * 0.12 + Vector((0, 0, -paso))
            else:
                q = p + d * paso * 0.12 + Vector((0, 0, -paso))
            # que no se meta en el cuerpo
            loc, nrm, idx, dist = bvh.find_nearest(q)
            if loc is not None and dist < separacion:
                q = loc + nrm.normalized() * separacion
            pts.append(q.copy()); p = q
        rings.append(pts)
    # unificar cantidad de puntos por columna (re-muestreo por largo relativo)
    K = 22
    cols = []
    for pts in rings:
        acc = [0]
        for a, b2 in zip(pts, pts[1:]): acc.append(acc[-1] + (b2 - a).length)
        tot = acc[-1]; col = []
        for k in range(K):
            t = tot * k / (K - 1); j = max(i for i in range(len(acc)) if acc[i] <= t + 1e-9)
            j = min(j, len(pts) - 2); f = (t - acc[j]) / max(acc[j + 1] - acc[j], 1e-6)
            col.append(pts[j].lerp(pts[j + 1], min(max(f, 0), 1)))
        cols.append(col)
    verts = []; idx = {}
    for i in range(segs):
        for k in range(K):
            idx[(i, k)] = len(verts); verts.append(cols[i][k])
    faces = []; uvs = []
    for i in range(segs):
        j = (i + 1) % segs
        for k in range(K - 1):
            faces.append((idx[(i, k)], idx[(j, k)], idx[(j, k + 1)], idx[(i, k + 1)]))
            u0 = i / segs; u1 = (i + 1) / segs
            uvs.append(((u0, 1 - k / (K - 1)), (u1, 1 - k / (K - 1)), (u1, 1 - (k + 1) / (K - 1)), (u0, 1 - (k + 1) / (K - 1))))
    # la tela tiene que verse de los dos lados: duplico al revés
    n0 = len(verts)
    faces2 = [tuple(reversed(f)) for f in faces]; uvs2 = [tuple(reversed(u)) for u in uvs]
    pesos = _pesos_cercanos(ob, verts, zmin=1.0, excluir=('hand.L', 'hand.R', 'head'))
    tex = tela_rayada(ob.name + '_poncho', base, rayas)
    tex = tex[::-1]  # v=0 en el cuello
    mat = _mat_imagen(ob.name + '.poncho', tex)
    _agregar_malla(ob, verts, faces, uvs, pesos, mat)
    # cara de adentro (más oscura no hace falta: misma textura)
    _agregar_malla(ob, [v - (v - Vector((0, cy, v.z))).normalized() * 0.004 for v in verts], faces2, uvs2, pesos, mat)
    return len(faces) * 2


def gorro(ob, color=(0.25, 0.25, 0.27), pompon=True, frente=-0.012, nuca=-0.05, grosor=0.03):
    n = panuelo(ob, color=color, grosor=grosor, nombre='gorro', frente=frente, nuca=nuca)
    if pompon:
        gi = ob.vertex_groups['head'].index
        P = np.array([v.co for v in ob.data.vertices if any(g.group == gi and g.weight > 0.9 for g in v.groups)])
        top = P[np.argmax(P[:, 2])]
        c = Vector((float(top[0]), float(top[1]) + 0.01, float(top[2]) + 0.035))
        # pompón: esfera chica
        verts = []; faces = []; uvs = []
        R = 0.045; nu, nv = 14, 9
        for a in range(nv + 1):
            ph = math.pi * a / nv
            for b2 in range(nu):
                th = 2 * math.pi * b2 / nu
                verts.append(c + Vector((R * math.sin(ph) * math.cos(th), R * math.sin(ph) * math.sin(th), R * math.cos(ph))))
        for a in range(nv):
            for b2 in range(nu):
                i0 = a * nu + b2; i1 = a * nu + (b2 + 1) % nu
                faces.append((i0, i1, i1 + nu, i0 + nu)); uvs.append(((0, 0), (1, 0), (1, 1), (0, 1)))
        mat = bpy.data.materials[ob.name + '.gorro']
        pes = [{'head': 1.0}] * len(verts)
        _agregar_malla(ob, verts, faces, uvs, pes, mat)
        # _agregar_malla suma otra ranura con el mismo material: la junto
        names = [m.name for m in ob.data.materials]
        first = names.index(mat.name); last = len(names) - 1
        if last != first:
            for p in ob.data.polygons:
                if p.material_index == last: p.material_index = first
            seleccionar([ob]); ob.active_material_index = last; bpy.ops.object.material_slot_remove()
    return n


def azulado(rgb):
    return (rgb[:, 2] > rgb[:, 0] + 0.04) & (rgb[:, 2] > 0.12)


def no_azulado(rgb):
    return ~azulado(rgb)


def orig(mat_name, base):
    """Pone de nuevo la textura original de MPFB (base = comienzo del nombre del archivo)."""
    n = _img(bpy.data.materials[mat_name])
    o = [i for i in bpy.data.images if i.name.startswith(base) and i.filepath][0]
    o.reload(); n.image = o
    return o.name


def quitar_mat(ob, sub):
    import bmesh
    idx = [i for i, ms in enumerate(ob.material_slots) if sub in ms.material.name]
    if not idx: return
    bm = bmesh.new(); bm.from_mesh(ob.data)
    fs = [f for f in bm.faces if f.material_index in idx]
    vs = {v for f in fs for v in f.verts}
    bmesh.ops.delete(bm, geom=fs, context='FACES_ONLY')
    bmesh.ops.delete(bm, geom=[v for v in vs if v.is_valid and not v.link_faces], context='VERTS')
    bm.to_mesh(ob.data); bm.free()
    seleccionar([ob])
    for i in sorted(idx, reverse=True):
        ob.active_material_index = i; bpy.ops.object.material_slot_remove()
    for m in [m for m in bpy.data.materials if sub in m.name and m.users == 0]: bpy.data.materials.remove(m)


def mat_liso(obj_name, color, nombre=None, rough=0.9):
    o = bpy.data.objects[obj_name]
    m = bpy.data.materials.new(nombre or obj_name); m.use_nodes = True
    bs = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bs.inputs['Base Color'].default_value = (*[c ** 2.2 for c in color], 1); bs.inputs['Roughness'].default_value = rough
    o.data.materials.clear(); o.data.materials.append(m)
    return m


def angostar(ob, sub, f_abajo=0.72, z_arriba=None, cortar_z=None):
    """Achica hacia las piernas una pieza ancha (por ejemplo una pollera usada como faldón de sobretodo)."""
    idx = [i for i, ms in enumerate(ob.material_slots) if sub in ms.material.name]
    vs = {vi for p in ob.data.polygons if p.material_index in idx for vi in p.vertices}
    co = np.array([ob.data.vertices[i].co for i in vs])
    zt = z_arriba or co[:, 2].max(); zb = co[:, 2].min()
    cx, cy = 0.0, float(np.median(co[:, 1]))
    for i in vs:
        v = ob.data.vertices[i]; t = (zt - v.co.z) / max(zt - zb, 1e-6); t = min(max(t, 0), 1)
        f = 1 - (1 - f_abajo) * t ** 0.8
        v.co.x = cx + (v.co.x - cx) * f; v.co.y = cy + (v.co.y - cy) * f
    ob.data.update()


def ala_gorro(ob, sub='gorro', anillos=2, empuje=0.007, color=(0.22, 0.22, 0.24)):
    """Doblez del gorro de lana: los anillos de caras del borde salen un poco y van más oscuros."""
    import bmesh
    k = [i for i, ms in enumerate(ob.material_slots) if ms.material.name.endswith(sub)][0]
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.faces.ensure_lookup_table()
    fs = {f for f in bm.faces if f.material_index == k}
    borde = {v for f in fs for e in f.edges if sum(1 for lf in e.link_faces if lf in fs) == 1 for v in e.verts}
    sel = set(borde)
    for _ in range(anillos):
        sel |= {w for v in list(sel) for e in v.link_edges for w in e.verts if any(lf in fs for lf in w.link_faces)}
    bm.normal_update()
    for v in sel: v.co += v.normal * empuje
    mat = bpy.data.materials.new(ob.name + '.' + sub + '_ala'); mat.use_nodes = True
    bs = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bs.inputs['Base Color'].default_value = (*[c ** 2.2 for c in color], 1); bs.inputs['Roughness'].default_value = 0.95
    ob.data.materials.append(mat); kk = len(ob.data.materials) - 1
    for f in fs:
        if all(v in sel for v in f.verts): f.material_index = kk
    bm.to_mesh(ob.data); bm.free(); ob.data.update()
