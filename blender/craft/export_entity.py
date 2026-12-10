"""High-poly sculpt -> game model: LOW mesh, UV atlas, Cycles bakes, rig with the game's bone names, GLB + manifest.

The game reads one mesh / one primitive / one material per GLB (index.html glbParse), skinned to its own bone list
(names from blender/bfs/rigs.json, the GLB's bind matrices are ignored), with baseColor, metallicRoughness
(G = roughness, B = metal), normal and optional emissive textures.
"""
import hashlib
import json
import math
import os
import time

import bpy
import numpy as np
from mathutils import Vector

from craft import g2b, b2g, co

ROOT = 'C:/Users/rhett/Documents/Codex/Rhetts Arcade for Claude'
RIGS = ROOT + '/blender/bfs/rigs.json'
MODELS = ROOT + '/public/games/backrooms-for-science/models'


def log(*a):
    print('[export]', *a, flush=True)


def select_only(*obs, active=None):
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for o in obs:
        o.hide_set(False); o.select_set(True)
    bpy.context.view_layer.objects.active = active or obs[0]


def tri_count(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons)


def dup(ob, name, apply_mods=True):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)) if apply_mods else ob.data.copy()
    o = bpy.data.objects.get(name)
    if o:
        bpy.data.objects.remove(o)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.matrix_world = ob.matrix_world.copy()
    return o


def decimate(ob, tris):
    ratio = min(1.0, tris / max(tri_count(ob), 1))
    if ratio < 0.999:
        md = ob.modifiers.new('dec', 'DECIMATE'); md.decimate_type = 'COLLAPSE'; md.ratio = ratio; md.use_collapse_triangulate = True
        select_only(ob); bpy.ops.object.modifier_apply(modifier=md.name)
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob


def join(name, parts):
    """Join part copies into one object (parts are consumed)."""
    select_only(*parts, active=parts[0]); bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name
    return o


def unwrap(ob, margin=0.003, boost=None):
    """Smart-project, then scale each UV island by boost(island_centre_game_xyz) -> factor (e.g. 1.8 for the face,
    0.6 for a plain balloon), then pack."""
    select_only(ob)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=margin, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    if boost:
        import bmesh
        bm = bmesh.new(); bm.from_mesh(ob.data); uv = bm.loops.layers.uv.active
        # islands = connected faces in UV space (shared UV coords along an edge)
        bm.faces.ensure_lookup_table()
        seen = set(); islands = []
        for f in bm.faces:
            if f.index in seen:
                continue
            stack = [f]; isl = []; seen.add(f.index)
            while stack:
                g = stack.pop(); isl.append(g)
                for l in g.loops:
                    e = l.edge
                    for lf in e.link_faces:
                        if lf.index in seen:
                            continue
                        # same island if the UVs of the shared edge match
                        a0 = l[uv].uv; a1 = l.link_loop_next[uv].uv
                        ok = False
                        for l2 in lf.loops:
                            if l2.edge == e:
                                b0 = l2[uv].uv; b1 = l2.link_loop_next[uv].uv
                                ok = ((a0 - b1).length < 1e-5 and (a1 - b0).length < 1e-5) or ((a0 - b0).length < 1e-5 and (a1 - b1).length < 1e-5)
                        if ok:
                            seen.add(lf.index); stack.append(lf)
            islands.append(isl)
        fn = boost
        nb = 0
        for isl in islands:
            cen = np.mean([b2g(np.array([f.calc_center_median()]))[0] for f in isl], axis=0)
            k = fn(cen)
            if abs(k - 1) > 1e-3:
                uvs = [l[uv] for f in isl for l in f.loops]
                c = sum((u.uv for u in uvs), Vector((0, 0))) / len(uvs)
                for u in uvs:
                    u.uv = c + (u.uv - c) * k
                nb += 1
        bm.to_mesh(ob.data); bm.free()
        log('boosted islands', nb, 'of', len(islands))
    select_only(ob)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    try:
        bpy.ops.uv.pack_islands(margin=margin, rotate=True, shape_method='CONCAVE')
    except TypeError:
        bpy.ops.uv.pack_islands(margin=margin, rotate=True)
    bpy.ops.object.mode_set(mode='OBJECT')


def gpu(scene):
    scene.render.engine = 'CYCLES'
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type != 'CPU'
        scene.cycles.device = 'GPU'
    except Exception as e:
        log('GPU setup failed', e)


def tap_route(mat, what):
    """Route a material's output to its bake tap: 'bsdf' restores the shader; 'col'/'rough' send TAP_* emission.
    Materials without taps get a temporary emission of their Base Color / Roughness."""
    nt = mat.node_tree; out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    if what == 'bsdf':
        nt.links.new(bsdf.outputs[0], out.inputs['Surface']); return
    tap = nt.nodes.get({'col': 'TAP_COL', 'rough': 'TAP_ROUGH'}[what])
    if tap is None:
        tap = nt.nodes.get('TMP_' + what) or nt.nodes.new('ShaderNodeEmission'); tap.name = 'TMP_' + what
        src = bsdf.inputs['Base Color' if what == 'col' else 'Roughness']
        for lk in list(tap.inputs['Color'].links):
            nt.links.remove(lk)
        if src.is_linked:
            s = src.links[0].from_socket
            if what == 'rough':
                cc = nt.nodes.get('TMP_rc') or nt.nodes.new('ShaderNodeCombineColor'); cc.name = 'TMP_rc'
                for i in range(3):
                    nt.links.new(s, cc.inputs[i])
                nt.links.new(cc.outputs[0], tap.inputs['Color'])
            else:
                nt.links.new(s, tap.inputs['Color'])
        else:
            v = src.default_value
            tap.inputs['Color'].default_value = tuple(v) if what == 'col' else (v, v, v, 1)
    tap.inputs['Strength'].default_value = 1.0
    nt.links.new(tap.outputs[0], out.inputs['Surface'])


def bake(highs, low, eid, size=2048, cage=0.008, ray=0.03, samples=16):
    scene = bpy.context.scene; gpu(scene)
    scene.render.bake.use_selected_to_active = True
    scene.render.bake.margin = 16; scene.render.bake.margin_type = 'EXTEND'
    lm = bpy.data.materials.get(eid + '_bake') or bpy.data.materials.new(eid + '_bake'); lm.use_nodes = True
    low.data.materials.clear(); low.data.materials.append(lm)
    nt = lm.node_tree
    imgs = {}
    for key, data in (('col', False), ('rough', True), ('nrm', True)):
        n = f'{eid}_{key}'
        if n in bpy.data.images:
            bpy.data.images.remove(bpy.data.images[n])
        imgs[key] = bpy.data.images.new(n, size, size, alpha=False, float_buffer=(key == 'nrm'))
        imgs[key].colorspace_settings.name = 'Non-Color' if data else 'sRGB'
    mats = {m for h in highs for m in h.data.materials if m}
    select_only(*highs, low, active=low)
    for key, btype in (('col', 'EMIT'), ('rough', 'EMIT'), ('nrm', 'NORMAL')):
        node = nt.nodes.new('ShaderNodeTexImage'); node.image = imgs[key]
        for x in nt.nodes:
            x.select = False
        node.select = True; nt.nodes.active = node
        for m in mats:
            tap_route(m, 'bsdf' if btype == 'NORMAL' else key)
        scene.cycles.samples = samples if key == 'col' else 4
        t = time.time()
        if btype == 'NORMAL':
            bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT', use_selected_to_active=True, cage_extrusion=cage, max_ray_distance=ray, margin=16)
        else:
            bpy.ops.object.bake(type='EMIT', use_selected_to_active=True, cage_extrusion=cage, max_ray_distance=ray, margin=16)
        log('baked', key, round(time.time() - t, 1), 's')
        nt.nodes.remove(node)
    for m in mats:
        tap_route(m, 'bsdf')
    return imgs


def final_material(eid, low, imgs, emit=None):
    """Game material: base colour, metallic-roughness packed (G rough, B metal = 0), normal, optional emissive."""
    size = imgs['col'].size[0]
    r = np.empty(size * size * 4, np.float32); imgs['rough'].pixels.foreach_get(r); r = r.reshape(-1, 4)
    mr = np.zeros_like(r); mr[:, 1] = r[:, 0]; mr[:, 3] = 1.0
    n = f'{eid}_mr'
    if n in bpy.data.images:
        bpy.data.images.remove(bpy.data.images[n])
    imr = bpy.data.images.new(n, size, size, alpha=False); imr.colorspace_settings.name = 'Non-Color'; imr.pixels.foreach_set(mr.ravel())
    imgs['mr'] = imr
    m = bpy.data.materials.get(eid + '_mat') or bpy.data.materials.new(eid + '_mat'); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear(); L = nt.links.new
    b = nt.nodes.new('ShaderNodeBsdfPrincipled'); out = nt.nodes.new('ShaderNodeOutputMaterial'); L(b.outputs[0], out.inputs['Surface'])
    tc = nt.nodes.new('ShaderNodeTexImage'); tc.image = imgs['col']; L(tc.outputs['Color'], b.inputs['Base Color'])
    tm = nt.nodes.new('ShaderNodeTexImage'); tm.image = imr
    sp = nt.nodes.new('ShaderNodeSeparateColor'); L(tm.outputs['Color'], sp.inputs[0]); L(sp.outputs[1], b.inputs['Roughness']); L(sp.outputs[2], b.inputs['Metallic'])
    tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = imgs['nrm']
    nm = nt.nodes.new('ShaderNodeNormalMap'); L(tn.outputs['Color'], nm.inputs['Color']); L(nm.outputs['Normal'], b.inputs['Normal'])
    if emit is not None:
        te = nt.nodes.new('ShaderNodeTexImage'); te.image = emit; L(te.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.0
    low.data.materials.clear(); low.data.materials.append(m)
    return m


def save_images(eid, imgs, outdir):
    os.makedirs(outdir, exist_ok=True)
    for k, im in imgs.items():
        p = os.path.join(outdir, f'{eid}_{k}.png'); im.filepath_raw = p; im.file_format = 'PNG'; im.save()


def build_rig(eid, tails=None):
    """Armature with the game's bones for `eid`: 'root' at the origin, every rigs.json bone at its joint.
    tails: optional {bone: game_xyz} for weighting (the game ignores tails and bind matrices)."""
    rig = json.load(open(RIGS))[eid]
    J = {n: (x, y, z) for n, p, x, y, z in rig['bones']}
    ad = bpy.data.armatures.get(eid + '_rig') or bpy.data.armatures.new(eid + '_rig')
    o = bpy.data.objects.get(eid + '_rig')
    if o:
        bpy.data.objects.remove(o)
    o = bpy.data.objects.new(eid + '_rig', ad); bpy.context.scene.collection.objects.link(o)
    select_only(o); bpy.ops.object.mode_set(mode='EDIT')
    eb = ad.edit_bones
    for b in list(eb):
        eb.remove(b)
    root = eb.new('root'); root.head = (0, 0, 0); root.tail = (0, 0, 0.1)
    made = {'root': root}
    kids = {}
    for n, p, *_ in rig['bones']:
        kids.setdefault(p, []).append(n)
    for n, p, x, y, z in rig['bones']:
        b = eb.new(n); h = Vector(g2b(np.array([[x, y, z]]))[0].tolist()); b.head = h
        t = None
        if tails and n in tails:
            t = Vector(g2b(np.array([tails[n]]))[0].tolist())
        else:
            for c in kids.get(n, []):
                cp = Vector(g2b(np.array([J[c]]))[0].tolist())
                if (cp - h).length > 0.02:
                    t = cp; break
        b.tail = t if t is not None else h + Vector((0, 0, 0.08))
        made[n] = b
    for n, p, *_ in rig['bones']:
        made[n].parent = made.get(p, root)
    bpy.ops.object.mode_set(mode='OBJECT')
    return o, rig


def auto_weights(body, arm):
    select_only(body, arm, active=arm)
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    nz = sum(1 for v in body.data.vertices if len(v.groups) == 0)
    log('auto weights; unweighted verts:', nz)
    return nz


def set_group(ob, bone_weights):
    """bone_weights: {bone: per-vertex weight array} (replaces those groups)."""
    for b, w in bone_weights.items():
        g = ob.vertex_groups.get(b) or ob.vertex_groups.new(name=b)
        idx = np.where(w > 1e-4)[0]
        for i in idx:
            g.add([int(i)], float(w[i]), 'REPLACE')


def export_glb(eid, low, arm, extras=None):
    os.makedirs(MODELS, exist_ok=True)
    path = f'{MODELS}/{eid}.glb'
    if extras:
        for k, v in extras.items():
            arm[k] = v
    select_only(low, arm, active=low)
    kw = dict(filepath=path, export_format='GLB', use_selection=True, export_skins=True, export_animations=False,
              export_materials='EXPORT', export_texcoords=True, export_normals=True, export_tangents=False,
              export_vertex_color='NONE', export_attributes=False,
              export_yup=True, export_apply=False, export_cameras=False, export_lights=False, export_extras=True)
    for fmt in (dict(export_image_format='WEBP', export_image_quality=90), dict(export_image_format='JPEG', export_image_quality=90), {}):
        try:
            bpy.ops.export_scene.gltf(**kw, **fmt)
            break
        except TypeError as e:
            log('export retry:', e)
    data = open(path, 'rb').read()
    man_p = f'{MODELS}/manifest.json'
    man = json.load(open(man_p)) if os.path.exists(man_p) else {'models': {}}
    man['models'][eid] = {'v': hashlib.sha1(data).hexdigest()[:10], 'kb': len(data) // 1024}
    man['models'] = dict(sorted(man['models'].items()))
    json.dump(man, open(man_p, 'w'), indent=1)
    log('exported', path, len(data) // 1024, 'KB')
    return path
