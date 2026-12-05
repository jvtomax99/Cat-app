# A baked room, made ready for the app (baked plans, session 2):
#
#   python3 tools/blender/export.py [bedroom|bathroom] [folder with another bake]
#   gltf-transform meshopt models/<room>/<room>-raw.glb dist/assets/models/<room>.glb \
#     --quantize-position 14 --quantize-texcoord 12
#
# (Below for the bedroom; the bathroom the same with its own names: walls
# `wall-west-0` ..., its moving things dropped, the app keeps its own.)
#
# Reads what `bedroom.py bake` saved (bedroom.blend with its second UV set,
# bedroom-light-day.exr and -night.exr) and writes:
# - models/bedroom/bedroom-raw.glb: the room's meshes, joined by material (one
#   draw each), walls kept apart by name (`wall-south-0` ...: bedroom.js hangs
#   each on its panel so it hides with it), and what hangs on a wall named
#   after it (`north_bronze`: three.js drops colons from names). Small things (a knob, a twig) are joined apart,
#   `small_...`, so the House view can leave them out from afar. Materials
#   are names only (bedroom.js makes them from its textures), except the
#   chair's, which keeps its own picture (1024).
# - dist/assets/textures/bedroom-light-day.webp, -night.webp: the light,
#   stored as sRGB of light / scale; the two scales go in the GLB's scene
#   extras (`lightScale`), bedroom.js multiplies them back.
import bpy, bmesh, os, sys
import numpy as np
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ROOM = next((a for a in sys.argv[1:] if a in ('bedroom', 'bathroom')), 'bedroom')
SRC = os.path.abspath(sys.argv[-1]) if len(sys.argv) > 1 and os.path.isdir(sys.argv[-1]) else os.path.join(ROOT, 'models', ROOM)
OUT = os.path.join(ROOT, 'models', ROOM)
TEX = os.path.join(ROOT, 'dist', 'assets', 'textures')
B = __import__('json').load(open(os.path.join(OUT, 'plan.json')))

bpy.ops.wm.open_mainfile(filepath=os.path.join(SRC, ROOM + '.blend'))
scene = bpy.context.scene

# Not shipped: the ceiling (the app has none), the glow behind the doorways
# (the app shows the real rooms), the downlights, the outside picture (the
# app keeps its own in the window), lights and camera.
# (The bathroom's moving things too: the door's leaf, the roll.)
DROP = ('ceiling', 'door-dark', 'bath-dark', 'downlight', 'view', 'roll')
for o in list(bpy.data.objects):
    # (`leaf` is the door's leaf in white; the twigs' leaves stay.)
    door = o.type == 'MESH' and o.name.split('.')[0] == 'leaf' and o.data.materials[0].name == 'white'
    if o.type != 'MESH' or o.name.split('.')[0] in DROP or door: bpy.data.objects.remove(o)

# The chair's material: just its colour picture, at 1024.
for o in bpy.data.objects:
    for m in o.data.materials:
        if m and m.name.startswith('Material_'):
            m.name = 'chair'
for m in bpy.data.materials:
    nt = m.node_tree
    if not nt: continue
    bs = nt.nodes.get('Principled BSDF')
    keep = None
    if m.name == 'chair' and bs and bs.inputs['Base Color'].links:
        keep = bs.inputs['Base Color'].links[0].from_node.image
        if keep.size[0] > 1024: keep.scale(1024, 1024)
    for n in list(nt.nodes):
        if n.type not in ('BSDF_PRINCIPLED', 'OUTPUT_MATERIAL'): nt.nodes.remove(n)
    bs = nt.nodes.get('Principled BSDF')
    bs.inputs['Metallic'].default_value = 0
    if keep:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = keep
        nt.links.new(t.outputs['Color'], bs.inputs['Base Color'])

# Which wall a piece hangs on (it hides with that wall), and small things.
X0, X1, ZN, ZS = B['west'], B['east'], B['north'], B['south']
def tag(o):
    n = o.name.split('.')[0]
    if n.startswith('wall-'): return o.name
    if ROOM == 'bathroom':
        # (The glass's bars, rod and curtains, the mirror and its sconces:
        # the north wall's; the rail and towel, the toilet's roll holder: the east's.)
        if n in ('bars', 'rod', 'curtain') or n.startswith(('mirror', 'sconce')): return 'north'
        if n.startswith(('rail', 'towel', 'roll-')): return 'east'
        if n == 'lining': return 'west'
    if n in ('bars', 'rod', 'curtain'): return 'north'
    if n in ('art', 'art-frame'): return 'east'
    if n in ('mirror', 'mirror-frame'): return 'south'
    if n == 'lining': return 'east' if (o.matrix_world @ Vector(o.bound_box[0])).x > X1 - .1 else 'south'
    r = max((o.matrix_world @ Vector(c) - o.matrix_world @ Vector(o.bound_box[0])).length for c in o.bound_box) / 2
    return 'small' if r < .5 else 'room'

groups = {}
for o in bpy.data.objects:
    baked = 'lightmap' in o.data.uv_layers
    key = (tag(o), o.data.materials[0].name, baked)
    groups.setdefault(key, []).append(o)

for (t, mname, baked), objs in groups.items():
    # (Same UV sets on every piece, in the same order: the picture's, then the light's.)
    for o in objs:
        names = [u.name for u in o.data.uv_layers]
        if 'UVMap' not in names: o.data.uv_layers.new(name='UVMap')
        for u in [u for u in o.data.uv_layers if u.name not in ('UVMap', 'lightmap')]: o.data.uv_layers.remove(u)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = t if t.startswith('wall-') else f'{t}_{mname}' + ('' if baked else '_lit')
    o.data.name = o.name
    uvs = o.data.uv_layers
    if 'lightmap' in uvs and uvs[0].name != 'UVMap':
        # (glTF writes them in order: TEXCOORD_0 the picture's, TEXCOORD_1 the light's.)
        uvs.active = uvs['UVMap']
    uvs.active_index = 0

# The lightmaps: linear light in the EXR; out as sRGB of light / scale.
scales = []
for name in (ROOM + '-light-day', ROOM + '-light-night'):
    im = bpy.data.images.load(os.path.join(SRC, name + '.exr'))
    w, h = im.size
    px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(-1, 4)
    rgb = np.clip(px[:, :3], 0, None)
    lit = rgb.max(1)
    s = float(np.percentile(lit[lit > 1e-4], 99.7))
    scales.append(round(s, 4))
    v = rgb / s
    v = np.where(v <= .0031308, v * 12.92, 1.055 * np.power(np.clip(v, 0, 1), 1 / 2.4) - .055)
    out = bpy.data.images.new(name, w, h)
    o = np.ones((w * h, 4), np.float32); o[:, :3] = np.clip(v, 0, 1)
    out.pixels.foreach_set(o.ravel())
    out.filepath_raw = os.path.join(TEX, name + '.webp'); out.file_format = 'WEBP'
    out.save(quality=88)
    print('lightmap', name, w, 'scale', s)
scene['lightScale'] = scales

tris = 0
for o in bpy.data.objects:
    o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)
print('meshes', len(bpy.data.objects), 'triangles', tris)
for o in sorted(bpy.data.objects, key=lambda o: o.name): print(' ', o.name, len(o.data.polygons))

bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, ROOM + '-raw.glb'), export_format='GLB',
    export_texcoords=True, export_normals=True, export_materials='EXPORT',
    export_image_format='WEBP', export_extras=True, export_apply=True,
    export_cameras=False, export_lights=False, export_yup=True)
print('wrote', os.path.join(OUT, ROOM + '-raw.glb'))
