# The bedroom, built in Blender from the app's floor plan, its light worked
# out ("baked") twice: an afternoon sun and the lamps at night.
#
#   node tools/blender/plan-json.mjs > models/bedroom/plan.json
#   python3 tools/blender/bedroom.py [stills] [bake] [--fast]
#
# stills: renders day and night pictures at the reference picture's angle
#   (docs/house/reference-bedroom.jpg) into qa-out/bedroom-blender/.
# bake: bakes the light (no colour) of every fixed piece into one shared
#   lightmap, day and night, into models/bedroom/ (not served yet: the app
#   loads it in session 2, docs/bedroom-baked-plan.md).
# Always saves models/bedroom/bedroom.blend to look at in Blender.
#
# Frames: the app's hall frame is x east, y up, z south (the bedroom runs
# z -.45 to -16.45); Blender is z up, so a hall point (x, y, z) is Blender
# (x, -z, y). Heights are above the bedroom's floor; the hall adds its own.
import bpy, bmesh, json, math, os, sys
from math import pi, sin, cos
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
TEX = os.path.join(ROOT, 'dist', 'assets', 'textures')
SRC = os.path.join(ROOT, 'models', 'bedroom', 'src')
OUT = os.path.join(ROOT, 'models', 'bedroom')
QA = os.path.join(ROOT, 'qa-out', 'bedroom-blender')
ARGS = sys.argv[1:]
FAST = '--fast' in ARGS
B = json.load(open(os.path.join(OUT, 'plan.json')))

def P(x, y, z): return Vector((x, -z, y))

# ---------------------------------------------------------------- scene
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
col = scene.collection

# ---------------------------------------------------------------- materials
def img(name, color=True):
    path = name if os.path.isabs(name) else os.path.join(TEX, name + '.webp')
    im = bpy.data.images.load(path, check_existing=True)
    if not color: im.colorspace_settings.name = 'Non-Color'
    return im

def mat(name, color=(1, 1, 1), tex=None, normal=None, rough=.8, metal=0., tint=None, bump=.5, emit=None, emit_strength=0., sheen=0.):
    """A Principled material; `tex` an image under dist/assets/textures, on
    the first UV set (laid out in world units, so one image tile per `tile`)."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; bs = nt.nodes['Principled BSDF']
    bs.inputs['Roughness'].default_value = rough
    bs.inputs['Metallic'].default_value = metal
    if sheen: bs.inputs['Sheen Weight'].default_value = sheen
    uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'UVMap'
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = img(tex)
        nt.links.new(uv.outputs['UV'], t.inputs['Vector'])
        if tint:
            mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
            mix.inputs['Factor'].default_value = 1
            nt.links.new(t.outputs['Color'], mix.inputs['A']); mix.inputs['B'].default_value = (*tint, 1)
            nt.links.new(mix.outputs['Result'], bs.inputs['Base Color'])
        else: nt.links.new(t.outputs['Color'], bs.inputs['Base Color'])
    else: bs.inputs['Base Color'].default_value = (*color, 1)
    if normal:
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = img(normal, False)
        nt.links.new(uv.outputs['UV'], n.inputs['Vector'])
        nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = bump
        nt.links.new(n.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], bs.inputs['Normal'])
    if emit:
        if isinstance(emit, str):
            e = nt.nodes.new('ShaderNodeTexImage'); e.image = img(emit)
            nt.links.new(uv.outputs['UV'], e.inputs['Vector'])
            nt.links.new(e.outputs['Color'], bs.inputs['Emission Color'])
            nt.links.new(e.outputs['Color'], bs.inputs['Base Color'])
        else: bs.inputs['Emission Color'].default_value = (*emit, 1)
        bs.inputs['Emission Strength'].default_value = emit_strength
    return m

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)

# (Tile sizes in plan units, as bedroom.js: one plaster tile every 7, oak
# planks 4, fabric about 1.)
M = {
    'wall': (mat('wall', tex='plaster-cream', normal='plaster-cream-normal', tint=srgb('#ebe2d6'), rough=.95, bump=.25), 7),
    'ceiling': (mat('ceiling', color=srgb('#efe8dd'), rough=.95), 7),
    'oak': (mat('oak', tex='oak-bleached', tint=srgb('#ddcdb6'), rough=.55), 4),
    'paint': (mat('paint', color=srgb('#e4dccd'), rough=.55), 2),
    'walnut': (mat('walnut', tex='walnut', tint=srgb('#8d7c6c'), rough=.42), 2.5),
    'duvet': (mat('duvet', tex='linen-cream', normal='linen-cream-normal', rough=1, bump=.35, sheen=.3), 1.1),
    'sheet': (mat('sheet', tex='linen-cream', normal='linen-cream-normal', tint=srgb('#fffdf8'), rough=1, bump=.25, sheen=.3), 1.1),
    'head': (mat('boucle', tex='boucle-cream', normal='boucle-cream-normal', rough=1, bump=.9, sheen=.5), 1.4),
    'throw': (mat('throw', tex='linen-cream', normal='linen-cream-normal', tint=srgb('#9eab9a'), rough=1, bump=.6, sheen=.4), .7),
    'seat': (mat('oatmeal', tex='linen-cream', normal='linen-cream-normal', tint=srgb('#e6dac6'), rough=1, bump=.5, sheen=.3), 1.1),
    'curtain': (mat('curtain', tex='linen-cream', normal='linen-cream-normal', tint=srgb('#fffaf1'), rough=1, bump=.3, sheen=.3), 1.6),
    'rug': (mat('rug', tex='wool-rug', normal='wool-rug-normal', tint=srgb('#ded1bc'), rough=1, bump=1), 1.5),
    'leather': (mat('leather', tex='leather-cognac', normal='leather-cognac-normal', rough=.45, bump=.5), 1.2),
    'stone': (mat('stone', color=srgb('#ddd3c2'), rough=.8), 1),
    'alabaster': (mat('alabaster', color=srgb('#efe3cf'), rough=.35), 1),
    'bronze': (mat('bronze', color=srgb('#3b2f27'), rough=.45, metal=.6), 1),
    'brass': (mat('brass', color=srgb('#b08d57'), rough=.3, metal=1), 1),
    'shade': (mat('shade', tex='linen-cream', tint=srgb('#f4ead8'), rough=1, emit=srgb('#ffcf8a')), 1),
    'white': (mat('white', color=srgb('#f2ede4'), rough=.5), 2),
    'mirror': (mat('mirror', color=(.8, .8, .8), rough=.03, metal=1), 1),
    'art': (mat('art', tex=os.path.join(SRC, 'painting.webp'), rough=.95), 0),
    'view': (mat('view', tex=os.path.join(SRC, 'window-view.webp'), emit=os.path.join(SRC, 'window-view.webp'), emit_strength=1.), 0),
    'leaf': (mat('leaf', color=srgb('#5d6b45'), rough=.6), 1),
    'pot': (mat('pot', color=srgb('#b9a993'), rough=.85), 1),
    'beyond': (mat('beyond', color=(0, 0, 0), emit=srgb('#a08d74'), emit_strength=.12), 0),
    'glow': (mat('glow', color=(1, 1, 1), emit=srgb('#fff1dc'), emit_strength=0), 1),
}
# The ceiling's little round downlights, lit at night only.
DOWN = M['glow'][0]

# ---------------------------------------------------------------- building
OBJS = []  # (object, material key), for UVs and the bake

def link(o, key, bake=True):
    col.objects.link(o); o.data.materials.append(M[key][0])
    OBJS.append((o, key, bake)); return o

def mesh_from(bm, name):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return bpy.data.objects.new(name, me)

def box(name, key, x0, x1, y0, y1, z0, z1, bevel=0., segs=3, sub=0, bake=True):
    """A box between two corners in the hall frame; rounded edges with
    `bevel` (in plan units) and, for soft things, subdivided."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    o = mesh_from(bm, name)
    c = P((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    o.location = c; o.scale = (abs(x1 - x0), abs(z1 - z0), abs(y1 - y0))
    link(o, key, bake)
    apply_scale(o)
    if bevel:
        b = o.modifiers.new('bevel', 'BEVEL'); b.width = bevel; b.segments = segs; b.limit_method = 'NONE'
        b.harden_normals = False
    if sub:
        s = o.modifiers.new('sub', 'SUBSURF'); s.levels = s.render_levels = sub
    if bevel or sub: smooth(o)
    return o

def apply_scale(o):
    me = o.data
    for v in me.vertices: v.co = Vector((v.co.x * o.scale.x, v.co.y * o.scale.y, v.co.z * o.scale.z))
    o.scale = (1, 1, 1)

def smooth(o):
    for p in o.data.polygons: p.use_smooth = True

def cyl(name, key, x, y, z, r, h, r2=None, verts=32, cap=True, bake=True, rx=0, rz=0):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=cap, cap_tris=False, segments=verts, radius1=r, radius2=r if r2 is None else r2, depth=h)
    o = mesh_from(bm, name); o.location = P(x, y, z); o.rotation_euler = (rx, 0, rz)
    link(o, key, bake); smooth(o); return o

def sphere(name, key, x, y, z, r, sy=1., bake=True, segs=32):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=segs // 2, radius=r)
    o = mesh_from(bm, name); o.location = P(x, y, z); o.scale = (1, 1, sy)
    link(o, key, bake); smooth(o); apply_scale(o); return o

def plane(name, key, w, h, center, normal, bake=True, sub=(1, 1)):
    """An upright panel (or floor-like when normal is up), w wide by h high."""
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=sub[0], y_segments=sub[1], size=.5)
    for v in bm.verts: v.co.x *= w; v.co.y *= h
    o = mesh_from(bm, name); o.location = center
    n = Vector(normal)
    o.rotation_euler = n.to_track_quat('Z', 'Y').to_euler()
    link(o, key, bake); return o

T = B['wallH']; W = B['window']; D = B['door']; BD = B['bathDoor']
w0, w1 = W['x'] - W['w'] / 2, W['x'] + W['w'] / 2
d0, d1 = D['x'] - D['w'] / 2, D['x'] + D['w'] / 2
b0, b1 = BD['z'] - BD['w'] / 2, BD['z'] + BD['w'] / 2
X0, X1, ZN, ZS = B['west'], B['east'], B['north'], B['south']
mx, mz = (X0 + X1) / 2, (ZN + ZS) / 2
TH = .3  # the walls' thickness, outward, so light can't leak at the seams

# Floor, ceiling (for the bounce light; the app leaves it out).
box('floor', 'oak', X0 - TH, X1 + TH, -.3, 0, ZN - TH, ZS + TH)
box('ceiling', 'ceiling', X0 - TH, X1 + TH, T, T + .3, ZN - TH, ZS + TH)
# Walls, as named panels matching bedroom.js (south/north/west/east).
def wall(name, x0, x1, y0, y1, z0, z1): return box(name, 'wall', x0, x1, y0, y1, z0, z1)
wall('wall-south-0', X0 - TH, d0, 0, T, ZS, ZS + TH)
wall('wall-south-1', d0, d1, D['h'], T, ZS, ZS + TH)
wall('wall-south-2', d1, X1 + TH, 0, T, ZS, ZS + TH)
wall('wall-north-0', X0 - TH, w0, 0, T, ZN - TH, ZN)
wall('wall-north-1', w0, w1, 0, W['sill'], ZN - TH, ZN)
wall('wall-north-2', w0, w1, W['sill'] + W['h'], T, ZN - TH, ZN)
wall('wall-north-3', w1, X1 + TH, 0, T, ZN - TH, ZN)
wall('wall-west', X0 - TH, X0, 0, T, ZN, ZS)
wall('wall-east-0', X1, X1 + TH, 0, T, ZN, b0)
wall('wall-east-1', X1, X1 + TH, BD['h'], T, b0, b1)
wall('wall-east-2', X1, X1 + TH, 0, T, b1, ZS)
# (Behind the doorways: a dim plain glow, the next room, so no daylight
# pours in from outside and the opening isn't a black hole.)
box('door-dark', 'beyond', d0, d1, 0, D['h'], ZS + TH, ZS + TH + .05, bake=False)
box('bath-dark', 'beyond', X1 + TH, X1 + TH + .05, 0, BD['h'], b0, b1, bake=False)
# Skirting and the doorways' white linings.
for args in [(X0, d0, ZS - .04, ZS), (d1, X1, ZS - .04, ZS), (X0, X1, ZN, ZN + .04)]:
    box('skirt', 'paint', args[0], args[1], 0, .16, args[2], args[3])
box('skirt', 'paint', X0, X0 + .04, 0, .16, ZN, ZS); box('skirt', 'paint', X1 - .04, X1, 0, .16, ZN, b0); box('skirt', 'paint', X1 - .04, X1, 0, .16, b1, ZS)
for x in (d0 - .08, d1): box('lining', 'white', x, x + .08, 0, D['h'], ZS - .02, ZS + TH)
box('lining', 'white', d0 - .08, d1 + .08, D['h'], D['h'] + .1, ZS - .02, ZS + TH)
for z in (b0 - .08, b1): box('lining', 'white', X1 - .02, X1 + TH, 0, BD['h'], z, z + .08)
box('lining', 'white', X1 - .02, X1 + TH, BD['h'], BD['h'] + .1, b0 - .08, b1 + .08)
# Downlights: four little discs in the ceiling.
for x, z in [(-3.5, -4.5), (3.5, -4.5), (-3.5, -12), (3.5, -12)]:
    cyl('downlight', 'glow', x, T - .01, z, .16, .02, bake=False)

# The window: the view (an outside picture, lit by itself), slim bronze bars,
# a deep reveal; linen curtains on a bronze rod.
vw = plane('view', 'view', W['w'] + 3, W['h'] + 3, P(W['x'], W['sill'] + W['h'] / 2, ZN - TH - 2.5), (0, -1, 0), bake=False)
# (It casts no shadow, so the sun comes through it.)
vw.visible_shadow = False
for x in [-W['w'] / 2, -W['w'] / 4, 0, W['w'] / 4, W['w'] / 2]:
    box('bars', 'bronze', W['x'] + x - .04, W['x'] + x + .04, W['sill'], W['sill'] + W['h'], ZN - .12, ZN)
for y in [W['sill'], W['sill'] + W['h'] * .5, W['sill'] + W['h']]:
    box('bars', 'bronze', w0 - .04, w1 + .04, y - .04, y + .04, ZN - .12, ZN)
rodY = T - .55
cyl('rod', 'bronze', W['x'], rodY, ZN + .32, .045, W['w'] + 4.2, verts=12, rz=0, rx=0).rotation_euler = (0, pi / 2, 0)
def curtain(cx):
    w, h, n = 1.25, rodY - .06, 48
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=n, y_segments=8, size=.5)
    for v in bm.verts:
        u = v.co.x * w; t = v.co.y + .5  # 0 at the hem, 1 at the rod
        v.co.x = u; v.co.z = v.co.y * h
        v.co.y = sin(u * 15.1) * .09 * (1 - .3 * t) + sin(u * 4.3 + 1) * .03
    o = mesh_from(bm, 'curtain'); o.location = P(cx, .06 + h / 2, ZN + .32)
    link(o, 'curtain'); smooth(o)
    s = o.modifiers.new('solid', 'SOLIDIFY'); s.thickness = .02
for s in (-1, 1): curtain(W['x'] + s * 4.2)

# The bed: low walnut platform, tall rounded boucle headboard, mattress,
# a duvet draped by a cloth simulation, pillows, a sage throw.
Bd = B['bed']; bz0, bz1 = Bd['z0'], Bd['z1']; bmz = (bz0 + bz1) / 2
box('bed-frame', 'walnut', Bd['x0'] - .12, Bd['x1'] - .2, .28, .95, bz0 - .12, bz1 + .12, bevel=.06)
box('bed-plinth', 'walnut', Bd['x0'] + .25, Bd['x1'] - .4, 0, .28, bz0 + .25, bz1 - .25)
def slab(name, key, x0, x1, z0, z1, h, rad, bevel=.12, n=10):
    """An upright slab against the east wall, its top corners rounded by
    `rad` (the headboard's shape), soft edges."""
    pts = [(z0, 0), (z1, 0)]
    for cz, a0 in ((z1 - rad, 0), (z0 + rad, pi / 2)):
        for i in range(n + 1):
            a = a0 + (pi / 2) * i / n; pts.append((cz + cos(a) * rad, h - rad + sin(a) * rad))
    bm = bmesh.new(); vs = [bm.verts.new(P(x0, y, z)) for z, y in pts]
    f = bm.faces.new(vs); bmesh.ops.recalc_face_normals(bm, faces=[f])
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, verts=[v for v in ext['geom'] if isinstance(v, bmesh.types.BMVert)], vec=Vector((x1 - x0, 0, 0)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = mesh_from(bm, name); link(o, key); smooth(o)
    b = o.modifiers.new('bevel', 'BEVEL'); b.width = bevel; b.segments = 6; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(40)
    o.modifiers.new('wn', 'WEIGHTED_NORMAL')
    return o
slab('headboard', 'head', X1 - .5, X1 - .02, bz0 - .4, bz1 + .4, 3.9, 1.1, bevel=.18)

def pillow(name, key, x, y, z, w, h, t, tilt):
    """A pillow: full in the middle, thin at its seams, leaning back."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=8, use_grid_fill=True)
    for v in bm.verts:
        u, q = v.co.y * 2, v.co.z * 2  # -1..1 across width and height
        puff = (1 - .75 * u ** 4) * (1 - .75 * q ** 4)
        v.co = Vector((v.co.x * t * puff, v.co.y * w * (1 - .06 * q * q), v.co.z * h * (1 - .08 * u * u)))
    o = mesh_from(bm, name); o.location = P(x, y, z); o.rotation_euler = (0, -tilt, 0)
    link(o, key); smooth(o)
    sb = o.modifiers.new('sub', 'SUBSURF'); sb.levels = sb.render_levels = 1
    return o
mattress = box('mattress', 'sheet', Bd['x0'] + .05, Bd['x1'] - .5, .95, 1.5, bz0 + .02, bz1 - .02, bevel=.12, segs=4)
pillows = [(6.25, 2.15, bmz - 1.25, 1, 'sheet'), (6.25, 2.15, bmz + 1.25, 1, 'sheet'), (5.85, 1.95, bmz - 1.1, .85, 'seat'), (5.85, 1.95, bmz + 1.1, .85, 'seat')]
for x, y, z, s, k in pillows:
    pillow('pillow', k, x, y, z, 2.15 * s, 1.05 * s, .5 * s, .35)

def drape(name, key, x0, x1, z0, z1, y, colliders, frames, res=.12, thick=.04, pin=None):
    """A cloth, laid flat at height y over the box x0..x1, z0..z1, falls on
    the colliders for `frames` frames; the result is kept as a plain mesh."""
    nx, nz = max(2, int((x1 - x0) / res)), max(2, int((z1 - z0) / res))
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=nx, y_segments=nz, size=.5)
    for v in bm.verts: v.co.x *= (x1 - x0); v.co.y *= (z1 - z0)
    o = mesh_from(bm, name); o.location = P((x0 + x1) / 2, y, (z0 + z1) / 2)
    col.objects.link(o); o.data.materials.append(M[key][0])
    cl = o.modifiers.new('cloth', 'CLOTH'); st = cl.settings
    st.quality = 6; st.mass = .3; st.tension_stiffness = 15; st.compression_stiffness = 15; st.bending_stiffness = 2
    st.air_damping = 1
    cl.collision_settings.distance_min = .015; cl.collision_settings.use_self_collision = False
    cl.point_cache.frame_end = frames
    for c in colliders:
        if not any(m.type == 'COLLISION' for m in c.modifiers):
            cm = c.modifiers.new('col', 'COLLISION'); c.collision.thickness_outer = .02; c.collision.cloth_friction = 8
    for f in range(1, frames + 1): scene.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    loc = o.location.copy(); bpy.data.objects.remove(o)
    out = bpy.data.objects.new(name, me); out.location = loc
    link(out, key); smooth(out)
    s = out.modifiers.new('solid', 'SOLIDIFY'); s.thickness = thick; s.offset = 1
    return out

FR = 25 if FAST else 45
frame = [o for o, k, _ in OBJS if o.name.startswith(('bed-frame', 'mattress', 'pillow'))]
# (The duvet over the foot two thirds, hanging down the sides and the foot.)
# (It hangs about half a metre: down the frame's sides, not out over her
# floor or the bench; the plan keeps her .65 from the bed.)
duvet = drape('duvet', 'duvet', Bd['x0'] - .15, Bd['x0'] + 3.0, bz0 - .55, bz1 + .55, 1.75, frame, FR)
throw = drape('throw', 'throw', Bd['x0'] + .2, Bd['x0'] + 1.6, bz0 - .6, bz1 + .6, 2.0, frame + [duvet], FR, res=.1, thick=.03)
for c in frame + [duvet]:
    for m in [m for m in c.modifiers if m.type == 'COLLISION']: c.modifiers.remove(m)

# The bench at the foot: a walnut slab arched over two broad ends, a cushion.
Bn = B['bench']
box('bench', 'walnut', Bn['x0'], Bn['x1'], .78, 1.0, Bn['z0'], Bn['z1'], bevel=.1, segs=5)
for z in (Bn['z0'], Bn['z1'] - .42): box('bench-end', 'walnut', Bn['x0'], Bn['x1'], 0, .85, z, z + .42, bevel=.12, segs=5)
box('bench-cushion', 'head', Bn['x0'] + .03, Bn['x1'] - .03, 1.0, Bn['top'], Bn['z0'] + .05, Bn['z1'] - .05, bevel=.1, segs=5, sub=1)

# Bedside tables, a lamp on each: brass stick (by the door side), alabaster
# urn (by the window side); linen shades; a little bowl and books.
LAMPS = []
for i, (z0, z1) in enumerate(B['tables']):
    tx, tz, tt = (B['tableX'] + X1) / 2, (z0 + z1) / 2, B['tableTop']
    box('table-top', 'walnut', B['tableX'] - .04, X1 - .05, tt - .1, tt, z0 - .04, z1 + .04, bevel=.03)
    box('table', 'walnut', B['tableX'] + .03, X1 - .1, .3, tt - .1, z0 + .03, z1 - .03, bevel=.02)
    for z in (z0 + .1, z1 - .1): box('table-leg', 'walnut', B['tableX'] + .1, B['tableX'] + .2, 0, .3, z - .05, z + .05)
    box('pull', 'brass', B['tableX'] - .04, B['tableX'] + .02, .9, 1.2, tz - .03, tz + .03)
    if i:
        sphere('lamp-base', 'alabaster', tx, tt + .32, tz, .27, sy=1.2)
        cyl('lamp-neck', 'brass', tx, tt + .66, tz, .05, .14)
    else:
        cyl('lamp-foot', 'brass', tx, tt + .025, tz, .17, .05)
        cyl('lamp-stem', 'brass', tx, tt + .35, tz, .035, .62, verts=12)
        sphere('lamp-knob', 'brass', tx, tt + .3, tz, .07)
    sh = cyl('lamp-shade', 'shade', tx, tt + .9, tz, .34, .46, r2=.24, cap=False)
    sh.modifiers.new('solid', 'SOLIDIFY').thickness = .015
    LAMPS.append(P(tx, tt + .85, tz))

# The painting over the headboard: the picture in a slim brass frame.
pw, ph = 4.9, 2.6
box('art-frame', 'brass', X1 - .06, X1, 6.1 - ph / 2, 6.1 + ph / 2, bmz - pw / 2, bmz + pw / 2)
plane('art', 'art', pw - .12, ph - .12, P(X1 - .065, 6.1, bmz), (-1, 0, 0))

# The window seat, under the window: painted base, oatmeal cushion, pillows.
S = B['seat']
box('seat', 'paint', S['x0'], S['x1'], 0, S['top'] - .22, S['z0'], S['z1'])
box('seat-cushion', 'seat', S['x0'] + .05, S['x1'] - .05, S['top'] - .24, S['top'], S['z0'] + .04, S['z1'] - .04, bevel=.1, segs=4, sub=1)
for x, k in ((S['x0'] + .6, 'throw'), (S['x1'] - .6, 'head')):
    o = box('seat-pillow', k, x - .4, x + .4, S['top'] - .05, S['top'] + .75, S['z0'] + .12, S['z0'] + .38, bevel=.12, segs=4, sub=2)
    o.rotation_euler = (-.2, 0, 0)

# The armoire: an old walnut press, four tall panelled doors on a plinth,
# a stepped cornice, brass knobs.
Wd = B['wardrobe']
box('armoire', 'walnut', Wd['x0'], Wd['x1'], .25, Wd['top'], Wd['z0'] + .02, Wd['z1'], bevel=.02)
box('armoire-plinth', 'walnut', Wd['x0'] + .1, Wd['x1'], 0, .25, Wd['z0'] + .12, Wd['z1'])
box('armoire-cornice', 'walnut', Wd['x0'] - .08, Wd['x1'], Wd['top'], Wd['top'] + .14, Wd['z0'] - .08, Wd['z1'], bevel=.03)
box('armoire-cornice', 'walnut', Wd['x0'] - .16, Wd['x1'], Wd['top'] + .14, Wd['top'] + .26, Wd['z0'] - .16, Wd['z1'], bevel=.03)
dw = (Wd['x1'] - Wd['x0']) / 4
for i in range(4):
    x0, x1 = Wd['x0'] + i * dw + .14, Wd['x0'] + (i + 1) * dw - .14
    for y0, y1 in ((.6, 3.5), (3.9, 7.2)):
        box('armoire-panel', 'walnut', x0, x1, y0, y1, Wd['z0'] - .03, Wd['z0'] + .02, bevel=.02)
        box('armoire-field', 'walnut', x0 + .14, x1 - .14, y0 + .14, y1 - .14, Wd['z0'] - .07, Wd['z0'] - .03, bevel=.04, segs=2)
    sphere('knob', 'brass', x0 + .02 if i % 2 else x1 - .02, 3.7, Wd['z0'] - .08, .06, segs=12)

# The dresser: four drawers with brass pulls; its mirror on the wall; on
# top a tray, books, a stone vase of olive twigs.
Dr = B['dresser']; dmx, dmz = (Dr['x0'] + Dr['x1']) / 2, (Dr['z0'] + Dr['z1']) / 2
box('dresser', 'walnut', Dr['x0'], Dr['x1'], .2, Dr['top'], Dr['z0'], Dr['z1'], bevel=.03)
for i in range(4):
    y = .45 + i * .62
    box('drawer', 'walnut', Dr['x0'] + .1, Dr['x1'] - .1, y, y + .5, Dr['z0'] - .03, Dr['z0'], bevel=.015)
    for x in (Dr['x0'] + .7, Dr['x1'] - .7): box('pull', 'brass', x - .12, x + .12, y + .2, y + .3, Dr['z0'] - .07, Dr['z0'] - .03, bevel=.02)
for x in (Dr['x0'] + .1, Dr['x1'] - .1): box('dresser-leg', 'walnut', x - .05, x + .05, 0, .2, Dr['z0'] + .04, Dr['z0'] + .14)
box('mirror-frame', 'brass', dmx - 1, dmx + 1, 3.3, 5.9, ZS - .06, ZS)
plane('mirror', 'mirror', 1.8, 2.4, P(dmx, 4.6, ZS - .065), (0, 1, 0), bake=False)
cyl('tray', 'brass', dmx - .7, Dr['top'] + .02, dmz, .35, .04)
box('books', 'paint', dmx - .25, dmx + .35, Dr['top'], Dr['top'] + .1, dmz - .22, dmz + .22)
box('books', 'stone', dmx - .2, dmx + .3, Dr['top'] + .1, Dr['top'] + .18, dmz - .2, dmz + .2)
vx, vy = dmx + .95, Dr['top']
sphere('vase', 'stone', vx, vy + .27, dmz, .26, sy=1.1)
cyl('vase-neck', 'stone', vx, vy + .58, dmz, .11, .16, r2=.13)
for rz, rx, ln in ((.3, .15, 1.5), (-.35, -.1, 1.3), (.05, -.3, 1.7), (-.12, .32, 1.1)):
    tip = Vector((0, 0, ln)); tip.rotate(__import__('mathutils').Euler((rx, rz, 0)))
    o = cyl('twig', 'walnut', vx + tip.x / 2, vy + .62 + tip.z / 2, dmz - tip.y / 2, .015, ln, verts=5, bake=False)
    o.rotation_euler = (rx, rz, 0)
    for k in range(6):
        f = .35 + k * .11; c = P(vx + tip.x * f, vy + .62 + tip.z * f, dmz - tip.y * f)
        lf = sphere('olive-leaf', 'leaf', 0, 0, 0, .06, bake=False, segs=6); lf.location = c + Vector(((k % 2 - .5) * .08, 0, 0)); lf.scale = (1, .35, 1.6)

# The leather lounge chair (facing the bed) and the stone side table. A
# stand-in built here: a walnut frame and tufted cognac cushions. (The bed
# and this chair are the two pieces a bought or free model may replace:
# Merlin picks, docs/assets.md.)
C = B['chair']; cx, cz = (C['x0'] + C['x1']) / 2, (C['z0'] + C['z1']) / 2
chair = []
def cb(*a, **k): chair.append(box(*a, **k)); return chair[-1]
for z in (C['z0'] + .08, C['z1'] - .08):
    cb('chair-side', 'walnut', C['x0'] + .05, C['x1'] - .1, 1.35, 1.5, z - .09, z + .09, bevel=.04)  # the arms
    for x in (C['x0'] + .25, C['x1'] - .35): cb('chair-leg', 'walnut', x - .09, x + .09, 0, 1.5, z - .09, z + .09, bevel=.03)
    cb('chair-rail', 'walnut', C['x0'] + .2, C['x1'] - .3, .45, .6, z - .08, z + .08, bevel=.03)
cb('chair-seat', 'leather', C['x0'] + .45, C['x1'] - .1, .7, 1.05, C['z0'] + .2, C['z1'] - .2, bevel=.15, segs=5, sub=1)
back = cb('chair-back', 'leather', C['x0'] + .05, C['x0'] + .45, .9, C['top'], C['z0'] + .2, C['z1'] - .2, bevel=.15, segs=5, sub=1)
back.rotation_euler = (0, .28, 0)
back.location = P(C['x0'] + .5, (0.9 + C['top']) / 2, cz)
# The Meshy chair (models/bedroom/src/chair.glb, made 2026-12-04), when it's
# there: it takes the stand-in's place, sized to the plan's box, facing the
# bed (east).
CHAIR = os.path.join(SRC, 'chair.glb')
if os.path.exists(CHAIR):
    for o in chair:
        OBJS[:] = [e for e in OBJS if e[0] is not o]; bpy.data.objects.remove(o)
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=CHAIR)
    parts = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']
    for o in [o for o in bpy.data.objects if o not in before and o.type != 'MESH']:
        for c in o.children: mw = c.matrix_world.copy(); c.parent = None; c.matrix_world = mw
        bpy.data.objects.remove(o)
    for o in parts:
        for c in list(o.users_collection): c.objects.unlink(o)
        col.objects.link(o)
        o.rotation_euler.z += pi / 2  # (its front, glTF +z, turned to face east)
        # (Shrunk for a phone: 20k triangles to about 8k.)
        d = o.modifiers.new('decimate', 'DECIMATE'); d.ratio = .4
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in parts for c in o.bound_box]
    lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)])
    # (Fits the plan's footprint, x0..x1 by z0..z1, keeping its proportions.)
    k = min((C['x1'] - C['x0']) / (hi.x - lo.x), (C['z1'] - C['z0']) / (hi.y - lo.y))
    want = P(cx, 0, cz)
    for o in parts:
        o.scale = o.scale * k
        o.location = (o.location - Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))) * k + want
        m = o.data.materials[0]
        M['meshy-' + m.name] = (m, 0); OBJS.append((o, 'meshy-' + m.name, True)); smooth(o)
        # (Its shading is flattened by our own light: no shine painted on.)
        bs = m.node_tree.nodes.get('Principled BSDF')
        if bs: bs.inputs['Roughness'].default_value = .55
    print('chair: Meshy model, scale', round(k, 3), 'height', round((hi.z - lo.z) * k, 2))
side = B['side']
cyl('side-table', 'stone', side['x'], side['top'] / 2, side['z'], side['r'], side['top'], verts=48)
box('side-books', 'paint', side['x'] - .28, side['x'] + .28, side['top'], side['top'] + .08, side['z'] - .2, side['z'] + .2)

# The rug, under the bed and out to the chair (a plain border, a shade darker).
R = B['rug']
box('rug', 'rug', R['x0'] + .25, R['x1'] - .25, 0, .035, R['z0'] + .25, R['z1'] - .25, bevel=.01, segs=1)
box('rug-edge', 'stone', R['x0'], R['x1'], 0, .025, R['z0'], R['z1'])

# A fig in the corner by the window seat: a pot, a trunk, a cloud of leaves.
pl = B['plant']
cyl('pot', 'pot', pl['x'], .45, pl['z'], .5, .9, r2=.42)
cyl('fig-trunk', 'walnut', pl['x'], 2.0, pl['z'], .04, 2.4, verts=6, bake=False)
import random; random.seed(4)
for k in range(70):
    a, h = random.uniform(0, 2 * pi), random.uniform(2.2, 4.6); r = random.uniform(.1, .75) * (1 - abs(h - 3.4) / 2.2)
    lf = sphere('fig-leaf', 'leaf', pl['x'] + cos(a) * r, h, pl['z'] + sin(a) * r, .16, bake=False, segs=8)
    lf.scale = (1, .25, .7); lf.rotation_euler = (random.uniform(-1, 1), random.uniform(-1, 1), a)

# ---------------------------------------------------------------- UVs
# Apply every modifier, then: UV set 1, laid out in world units (a cube
# projection, so each texture keeps its size); UV set 2, the lightmap's.
bpy.context.view_layer.update()
for o, key, baked in OBJS:
    bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    me = o.data
    # (Faces nobody sees get no lightmap space: the walls' backs and outer
    # ends, the floor's underside, the bottoms of things standing on it.)
    bm = bmesh.new(); bm.from_mesh(me)
    def unseen(f):
        c = o.matrix_world @ f.calc_center_median(); hx, hz = -c.y, c.z
        out = max(X0 - c.x, c.x - X1, ZN - hx, hx - ZS, -hz - .25 if key == 'oak' else -1)
        return out > TH * .9 or (f.normal.z < -.9 and hz < .02)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if baked and unseen(f)], context='FACES_ONLY')
    bm.to_mesh(me); bm.free()
    if not me.uv_layers: me.uv_layers.new(name='UVMap')
    tile = M[key][1]
    if tile:
        bm = bmesh.new(); bm.from_mesh(me); uv = bm.loops.layers.uv['UVMap']
        mw = o.matrix_world
        for f in bm.faces:
            n = (mw.to_3x3() @ f.normal); ax = max(range(3), key=lambda i: abs(n[i]))
            for l in f.loops:
                p = mw @ l.vert.co
                u, v = ((p.y, p.z), (p.x, p.z), (p.x, p.y))[ax]
                l[uv].uv = (u / tile, v / tile)
        bm.to_mesh(me); bm.free()

# The view plane and painting keep their own 0..1 UVs (create_grid's).
def bake_set(): return [o for o, k, b in OBJS if b]

def lightmap_uvs():
    objs = bake_set()
    for o in objs:
        if 'lightmap' not in o.data.uv_layers: o.data.uv_layers.new(name='lightmap')
        o.data.uv_layers.active = o.data.uv_layers['lightmap']
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.004, area_weight=1, scale_to_bounds=False)
    bpy.ops.uv.pack_islands(margin=.003, rotate=True)
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in objs: o.data.uv_layers.active = o.data.uv_layers['UVMap']

# ---------------------------------------------------------------- light
world = bpy.data.worlds.new('sky'); scene.world = world; world.use_nodes = True
bg = world.node_tree.nodes['Background']
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); col.objects.link(sun)
moon = bpy.data.objects.new('moon', bpy.data.lights.new('moon', 'SUN')); col.objects.link(moon)
lamps = []
for i, p in enumerate(LAMPS):
    l = bpy.data.lights.new(f'lamp{i}', 'POINT'); l.shadow_soft_size = .2; l.color = (1, .78, .52)
    o = bpy.data.objects.new(f'lamp{i}', l); o.location = p; col.objects.link(o); lamps.append(o)
# (Light coming in through the window, filling it, so the sky's light reaches
# the room without a long path tracing it.)
portal = bpy.data.lights.new('window', 'AREA'); portal.shape = 'RECTANGLE'; portal.size = W['w']; portal.size_y = W['h']
pobj = bpy.data.objects.new('window-light', portal); pobj.location = P(W['x'], W['sill'] + W['h'] / 2, ZN - .02)
pobj.rotation_euler = (pi / 2, 0, 0); col.objects.link(pobj)

def set_time(night):
    # Afternoon: a low warm sun from the north-west, slanting in through the
    # window across the rug (the picture's light); blue sky light through the
    # glass. Night: the two lamps, the downlights faint, a little moonlight.
    sun.data.energy = 0 if night else 5.5
    sun.data.color = (1, .82, .62); sun.data.angle = math.radians(3)
    # (Direction, toward the sun: north through the window, from the west,
    # about 35 degrees up; the light falls across the rug toward the bed.)
    sun.rotation_euler = Vector((-.35, .75, .62)).to_track_quat('Z', 'Y').to_euler()
    moon.data.energy = .12 if night else 0; moon.data.color = (.55, .65, 1)
    moon.rotation_euler = Vector((.3, .8, .5)).to_track_quat('Z', 'Y').to_euler()
    portal.energy = 30 if night else 1400; portal.color = (.4, .5, .9) if night else (1, .93, .84)
    for l in lamps: l.data.energy = 0 if not night else 160
    DOWN.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 8 if night else 0
    M['beyond'][0].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = .03 if night else .12
    M['view'][0].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = .04 if night else 1.2
    bg.inputs['Color'].default_value = (.01, .012, .02, 1) if night else (.55, .7, 1, 1)
    bg.inputs['Strength'].default_value = .2 if night else 1.5
    scene.view_settings.exposure = .5 if night else .85
    M['shade'][0].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1.5 if night else 0

# ---------------------------------------------------------------- render
scene.render.engine = 'CYCLES'
cy = scene.cycles; cy.device = 'CPU'
cy.samples = 48 if FAST else 160; cy.use_denoising = True
cy.max_bounces = 6; cy.diffuse_bounces = 4; cy.glossy_bounces = 2; cy.transparent_max_bounces = 2
scene.view_settings.view_transform = 'AgX'; scene.view_settings.look = 'AgX - Base Contrast'
scene.render.resolution_x, scene.render.resolution_y = (1280, 853)
scene.render.resolution_percentage = 50 if FAST else 100
scene.render.image_settings.file_format = 'PNG'
# The reference picture's angle: from the room's south-west, at about eye
# height of a person, looking north-east past the chair to the bed's
# headboard on the east wall, the window on the left.
cam = bpy.data.objects.new('camera', bpy.data.cameras.new('camera')); col.objects.link(cam); scene.camera = cam
cam.data.lens = 19; cam.data.sensor_width = 36
cam.location = P(-6.75, 4.4, -1.0)
look = P(2.6, 2.3, -12.6) - cam.location
cam.rotation_euler = look.to_track_quat('-Z', 'Y').to_euler()

os.makedirs(QA, exist_ok=True); os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'bedroom.blend'))
if 'stills' in ARGS:
    for night in (False, True):
        set_time(night)
        scene.render.filepath = os.path.join(QA, 'night.png' if night else 'day.png')
        bpy.ops.render.render(write_still=True); print('wrote', scene.render.filepath)

# ---------------------------------------------------------------- bake
# The light alone (direct and bounced, no surface colour) on every fixed
# piece, into one shared lightmap per time of day, then cleaned of its grain
# (the denoiser). The ceiling isn't baked: the app has none.
def denoise(im, path):
    ng = bpy.data.node_groups.new('denoise', 'CompositorNodeTree')
    ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    src = ng.nodes.new('CompositorNodeImage'); src.image = im
    dn = ng.nodes.new('CompositorNodeDenoise'); out = ng.nodes.new('NodeGroupOutput')
    ng.links.new(src.outputs['Image'], dn.inputs['Image']); ng.links.new(dn.outputs['Image'], out.inputs[0])
    scene.compositing_node_group = ng
    scene.render.compositor_device = 'CPU'; scene.render.compositor_denoise_device = 'CPU'
    keep = (scene.render.engine, scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage, scene.render.filepath)
    # (The render itself is thrown away: one quick sample, everything hidden.)
    hidden = [o for o in scene.objects if not o.hide_render]
    for o in hidden: o.hide_render = True
    ks = (cy.samples, cy.use_denoising); cy.samples = 1; cy.use_denoising = False
    scene.render.resolution_x = scene.render.resolution_y = im.size[0]; scene.render.resolution_percentage = 100
    st = scene.render.image_settings; st.file_format = 'OPEN_EXR'; st.color_depth = '16'
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    scene.render.engine, scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage, scene.render.filepath = keep
    st.file_format = 'PNG'; scene.compositing_node_group = None
    for o in hidden: o.hide_render = False
    cy.samples, cy.use_denoising = ks
    return bpy.data.images.load(path)

# How the phone will show it: each surface's own colour times its baked
# light, nothing else lit (session 2 does this in three.js).
def phone_preview(maps):
    for l in (sun, moon, pobj, *lamps): l.hide_render = True
    bg.inputs['Strength'].default_value = 0
    swapped = set()
    for o in bake_set():
        for m in o.data.materials:
            if m.name in swapped: continue
            swapped.add(m.name); nt = m.node_tree; bs = nt.nodes['Principled BSDF']
            out = nt.nodes['Material Output']
            lm = nt.nodes['bake']
            mul = nt.nodes.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 1
            bc = bs.inputs['Base Color']
            if bc.links: nt.links.new(bc.links[0].from_socket, mul.inputs['A'])
            else: mul.inputs['A'].default_value = bc.default_value
            nt.links.new(lm.outputs['Color'], mul.inputs['B'])
            em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(mul.outputs['Result'], em.inputs['Color'])
            nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    cy.samples = 16; cy.max_bounces = 0
    for night, im in maps:
        for o in bake_set():
            for m in o.data.materials: m.node_tree.nodes['bake'].image = im
        set_time(night); bg.inputs['Strength'].default_value = 0
        for l in (sun, moon, pobj, *lamps): l.hide_render = True
        scene.render.filepath = os.path.join(QA, 'phone-night.png' if night else 'phone-day.png')
        bpy.ops.render.render(write_still=True); print('wrote', scene.render.filepath)

if 'bake' in ARGS:
    for o, k, b in OBJS:
        if k == 'ceiling': OBJS[OBJS.index((o, k, b))] = (o, k, False)
    lightmap_uvs()
    # (Metal takes no diffuse light, so a light-only bake would leave the
    # brass black: everything is baked as if matte; the app gives the shine.)
    for o in bake_set():
        for m in o.data.materials:
            bs = m.node_tree.nodes.get('Principled BSDF')
            if not bs: continue
            for l in list(bs.inputs['Metallic'].links): m.node_tree.links.remove(l)
            bs.inputs['Metallic'].default_value = 0
    size = 512 if FAST else int(os.environ.get('LIGHTMAP', 2048))
    cy.samples = 32 if FAST else int(os.environ.get('BAKE_SAMPLES', 96))
    maps = []
    for night in (False, True):
        set_time(night)
        name = 'bedroom-light-night' if night else 'bedroom-light-day'
        im = bpy.data.images.new(name + '-raw', size, size, float_buffer=True)
        for o in bake_set():
            for m in o.data.materials:
                nt = m.node_tree
                n = nt.nodes.get('bake') or nt.nodes.new('ShaderNodeTexImage'); n.name = 'bake'; n.image = im
                u = nt.nodes.get('bakeuv') or nt.nodes.new('ShaderNodeUVMap'); u.name = 'bakeuv'; u.uv_map = 'lightmap'
                nt.links.new(u.outputs['UV'], n.inputs['Vector'])
                nt.nodes.active = n
        bpy.ops.object.select_all(action='DESELECT')
        for o in bake_set(): o.select_set(True)
        bpy.context.view_layer.objects.active = bake_set()[0]
        bk = scene.render.bake; bk.use_pass_direct = bk.use_pass_indirect = True; bk.use_pass_color = False
        bk.margin = 6; bk.target = 'IMAGE_TEXTURES'
        # (The bake writes along the active UV set: the lightmap's.)
        for o in bake_set(): o.data.uv_layers.active = o.data.uv_layers['lightmap']
        bpy.ops.object.bake(type='DIFFUSE')
        for o in bake_set(): o.data.uv_layers.active = o.data.uv_layers['UVMap']
        raw = os.path.join(OUT, name + '-raw.exr')
        im.filepath_raw = raw; im.file_format = 'OPEN_EXR'; im.save()
        maps.append((night, denoise(im, os.path.join(OUT, name + '.exr'))))
        print('baked', name)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'bedroom.blend'))
    phone_preview(maps)
