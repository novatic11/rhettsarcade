"""craft.py - hand-modelling helpers for the live Blender session.
Game coordinates: x = entity's left, y = up, z = forward (metres). Blender: (x, -z, y).
Nothing here makes a model on its own: each entity is modelled by hand in its own script, part by part."""
import bpy, bmesh, math, json, os
import numpy as np
from mathutils import Vector, Matrix

ROOT = r"C:\Users\rhett\Documents\Codex\Rhetts Arcade for Claude"
RIGS = json.load(open(os.path.join(ROOT, 'blender', 'bfs', 'rigs.json')))


def g2b(p):
    p = np.asarray(p, float)
    return np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)


def b2g(p):
    p = np.asarray(p, float)
    return np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)


def V(*a):
    return np.array(a[0] if len(a) == 1 else a, float)


def nrm(v):
    v = np.asarray(v, float); return v / (np.linalg.norm(v) + 1e-12)


def coll(name, parent=None):
    sc = bpy.context.scene
    c = bpy.data.collections.get(name)
    if c is None:
        c = bpy.data.collections.new(name)
    if c.name not in [x.name for x in (parent or sc.collection).children]:
        (parent or sc.collection).children.link(c)
    return c


def kill(name):
    o = bpy.data.objects.get(name)
    if o:
        me = o.data if o.type == 'MESH' else None
        bpy.data.objects.remove(o, do_unlink=True)
        if me and me.users == 0:
            bpy.data.meshes.remove(me)


def mesh_obj(name, verts_g, faces, collection=None, smooth=True):
    """verts in GAME coords"""
    kill(name)
    me = bpy.data.meshes.new(name)
    me.from_pydata(g2b(np.asarray(verts_g, float)).tolist(), [], faces)
    me.update(); me.validate()
    for p in me.polygons:
        p.use_smooth = smooth
    ob = bpy.data.objects.new(name, me)
    (collection or bpy.context.scene.collection).objects.link(ob)
    return ob


# ------------------------------------------------------------------ lofting
def superellipse(theta, w, d, n):
    c, s = np.cos(theta), np.sin(theta)
    return np.sign(c) * np.abs(c) ** (2.0 / n) * w, np.sign(s) * np.abs(s) ** (2.0 / n) * d


def loft(name, secs, seg=24, cap0='round', cap1='round', cap_rings=4, side_hint=(1, 0, 0), collection=None, smooth=True):
    """Tube through cross-sections. Each section: dict(c=(x,y,z) game, w=half-width (side axis), d=half-depth (front axis),
    n=squareness (2 ellipse, 3-5 boxy), dz=forward shift of the profile, push=[(angle_deg, amount, width_deg)], tw=twist deg,
    side=(x,y,z) optional side axis).
    angle 0 = side (+side axis), 90 = front, 180 = other side, 270 = back."""
    C = [V(s['c']) for s in secs]; n = len(secs)
    rings = []
    frames = []
    for i, s in enumerate(secs):
        t = nrm(C[min(i + 1, n - 1)] - C[max(i - 1, 0)])
        sd = V(s.get('side', side_hint)); sd = nrm(sd - t * np.dot(sd, t))
        fw = nrm(np.cross(sd, t))           # side x tangent: for t=-y (downward), side=+x -> fw = +z? check below
        if 'flip' in s or np.dot(fw, V(s.get('front', (0, 0, 1)))) < 0:
            fw = -fw
        frames.append((t, sd, fw))
        th = np.linspace(0, 2 * np.pi, seg, endpoint=False) + math.radians(s.get('tw', 0))
        x, z = superellipse(th, s['w'], s['d'], s.get('n', 2.0))
        r_scale = np.ones(seg)
        for ang, amt, wd in s.get('push', []):
            da = np.angle(np.exp(1j * (th - math.radians(ang))))
            r_scale += amt * np.exp(-(da / math.radians(wd)) ** 2)
        x = x * r_scale; z = z * r_scale + s.get('dz', 0.0)
        pts = C[i][None, :] + x[:, None] * sd[None, :] + z[:, None] * fw[None, :]
        rings.append(pts)
    verts = []; faces = []
    def ring_idx(k):
        return [k * seg + j for j in range(seg)]
    for r in rings:
        verts.extend(r.tolist())
    for k in range(n - 1):
        a, b = ring_idx(k), ring_idx(k + 1)
        for j in range(seg):
            faces.append([a[j], a[(j + 1) % seg], b[(j + 1) % seg], b[j]])
    def add_cap(k, sign, kind):
        t, sd, fw = frames[k]; base = rings[k]; c = C[k] + V(secs[k].get('dz', 0)) * 0
        cen = base.mean(0)
        prev = ring_idx(k)
        if kind == 'flat':
            verts.append(cen.tolist()); pi = len(verts) - 1
            for j in range(seg):
                f = [prev[j], prev[(j + 1) % seg], pi]
                faces.append(f if sign > 0 else f[::-1])
            return
        depth = secs[k].get('cap', min(secs[k]['w'], secs[k]['d']) * 0.9)
        for q in range(1, cap_rings):
            a = q / cap_rings * np.pi / 2
            sc = math.cos(a); off = math.sin(a) * depth
            ring = cen + (base - cen) * sc + t * off * sign
            start = len(verts); verts.extend(ring.tolist()); cur = list(range(start, start + seg))
            for j in range(seg):
                f = [prev[j], prev[(j + 1) % seg], cur[(j + 1) % seg], cur[j]]
                faces.append(f if sign > 0 else f[::-1])
            prev = cur
        verts.append((cen + t * depth * sign).tolist()); pi = len(verts) - 1
        for j in range(seg):
            f = [prev[j], prev[(j + 1) % seg], pi]
            faces.append(f if sign > 0 else f[::-1])
    if cap1:
        add_cap(n - 1, +1, cap1)
    if cap0:
        add_cap(0, -1, cap0)
    ob = mesh_obj(name, verts, faces, collection, smooth)
    fix_normals(ob)
    return ob


def lathe(name, base, axis, profile, seg=32, collection=None, ref=(1, 0, 0), close_end=True, smooth=True):
    """Revolve a profile [(radius, height-along-axis), ...] around axis through base (game coords)."""
    base = V(base); ax = nrm(axis); u = nrm(V(ref) - ax * np.dot(V(ref), ax)); v = np.cross(ax, u)
    verts, faces = [], []
    rows = []
    for r, h in profile:
        if r <= 1e-6:
            verts.append((base + ax * h).tolist()); rows.append([len(verts) - 1]); continue
        th = np.linspace(0, 2 * np.pi, seg, endpoint=False)
        ring = base[None, :] + ax[None, :] * h + r * (np.cos(th)[:, None] * u[None, :] + np.sin(th)[:, None] * v[None, :])
        s = len(verts); verts.extend(ring.tolist()); rows.append(list(range(s, s + seg)))
    for a, b in zip(rows[:-1], rows[1:]):
        if len(a) == 1 and len(b) == 1:
            continue
        if len(a) == 1:
            for j in range(seg):
                faces.append([a[0], b[j], b[(j + 1) % seg]])
        elif len(b) == 1:
            for j in range(seg):
                faces.append([a[j], a[(j + 1) % seg], b[0]])
        else:
            for j in range(seg):
                faces.append([a[j], a[(j + 1) % seg], b[(j + 1) % seg], b[j]])
    ob = mesh_obj(name, verts, faces, collection, smooth)
    fix_normals(ob)
    return ob


def fang(base, tip, r, bend=(0, 0, 0), sides=6, rings=4):
    """A curved, tapering spike (tooth, claw, hook): returns verts, faces (game coords).
    bend: offset added to the middle of the spine (curvature)."""
    base, tip = V(base), V(tip)
    spine = []
    for i in range(rings + 1):
        t = i / rings
        spine.append(base + (tip - base) * t + V(bend) * math.sin(math.pi * t) * (1 - 0.3 * t))
    verts, faces = [], []
    prev_u = None
    for i, p in enumerate(spine[:-1]):
        t = nrm(spine[i + 1] - spine[max(i - 1, 0)] if i else spine[1] - spine[0])
        u = np.cross(t, (0.3, 0.9, 0.2)) if prev_u is None else prev_u - t * np.dot(prev_u, t)
        u = nrm(u); w = np.cross(t, u); prev_u = u
        rr = r * (1 - i / rings) ** 0.85
        for k in range(sides):
            a = 2 * np.pi * k / sides
            verts.append((p + rr * (np.cos(a) * u + np.sin(a) * w)).tolist())
    verts.append(spine[-1].tolist()); tipi = len(verts) - 1
    for i in range(rings - 1):
        for k in range(sides):
            a = i * sides + k; b = i * sides + (k + 1) % sides
            faces.append([a, b, b + sides, a + sides])
    last = (rings - 1) * sides
    for k in range(sides):
        faces.append([last + k, last + (k + 1) % sides, tipi])
    faces.append(list(range(sides))[::-1])
    return verts, faces


def merge_parts(name, parts, collection=None, smooth=True):
    """parts: list of (verts, faces) in game coords -> one object"""
    V_, F_ = [], []
    for v, f in parts:
        off = len(V_); V_.extend(v); F_.extend([[i + off for i in ff] for ff in f])
    ob = mesh_obj(name, V_, F_, collection, smooth)
    fix_normals(ob)
    return ob


def fix_normals(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data); bm.free(); ob.data.update()


def subsurf(ob, lv=2, render=None):
    m = ob.modifiers.get('sub') or ob.modifiers.new('sub', 'SUBSURF')
    m.levels = lv; m.render_levels = render or lv
    return m


def apply_mods(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    old = ob.data; ob.modifiers.clear(); ob.data = me
    if old.users == 0:
        bpy.data.meshes.remove(old)


# ------------------------------------------------------------------ vertex brushes (game coords)
def co(ob):
    a = np.empty(len(ob.data.vertices) * 3); ob.data.vertices.foreach_get('co', a)
    return b2g(a.reshape(-1, 3))


def set_co(ob, P):
    ob.data.vertices.foreach_set('co', g2b(P).ravel()); ob.data.update()


def vnormals(ob):
    a = np.empty(len(ob.data.vertices) * 3); ob.data.vertices.foreach_get('normal', a)
    return b2g(a.reshape(-1, 3))


def falloff(P, c, r, kind='smooth', axis_scale=(1, 1, 1)):
    d = np.linalg.norm((P - V(c)) / V(axis_scale), axis=1) / r
    t = np.clip(1 - d, 0, 1)
    return t * t * (3 - 2 * t) if kind == 'smooth' else t


def grab(ob, c, r, delta, scale=(1, 1, 1)):
    P = co(ob); w = falloff(P, c, r, axis_scale=scale); P += w[:, None] * V(delta)[None, :]; set_co(ob, P)


def inflate(ob, c, r, amt, scale=(1, 1, 1)):
    P = co(ob); N = vnormals(ob); w = falloff(P, c, r, axis_scale=scale); P += (w * amt)[:, None] * N; set_co(ob, P)


def scale_about(ob, c, r, s, scale=(1, 1, 1)):
    """s = (sx, sy, sz) scaling of the region about c, blended by falloff"""
    P = co(ob); w = falloff(P, c, r, axis_scale=scale)[:, None]
    Q = V(c) + (P - V(c)) * V(s)[None, :]
    set_co(ob, P * (1 - w) + Q * w)


_EDGE_CACHE = {}


def edges_np(ob):
    k = (ob.name, len(ob.data.vertices), len(ob.data.edges))
    if k not in _EDGE_CACHE:
        e = np.empty(len(ob.data.edges) * 2, np.int64); ob.data.edges.foreach_get('vertices', e)
        _EDGE_CACHE.clear(); _EDGE_CACHE[k] = e.reshape(-1, 2)
    return _EDGE_CACHE[k]


def smooth_w(ob, w, it=4, amt=0.5):
    """Laplacian smoothing weighted per vertex (w in 0..1), numpy."""
    E = edges_np(ob); P = co(ob); n = len(P)
    deg = np.bincount(E.ravel(), minlength=n).astype(float)
    for _ in range(it):
        S = np.zeros_like(P)
        np.add.at(S, E[:, 0], P[E[:, 1]]); np.add.at(S, E[:, 1], P[E[:, 0]])
        avg = S / np.maximum(deg, 1)[:, None]
        P = P + (avg - P) * (w * amt)[:, None]
    set_co(ob, P)


def smooth_region(ob, c, r, it=4, amt=0.5, scale=(1, 1, 1)):
    smooth_w(ob, falloff(co(ob), c, r, axis_scale=scale), it, amt)


def relax(ob, c=None, r=None, it=3, amt=0.5):
    bm = bmesh.new(); bm.from_mesh(ob.data)
    P0 = co(ob)
    w = falloff(P0, c, r) if c is not None else np.ones(len(P0))
    vs = [v for v in bm.verts if w[v.index] > 0]
    for _ in range(it):
        upd = {}
        for v in vs:
            nb = [e.other_vert(v).co for e in v.link_edges]
            if nb:
                avg = sum(nb, Vector()) / len(nb)
                upd[v] = v.co.lerp(avg, amt * w[v.index])
        for v, p in upd.items():
            v.co = p
    bm.to_mesh(ob.data); bm.free(); ob.data.update()


# ------------------------------------------------------------------ studio for looking
def studio(target_h=1.0, center=(0, 1.0, 0)):
    sc = bpy.context.scene
    c = coll('studio')
    for nme, loc, en, col, size in (('key', (2.2, 3.0, 3.4), 900, (1.0, 0.93, 0.84), 2.2), ('fill', (-3.0, 1.6, 1.6), 260, (0.78, 0.86, 1.0), 2.5),
                                    ('rim', (0.6, 2.8, -3.2), 800, (1, 1, 1), 1.6)):
        kill('L_' + nme)
        ld = bpy.data.lights.get('L_' + nme) or bpy.data.lights.new('L_' + nme, 'AREA')
        ld.energy = en * target_h ** 2 / 4; ld.size = size * target_h / 2; ld.color = col
        lo = bpy.data.objects.new('L_' + nme, ld); c.objects.link(lo)
        p = g2b(V(center) + V(loc) * target_h / 2); lo.location = Vector(p)
        d = Vector(g2b(V(center))) - lo.location; lo.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    w = sc.world or bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (0.018, 0.018, 0.02, 1); bg.inputs[1].default_value = 1
    kill('floor')
    bpy.ops.mesh.primitive_plane_add(size=8, location=(0, 0, 0)); fl = bpy.context.active_object; fl.name = 'floor'
    for cc in fl.users_collection:
        cc.objects.unlink(fl)
    c.objects.link(fl)
    m = bpy.data.materials.get('floor_mat') or bpy.data.materials.new('floor_mat'); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (0.05, 0.045, 0.04, 1)
    b.inputs['Roughness'].default_value = 0.8; fl.data.materials.clear(); fl.data.materials.append(m)
    sc.render.engine = 'CYCLES'
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type != 'CPU'
        sc.cycles.device = 'GPU'
    except Exception as e:
        print('gpu', e)
    sc.cycles.samples = 64; sc.cycles.use_denoising = True
    sc.view_settings.view_transform = 'AgX'


# ---------------------------------------------------------------- smooth ring lofts
def sec_profile(w, d, n=2.0, push=(), na=96, back=None):
    """Radial profile R(theta) of a superellipse section, theta 0 = side, 90 = front, 270 = back.
    back = optional different half-depth behind; push = [(angle_deg, relative_amount, width_deg)]."""
    th = np.linspace(0, 2 * np.pi, na, endpoint=False)
    t = np.linspace(0, 2 * np.pi, na * 15, endpoint=False)
    c, s = np.cos(t), np.sin(t)
    x = np.sign(c) * np.abs(c) ** (2 / n) * w
    z = np.sign(s) * np.abs(s) ** (2 / n) * np.where(s > 0, d, d if back is None else back)
    a = np.arctan2(z, x) % (2 * np.pi); r = np.hypot(x, z); o = np.argsort(a)
    R = np.interp(th, a[o], r[o], period=2 * np.pi)
    for ad, amt, wd in push:
        da = np.angle(np.exp(1j * (th - math.radians(ad))))
        R = R * (1 + amt * np.exp(-(da / math.radians(wd)) ** 2))
    return R


def _cr(P, t):
    """Catmull-Rom through rows of P (k, ...) at fractional index t."""
    i = int(np.clip(math.floor(t), 0, len(P) - 2)); u = t - i
    p0 = P[max(i - 1, 0)]; p1 = P[i]; p2 = P[i + 1]; p3 = P[min(i + 2, len(P) - 1)]
    return 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3)


def ring_loft(name, keys, step=0.005, side=(1, 0, 0), front=(0, 0, 1), cap0=0.03, cap1=0.03, collection=None, cap_rings=6):
    """keys = [(center_game, R_profile)], profiles from sec_profile (same length). Rings are splined
    (centres and radii) and resampled every `step` metres; caps are domes of the given depth (0 = flat)."""
    C = np.array([V(k[0]) for k in keys]); R = np.array([k[1] for k in keys]); na = R.shape[1]
    th = np.linspace(0, 2 * np.pi, na, endpoint=False)
    seglen = np.linalg.norm(np.diff(C, axis=0), axis=1); total = seglen.sum()
    nr = max(4, int(total / step))
    cum = np.concatenate([[0], np.cumsum(seglen)])
    ts = np.interp(np.linspace(0, total, nr), cum, np.arange(len(C)))
    cen = np.array([_cr(C, t) for t in ts]); rad = np.array([_cr(R, t) for t in ts])
    verts, faces, rings = [], [], []
    for k in range(nr):
        tg = nrm(cen[min(k + 1, nr - 1)] - cen[max(k - 1, 0)])
        sd = nrm(V(side) - tg * np.dot(V(side), tg)); fw = nrm(np.cross(sd, tg))
        if np.dot(fw, V(front)) < 0: fw = -fw
        pts = cen[k][None, :] + rad[k][:, None] * (np.cos(th)[:, None] * sd[None, :] + np.sin(th)[:, None] * fw[None, :])
        rings.append((pts, tg)); st = len(verts); verts.extend(pts.tolist())
        if k:
            for j in range(na):
                a0, a1 = st - na + j, st - na + (j + 1) % na
                faces.append([a0, a1, a1 + na, a0 + na])
    def cap(k, sign, depth):
        pts, tg = rings[k]; c = pts.mean(0); prev = list(range(k * na, k * na + na)) if k == 0 else list(range((nr - 1) * na, nr * na))
        for q in range(1, cap_rings if depth > 0 else 1):
            a = q / cap_rings * np.pi / 2
            ring = c + (pts - c) * math.cos(a) + tg * math.sin(a) * depth * sign
            st = len(verts); verts.extend(ring.tolist()); cur = list(range(st, st + na))
            for j in range(na):
                f = [prev[j], prev[(j + 1) % na], cur[(j + 1) % na], cur[j]]
                faces.append(f if sign > 0 else f[::-1])
            prev = cur
        verts.append((c + tg * depth * sign).tolist()); pi = len(verts) - 1
        for j in range(na):
            f = [prev[j], prev[(j + 1) % na], pi]
            faces.append(f if sign > 0 else f[::-1])
    cap(nr - 1, +1, cap1); cap(0, -1, cap0)
    ob = mesh_obj(name, verts, faces, collection)
    fix_normals(ob)
    return ob


def mirror_copy(ob, name, collection=None):
    """Mirror across game x = 0 (Blender x) into a new object."""
    r = ob.copy(); r.data = ob.data.copy(); r.name = name
    (collection or ob.users_collection[0]).objects.link(r)
    Q = co(r); Q[:, 0] *= -1; set_co(r, Q); r.data.flip_normals()
    return r
