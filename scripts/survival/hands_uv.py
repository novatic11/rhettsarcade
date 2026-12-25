# Used by hands.mjs: reduces each sculpted hand and unwraps it. Run by Blender in the background.
import bpy, sys, json, math, os
folder, target = sys.argv[sys.argv.index('--') + 1:][:2]
for i in range(2):
    src = json.load(open(os.path.join(folder, f'{i}.json')))
    me = bpy.data.meshes.new('hand'); me.from_pydata(src['v'], [], src['q']); me.validate()
    ob = bpy.data.objects.new('hand', me); bpy.context.collection.objects.link(ob)
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    ob.scale = (100, 100, 100); bpy.ops.object.transform_apply(scale=True)
    m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = int(target) / (len(me.polygons) * 2); m.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier='d')
    # Shrink the forearm while unwrapping, so the hand itself gets most of the texture.
    me = ob.data; W = [c * 100 for c in src['w']]; A = src['arm']; keep = [v.co.copy() for v in me.vertices]
    for v in me.vertices:
        d = [v.co[k] - W[k] for k in range(3)]; t = max(0, min(1, (sum(d[k] * A[k] for k in range(3)) - 1.5) / 5)); s = 1 - .68 * t * t * (3 - 2 * t)
        v.co = [W[k] + d[k] * s for k in range(3)]
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=.006, area_weight=.3)
    bpy.ops.object.mode_set(mode='OBJECT')
    me = ob.data
    for v, c in zip(me.vertices, keep): v.co = c
    uv = me.uv_layers.active.data
    out = {'v': [[c / 100 for c in v.co] for v in me.vertices], 't': [list(p.vertices) for p in me.polygons], 'uv': [[list(uv[l].uv) for l in p.loop_indices] for p in me.polygons]}
    json.dump(out, open(os.path.join(folder, f'{i}.out.json'), 'w')); print('hand', i, len(out['v']), 'points', len(out['t']), 'faces')
