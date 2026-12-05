# What every baked room shares (the bedroom, the bathroom): a fresh scene,
# materials, simple shapes in the app's frame, cloth, the two UV sets, the
# render settings, the light bake (day and night into one shared lightmap
# each, denoised) and the "what the phone will show" pictures.
#
#   from baked import *   (in a room's script, tools/blender/<room>.py)
#
# Frames: the app's hall frame is x east, y up, z south; Blender is z up, so a
# hall point (x, y, z) is Blender (x, -z, y): P(x, y, z). Heights are above the
# room's own floor; the hall adds its own.
import bpy, bmesh, math, os
from math import pi, sin, cos
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
TEX = os.path.join(ROOT, 'dist', 'assets', 'textures')

def P(x, y, z): return Vector((x, -z, y))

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

def bsdf(key): return M[key][0].node_tree.nodes['Principled BSDF']

# The room's materials, key: (material, tile size in plan units; 0 keeps the
# piece's own 0..1 UVs). The room's script fills it.
M = {}

# ---------------------------------------------------------------- building
OBJS = []  # (object, material key, baked?), for UVs and the bake

def link(o, key, bake=True):
    col.objects.link(o); o.data.materials.append(M[key][0])
    OBJS.append((o, key, bake)); return o

def mesh_from(bm, name):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return bpy.data.objects.new(name, me)

def apply_scale(o):
    me = o.data
    for v in me.vertices: v.co = Vector((v.co.x * o.scale.x, v.co.y * o.scale.y, v.co.z * o.scale.z))
    o.scale = (1, 1, 1)

def smooth(o):
    for p in o.data.polygons: p.use_smooth = True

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

def lathe(name, key, x, y, z, prof, segs=48, bake=True):
    """Turned round the upright axis: `prof` is (radius, height) points from
    the bottom up (a bowl, a tub's foot, a vase)."""
    bm = bmesh.new(); rings = []
    for i in range(segs):
        a = 2 * pi * i / segs
        rings.append([bm.verts.new((r * cos(a), r * sin(a), h)) for r, h in prof])
    for i in range(segs):
        A, B = rings[i], rings[(i + 1) % segs]
        for j in range(len(prof) - 1): bm.faces.new((A[j], B[j], B[j + 1], A[j + 1]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = mesh_from(bm, name); o.location = P(x, y, z)
    link(o, key, bake); smooth(o); return o

def tube(name, key, pts, r, verts=12, bake=True):
    """A round tube along hall-frame points (a curve through them), capped."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('NURBS'); sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*P(*q), 1)
    sp.use_endpoint_u = True; sp.order_u = min(4, len(pts)); sp.resolution_u = 12
    cu.bevel_depth = r; cu.bevel_resolution = max(1, verts // 4 - 1); cu.use_fill_caps = True
    co = bpy.data.objects.new(name, cu); col.objects.link(co)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(co.evaluated_get(dg)); bpy.data.objects.remove(co)
    o = bpy.data.objects.new(name, me); link(o, key, bake); smooth(o); return o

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

# ---------------------------------------------------------------- UVs
def prepare(X0, X1, ZN, ZS, TH, floor):
    """Apply every modifier, then: UV set 1, laid out in world units (a cube
    projection, so each texture keeps its size); faces nobody sees (the
    walls' backs and outer ends, the floor's underside, the bottoms of things
    standing on it) deleted first. The room runs X0..X1 by ZN..ZS (hall
    frame), its walls TH thick; `floor` its floor's material key."""
    bpy.context.view_layer.update()
    for o, key, baked in OBJS:
        bpy.context.view_layer.objects.active = o
        for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        me = o.data
        bm = bmesh.new(); bm.from_mesh(me)
        def unseen(f):
            c = o.matrix_world @ f.calc_center_median(); hx, hz = -c.y, c.z
            out = max(X0 - c.x, c.x - X1, ZN - hx, hx - ZS, -hz - .25 if key == floor else -1)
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

# ---------------------------------------------------------------- render
def sky():
    world = bpy.data.worlds.new('sky'); scene.world = world; world.use_nodes = True
    return world.node_tree.nodes['Background']

def render_setup(fast):
    scene.render.engine = 'CYCLES'
    cy = scene.cycles; cy.device = 'CPU'
    cy.samples = 48 if fast else 160; cy.use_denoising = True
    cy.max_bounces = 6; cy.diffuse_bounces = 4; cy.glossy_bounces = 2; cy.transparent_max_bounces = 2
    scene.view_settings.view_transform = 'AgX'; scene.view_settings.look = 'AgX - Base Contrast'
    scene.render.resolution_x, scene.render.resolution_y = (1280, 853)
    scene.render.resolution_percentage = 50 if fast else 100
    scene.render.image_settings.file_format = 'PNG'
    return cy

def camera(at, look, lens):
    cam = bpy.data.objects.new('camera', bpy.data.cameras.new('camera')); col.objects.link(cam); scene.camera = cam
    cam.data.lens = lens; cam.data.sensor_width = 36
    cam.location = at
    cam.rotation_euler = (look - cam.location).to_track_quat('-Z', 'Y').to_euler()
    return cam

def stills(set_time, qa):
    for night in (False, True):
        set_time(night)
        scene.render.filepath = os.path.join(qa, 'night.png' if night else 'day.png')
        bpy.ops.render.render(write_still=True); print('wrote', scene.render.filepath)

# ---------------------------------------------------------------- bake
# The light alone (direct and bounced, no surface colour) on every fixed
# piece, into one shared lightmap per time of day, then cleaned of its grain
# (the denoiser).
def denoise(im, path):
    cy = scene.cycles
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

def phone_preview(maps, set_time, lights, bg, qa):
    """How the phone will show it: each surface's own colour times its baked
    light, nothing else lit (what the app does in three.js)."""
    cy = scene.cycles
    for l in lights: l.hide_render = True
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
        for l in lights: l.hide_render = True
        scene.render.filepath = os.path.join(qa, 'phone-night.png' if night else 'phone-day.png')
        bpy.ops.render.render(write_still=True); print('wrote', scene.render.filepath)

def bake(room, out, set_time, fast, skip=('ceiling',)):
    """Bakes `room`-light-day.exr and -night.exr into `out` (raw and
    denoised; `skip`: material keys not baked, the ceiling the app hasn't),
    saves `room`.blend; returns [(night, image)] for phone_preview."""
    cy = scene.cycles
    for i, (o, k, b) in enumerate(OBJS):
        if k in skip: OBJS[i] = (o, k, False)
    lightmap_uvs()
    # (Metal takes no diffuse light, so a light-only bake would leave the
    # brass black: everything is baked as if matte; the app gives the shine.)
    for o in bake_set():
        for m in o.data.materials:
            bs = m.node_tree.nodes.get('Principled BSDF')
            if not bs: continue
            for l in list(bs.inputs['Metallic'].links): m.node_tree.links.remove(l)
            bs.inputs['Metallic'].default_value = 0
    size = 512 if fast else int(os.environ.get('LIGHTMAP', 2048))
    cy.samples = 32 if fast else int(os.environ.get('BAKE_SAMPLES', 96))
    maps = []
    for night in (False, True):
        set_time(night)
        name = f'{room}-light-night' if night else f'{room}-light-day'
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
        raw = os.path.join(out, name + '-raw.exr')
        im.filepath_raw = raw; im.file_format = 'OPEN_EXR'; im.save()
        maps.append((night, denoise(im, os.path.join(out, name + '.exr'))))
        print('baked', name)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, room + '.blend'))
    return maps
