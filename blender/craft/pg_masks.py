"""Partygoer per-vertex masks, written as colour attributes on the high mesh.

mA = (carved cut, fresh blood, dried blood, carapace)
mB = (eel arm, lamprey disc interior, sole, distance inside the carapace rim / 5 cm)
mC = (wiped blood smear, 0, 0, 0)
All positions in game coordinates (metres, y up, +z = the entity's front).
"""
import math
import numpy as np
from craft import co, vnormals, nrm


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def cut_lines():
    cl, cw = [], []
    for s in (-1, 1):                                   # eye slits
        for y in np.linspace(1.962, 2.008, 60):
            t = (y - 1.962) / 0.046
            cl.append((s * 0.031, y)); cw.append(0.0012 + 0.0036 * max(0, math.sin(math.pi * t)) ** 0.6)
    for x in np.linspace(-0.06, 0.06, 240):             # the grin
        u = x / 0.06
        cl.append((x, 1.925 + 0.027 * abs(u) ** 2.2)); cw.append(0.0011 + 0.0058 * max(0, 1 - abs(u) ** 2.4) ** 0.7)
    return np.array(cl), np.array(cw)


def lip_y(x):
    u = x / 0.06
    return 1.925 + 0.027 * abs(u) ** 2.2 - (0.0011 + 0.0058 * max(0, 1 - abs(u) ** 2.4) ** 0.7)


def arm_path(s):
    ys = np.linspace(1.221, 0.505, 9); low = []
    for y in ys[1:]:
        t = (1.221 - y) / (1.221 - 0.505)
        low.append((0.262 + 0.05 * math.sin(t * math.pi * 1.15) + 0.012 * t, y, -0.01 + 0.075 * t + 0.03 * math.sin(t * math.pi * 2.1)))
    path = [(0.15, 1.665, -0.012), (0.205, 1.658, -0.01), (0.232, 1.61, -0.016), (0.242, 1.52, -0.03), (0.246, 1.434, -0.036),
            (0.254, 1.33, -0.026), (0.262, 1.221, -0.01)] + low
    return np.array([(x * s, y, z) for x, y, z in path])


CARAPACE = np.array([(0.0, 1.598), (0.05, 1.612), (0.1, 1.614), (0.138, 1.596), (0.156, 1.56), (0.16, 1.51), (0.152, 1.46),
                     (0.132, 1.408), (0.1, 1.37), (0.06, 1.343), (0.02, 1.326), (0.0, 1.322)])


def compute(ob):
    P = co(ob); N = vnormals(ob); n = len(P)
    # ---------------- cuts + blood
    cl, cw = cut_lines()
    fi = np.where((P[:, 2] > 0.04) & (P[:, 1] > 1.6) & (P[:, 1] < 2.05))[0]
    D = np.linalg.norm(P[fi, None, :2] - cl[None, :, :], axis=2)
    j = D.argmin(1); dmin = D[np.arange(len(fi)), j]; wloc = cw[j]
    cut = np.zeros(n); cut[fi] = sstep(wloc * 1.05, wloc * 0.75, dmin)
    fresh = np.zeros(n); dry = np.zeros(n)
    dry[fi] = np.exp(-np.clip(dmin - wloc, 0, None) / 0.0042) * 0.95
    fresh[fi] = np.exp(-np.clip(dmin - wloc, 0, None) / 0.0015)
    drips = [(-0.0315, 1.963, 0.05, 0.0028), (0.031, 1.963, 0.085, 0.003), (0.0335, 1.963, 0.03, 0.0019)]
    for x0, Ld, w0 in ((-0.047, 0.055, 0.0034), (-0.022, 0.21, 0.0048), (-0.006, 0.07, 0.0032), (0.009, 0.25, 0.005),
                       (0.024, 0.13, 0.0038), (0.044, 0.04, 0.003)):
        drips.append((x0, lip_y(x0), Ld, w0))
    rng = np.random.default_rng(7)
    ri = np.where((P[:, 2] > -0.02) & (P[:, 1] > 1.55) & (P[:, 1] < 2.0) & (np.abs(P[:, 0]) < 0.1))[0]
    for x0, y0, Ld, w0 in drips:
        y = P[ri, 1]; along = (y0 - y) / Ld; al = np.clip(along, 0, 1); ph = rng.uniform(0, 6.28, 3)
        wob = (0.0045 * np.sin((y0 - y) * 24 + ph[0]) + 0.0018 * np.sin((y0 - y) * 70 + ph[1])) * np.clip((y0 - y) / 0.03, 0, 1)
        width = w0 * (1.0 - 0.5 * al) * (1 + 0.22 * np.sin(al * 17 + ph[2])) + w0 * 0.8 * np.exp(-((along - 1.0) / 0.045) ** 2)
        val = sstep(width, width * 0.5, np.abs(P[ri, 0] - x0 - wob)) * ((along >= -0.03) & (along <= 1.06))
        fresh[ri] = np.maximum(fresh[ri], val * np.clip(1.2 - 1.1 * along, 0, 1)); dry[ri] = np.maximum(dry[ri], val)
    # wiped smear (separate, translucent in the shader)
    smear = np.zeros(n)
    si = np.where((np.abs(P[:, 0]) < 0.09) & (P[:, 1] > 1.85) & (P[:, 1] < 1.965) & (P[:, 2] > 0.03))[0]
    x, y = P[si, 0], P[si, 1]; nz = np.zeros(len(si)); r2 = np.random.default_rng(11)
    for k in range(9):
        a = r2.uniform(0, np.pi); f = 60 * 1.7 ** (k % 4); ph = r2.uniform(0, 6.28)
        nz += np.sin((x * np.cos(a) + y * np.sin(a)) * f + ph) / (1 + k * 0.6)
    blob = np.exp(-((x - 0.016) / 0.058) ** 2 - ((y - 1.905) / 0.021) ** 2) + 0.6 * np.exp(-((x + 0.03) / 0.03) ** 2 - ((y - 1.935) / 0.015) ** 2)
    smear[si] = sstep(0.3, 0.8, blob + nz / 3.0 * 0.3)
    # ---------------- carapace plates
    X, Y = np.abs(P[:, 0]), P[:, 1]
    segs = list(zip(CARAPACE, np.roll(CARAPACE, -1, 0)))
    inside = np.zeros(n, bool); dd = np.full(n, 1e9)
    for a, b in segs:
        cond = ((a[1] > Y) != (b[1] > Y)) & (X + 1e-4 < (b[0] - a[0]) * (Y - a[1]) / (b[1] - a[1] + 1e-12) + a[0]); inside ^= cond
    for a, b in segs[:-1]:
        ab = b - a; t = np.clip(((X - a[0]) * ab[0] + (Y - a[1]) * ab[1]) / (ab @ ab), 0, 1)
        dd = np.minimum(dd, np.hypot(X - (a[0] + t * ab[0]), Y - (a[1] + t * ab[1])))
    cara = inside & (P[:, 2] > 0.02) & (N[:, 2] > 0.05)
    plate_e = np.where(cara, dd, 0.0)
    # ---------------- eel arms + discs
    arm = np.zeros(n); disc = np.zeros(n)
    for s in (1, -1):
        ap = arm_path(s)
        fine = np.concatenate([np.linspace(a, b, 12, endpoint=False) for a, b in zip(ap[:-1], ap[1:])] + [ap[-1:]])
        side = np.where((np.sign(P[:, 0]) == s) & (np.abs(P[:, 0]) > 0.12))[0]
        dist = np.full(len(side), 1e9); tpar = np.zeros(len(side))
        for k in range(len(fine)):
            dk = np.linalg.norm(P[side] - fine[k], axis=1); upd = dk < dist; dist[upd] = dk[upd]; tpar[upd] = k / (len(fine) - 1)
        # the legs are now well clear of the arms, so a tight tube test is safe
        on_arm = (dist < 0.07) & (tpar > 0.06) & ~((np.abs(P[side, 0]) < 0.215) & (P[side, 1] < 1.2) & (dist > 0.05))
        arm[side] = np.maximum(arm[side], on_arm * sstep(0.06, 0.14, tpar))
        end = ap[-1]; axd = nrm(ap[-1] - ap[-2] * 0.7 - ap[-3] * 0.3)
        rel = P[side] - end; h = rel @ axd; rad = np.linalg.norm(rel - np.outer(h, axd), axis=1)
        disc[side] = np.maximum(disc[side], sstep(0.045, 0.036, rad) * (h > -0.03) * (h < 0.03) * (dist < 0.09))
    sole = sstep(0.02, 0.004, P[:, 1])
    return dict(mA=np.stack([cut, fresh, dry, cara.astype(float)], 1),
                mB=np.stack([arm, disc, sole, np.clip(plate_e / 0.05, 0, 1)], 1),
                mC=np.stack([smear, np.zeros(n), np.zeros(n), np.zeros(n)], 1))


def write(ob, attrs):
    for nm, arr in attrs.items():
        a = ob.data.color_attributes.get(nm) or ob.data.color_attributes.new(nm, 'FLOAT_COLOR', 'POINT')
        a.data.foreach_set('color', np.clip(arr, 0, 1).astype(np.float32).ravel())
