"""Partygoer skin material for the high mesh (Cycles). Everything it computes is later baked to textures.

Reads the colour attributes written by pg_masks: mA (cut, fresh, dry, carapace), mB (arm, disc, sole, plate distance),
mC (smear). Object space is Blender's (z up)."""
import bpy


def srgb(h):
    c = [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]
    return tuple([x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1.0])


def build(name='pg_skin_hi'):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear(); L = nt.links.new
    X = [-2600]

    def N_(t, **kw):
        n = nt.nodes.new(t)
        for k, v in kw.items(): setattr(n, k, v)
        return n

    def inp(n, k, v): n.inputs[k].default_value = v

    def link_or_set(sock, v):
        if isinstance(v, (int, float)): sock.default_value = v
        elif isinstance(v, tuple): sock.default_value = v
        else: L(v, sock)

    def math(op, a, b=None, clamp=False):
        n = N_('ShaderNodeMath', operation=op, use_clamp=clamp)
        link_or_set(n.inputs[0], a)
        if b is not None: link_or_set(n.inputs[1], b)
        return n.outputs[0]

    def mix(fac, a, b, blend='MIX'):
        n = N_('ShaderNodeMix', data_type='RGBA', blend_type=blend)
        link_or_set(n.inputs['Factor'], fac); link_or_set(n.inputs[6], a); link_or_set(n.inputs[7], b)
        return n.outputs[2]

    def mixf(fac, a, b):
        n = N_('ShaderNodeMix', data_type='FLOAT')
        link_or_set(n.inputs[0], fac); link_or_set(n.inputs[2], a); link_or_set(n.inputs[3], b)
        return n.outputs[0]

    def sep(c):
        n = N_('ShaderNodeSeparateColor'); L(c, n.inputs[0]); return n.outputs

    def rng(v, a, b, c=0.0, d=1.0):
        n = N_('ShaderNodeMapRange'); link_or_set(n.inputs['Value'], v)
        inp(n, 'From Min', a); inp(n, 'From Max', b); inp(n, 'To Min', c); inp(n, 'To Max', d); return n.outputs[0]

    tc = N_('ShaderNodeTexCoord'); P = tc.outputs['Object']
    geo = N_('ShaderNodeNewGeometry')
    xyz = N_('ShaderNodeSeparateXYZ'); L(P, xyz.inputs[0]); Z = xyz.outputs['Z']
    nrmz = N_('ShaderNodeSeparateXYZ'); L(geo.outputs['Normal'], nrmz.inputs[0]); NZ = nrmz.outputs['Z']

    def noise(scale, detail=4, rough=0.55, dist=0.0, vec=None):
        n = N_('ShaderNodeTexNoise'); inp(n, 'Scale', scale); inp(n, 'Detail', detail); inp(n, 'Roughness', rough); inp(n, 'Distortion', dist)
        L(vec or P, n.inputs['Vector']); return n.outputs['Fac']

    def voro(scale, feat='F1', vec=None):
        n = N_('ShaderNodeTexVoronoi', feature=feat); inp(n, 'Scale', scale); L(vec or P, n.inputs['Vector']); return n.outputs['Distance']

    aA = N_('ShaderNodeAttribute', attribute_name='mA'); aB = N_('ShaderNodeAttribute', attribute_name='mB'); aC = N_('ShaderNodeAttribute', attribute_name='mC')
    cut, fresh, dry = sep(aA.outputs['Color'])[:3]; cara = aA.outputs['Alpha']
    arm, disc, sole = sep(aB.outputs['Color'])[:3]; pe = aB.outputs['Alpha']
    smear = sep(aC.outputs['Color'])[0]

    # ---------------------------------------------------------------- skin
    big = noise(2.2, 5, 0.6); mid = noise(9, 6, 0.6, 0.4)
    mott = rng(math('ADD', big, math('MULTIPLY', mid, 0.7)), 0.55, 1.2)
    skin = mix(mott, srgb(0xE7A814), srgb(0xC98608))
    pale = rng(noise(4.5, 3, 0.5), 0.55, 0.78)
    skin = mix(math('MULTIPLY', pale, 0.3), skin, srgb(0xEDC255))
    # leather grain: a fine wrinkle-cell network, pores, and longer creases
    cells = voro(360, 'DISTANCE_TO_EDGE'); grain = rng(cells, 0.0, 0.09)
    pores = rng(voro(1300, 'F1'), 0.0, 0.35)
    creaseN = noise(34, 3, 0.5, 1.6); crease = rng(math('ABSOLUTE', math('SUBTRACT', creaseN, 0.5)), 0.0, 0.028)
    skin = mix(math('MULTIPLY', math('SUBTRACT', 1, grain), 0.16), skin, srgb(0x9A6006))
    # eel arms: deeper colour, dorsal mottling, faint veins under the thin skin
    armc = mix(rng(noise(15, 4, 0.6, 0.6), 0.45, 0.72), srgb(0xEDAA12), srgb(0xB06E08))
    veins = rng(voro(55, 'DISTANCE_TO_EDGE', vec=None), 0.0, 0.012, 1, 0)
    vmask = math('MULTIPLY', veins, rng(noise(6, 2, 0.5), 0.45, 0.65))
    armc = mix(math('MULTIPLY', vmask, 0.35), armc, srgb(0x9A4A1A))
    skin = mix(arm, skin, armc)
    # chest carapace: amber chitin, concentric growth lines, a paler worn rim
    gl = math('SINE', math('MULTIPLY', pe, 6.2832 * 0.05 / 0.0042))
    glines = rng(gl, 0.7, 1.0)
    cmot = rng(noise(28, 5, 0.6, 0.3), 0.35, 0.7)
    carc = mix(cmot, srgb(0xC9820C), srgb(0x9C5C08))
    carc = mix(math('MULTIPLY', glines, 0.55), carc, srgb(0x6A3A06))
    carc = mix(rng(pe, 0.0, 0.07, 1, 0), carc, srgb(0xE9BE58))
    skin = mix(cara, skin, carc)
    # lamprey disc: wet pink-red flesh
    flesh = mix(rng(noise(60, 4, 0.6), 0.4, 0.7), srgb(0xB04446), srgb(0x641820))
    skin = mix(disc, skin, flesh)
    # carved wounds and blood
    raw = mix(rng(noise(220, 3, 0.5), 0.4, 0.7), srgb(0x560B0D), srgb(0x922016))
    skin = mix(cut, skin, raw)
    edge_n = noise(70, 4, 0.6, 0.5)
    dryf = rng(math('ADD', dry, math('MULTIPLY', math('SUBTRACT', edge_n, 0.5), 0.6)), 0.35, 0.55)
    dryc = mix(rng(noise(90, 3, 0.6), 0.3, 0.8), srgb(0x3A0A06), srgb(0x561307))
    skin = mix(dryf, skin, dryc)
    fresf = rng(math('ADD', fresh, math('MULTIPLY', math('SUBTRACT', edge_n, 0.5), 0.4)), 0.45, 0.6)
    skin = mix(fresf, skin, srgb(0x5A0606))
    mp = N_('ShaderNodeMapping'); L(P, mp.inputs['Vector']); mp.inputs['Rotation'].default_value = (0.35, 0, 0); mp.inputs['Scale'].default_value = (1, 1, 14)
    st = rng(noise(28, 6, vec=mp.outputs[0]), 0.2, 0.6)
    skin = mix(math('MULTIPLY', math('MULTIPLY', smear, st), 1.0), skin, srgb(0x5C0F0A), 'MULTIPLY')
    # grime: carpet dirt rising from the floor, heaviest in creases; soles almost black-brown
    gnoise = rng(noise(18, 5, 0.65, 0.8), 0.35, 0.75)
    grime_h = rng(Z, 0.55, 0.0)
    ao = N_('ShaderNodeAmbientOcclusion', only_local=True, samples=16); inp(ao, 'Distance', 0.04)
    cav = math('MULTIPLY', math('SUBTRACT', 1, ao.outputs['AO']), 1.5, clamp=True)
    grime = math('MULTIPLY', grime_h, math('ADD', math('MULTIPLY', gnoise, 0.55), math('MULTIPLY', cav, 0.6)), clamp=True)
    skin = mix(math('MULTIPLY', grime, 0.55), skin, srgb(0x6A5534))
    skin = mix(math('MULTIPLY', sole, 0.85), skin, srgb(0x3A2A14))
    # crease darkening (warm), and a light dust on up-facing surfaces
    skin = mix(math('MULTIPLY', cav, 0.7), skin, srgb(0x7A4205))
    dust = math('MULTIPLY', rng(NZ, 0.55, 0.95), rng(noise(40, 4, 0.6), 0.45, 0.8))
    skin = mix(math('MULTIPLY', dust, 0.18), skin, srgb(0xC9B890))
    # ---------------------------------------------------------------- roughness
    rough = mixf(arm, 0.52, 0.34)
    sheen = rng(noise(7, 3, 0.5), 0.35, 0.7, -0.08, 0.08)
    rough = math('ADD', rough, sheen)
    rough = math('ADD', rough, math('MULTIPLY', math('SUBTRACT', grain, 0.5), 0.12))
    rough = mixf(cara, rough, math('ADD', 0.26, math('MULTIPLY', glines, 0.12)))
    rough = mixf(disc, rough, 0.14); rough = mixf(cut, rough, 0.16)
    rough = mixf(dryf, rough, 0.6); rough = mixf(fresf, rough, 0.08)
    rough = mixf(math('MULTIPLY', grime, 0.6), rough, 0.8)
    rough = math('MAXIMUM', rough, 0.06)
    # ---------------------------------------------------------------- height (bump; also baked)
    h = math('MULTIPLY', grain, 0.35)
    h = math('ADD', h, math('MULTIPLY', pores, 0.12))
    h = math('SUBTRACT', h, math('MULTIPLY', crease, 0.5))
    h = mixf(arm, h, math('MULTIPLY', rng(noise(260, 2, 0.5), 0.3, 0.7), 0.15))
    h = mixf(cara, h, math('ADD', math('MULTIPLY', glines, -0.55), math('MULTIPLY', rng(voro(900, 'F1'), 0, 0.4), 0.1)))
    h = math('ADD', h, math('MULTIPLY', dryf, math('MULTIPLY', noise(400, 3, 0.6), 0.6)))
    bump = N_('ShaderNodeBump'); inp(bump, 'Strength', 0.4); inp(bump, 'Distance', 0.0012); L(h, bump.inputs['Height'])
    b = N_('ShaderNodeBsdfPrincipled')
    L(skin, b.inputs['Base Color']); L(rough, b.inputs['Roughness']); L(bump.outputs['Normal'], b.inputs['Normal'])
    L(mixf(arm, 0.15, 0.35), b.inputs['Subsurface Weight'])
    inp(b, 'Subsurface Radius', (0.9, 0.5, 0.12)); inp(b, 'Subsurface Scale', 0.012)
    out = N_('ShaderNodeOutputMaterial'); out.name = 'OUT'; L(b.outputs[0], out.inputs['Surface'])
    # named taps for baking
    for nm, sock in (('TAP_COL', skin), ('TAP_ROUGH', rough), ('TAP_H', h)):
        e = N_('ShaderNodeEmission'); e.name = nm; L(sock, e.inputs['Color'] if nm == 'TAP_COL' else e.inputs['Strength'])
        if nm != 'TAP_COL':
            cv = N_('ShaderNodeCombineColor'); cv.name = nm + '_C'
            for i in range(3): L(sock, cv.inputs[i])
            L(cv.outputs[0], e.inputs['Color']); e.inputs['Strength'].default_value = 1.0
            for lk in list(e.inputs['Strength'].links): nt.links.remove(lk)
    return m
