# The bathroom, built in Blender from the app's floor plan (dist/bathroom-plan.js),
# its light baked twice: an afternoon sun through the tall glass wall, and the
# sconces at night (docs/bathroom-baked-plan.md, session 1). Shared helpers:
# tools/blender/baked.py.
#
#   node tools/blender/plan-json.mjs bathroom > models/bathroom/plan.json
#   python3 tools/blender/bathroom.py [stills] [bake] [--fast]
#
# stills: day and night pictures into qa-out/bathroom-blender/, from about the
#   app's Room view (south, looking north: the vanity left, the tub under the
#   glass, the toilet right), to set beside docs/house/reference-bathroom.jpg.
# bake: the light (no colour) of every fixed piece into one shared lightmap,
#   day and night, into models/bathroom/; then phone-day.png, phone-night.png
#   (colour times light only: what three.js will show).
# Always saves models/bathroom/bathroom.blend.
#
# Her moving things stay built in the app and aren't baked: the water, the
# toilet roll and its paper, the door's leaf (here only for their shadows).
import bpy, bmesh, json, math, os, sys, random
from math import pi, sin, cos
from mathutils import Vector
from baked import *

SRC = os.path.join(ROOT, 'models', 'bedroom', 'src')  # (the sea view, shared)
OUT = os.path.join(ROOT, 'models', 'bathroom')
QA = os.path.join(ROOT, 'qa-out', 'bathroom-blender')
ARGS = sys.argv[1:]
FAST = '--fast' in ARGS
A = json.load(open(os.path.join(OUT, 'plan.json')))

# ---------------------------------------------------------------- materials
# The picture's: cream plaster and cream stone, ivory enamel, walnut, brass,
# opal glass, cream terry and shag. (Tile sizes in plan units: a stone tile
# about 1.2, so the picture of 3 by 3 every 3.7.)
M.update({
    'wall': (mat('wall', tex='plaster-cream', normal='plaster-cream-normal', tint=srgb('#efe5d8'), rough=.95, bump=.25), 7),
    'ceiling': (mat('ceiling', color=srgb('#efe8dd'), rough=.95), 7),
    'stone': (mat('stone', tex='stone-cream', normal='stone-cream-normal', rough=.5, bump=.3), 3.7),
    'travertine': (mat('travertine', tex='stone-cream', normal='stone-cream-normal', tint=srgb('#e9dcc8'), rough=.85, bump=.8), 1.6),
    'enamel': (mat('enamel', color=srgb('#f1e9dc'), rough=.18), 1),
    'porcelain': (mat('porcelain', color=srgb('#f3eee6'), rough=.15), 1),
    'walnut': (mat('walnut', tex='walnut', tint=srgb('#a68f7a'), rough=.42), 2.5),
    'brass': (mat('brass', color=srgb('#b08d57'), rough=.28, metal=1), 1),
    'bronze': (mat('bronze', color=srgb('#3b2f27'), rough=.45, metal=.6), 1),
    'opal': (mat('opal', color=srgb('#f6efe4'), rough=.3, emit=srgb('#ffd9a0')), 1),
    'towel': (mat('towel', tex='boucle-cream', normal='boucle-cream-normal', tint=srgb('#fbf6ee'), rough=1, bump=.9, sheen=.5), .8),
    'shag': (mat('shag', tex='boucle-cream', normal='boucle-cream-normal', tint=srgb('#efe5d4'), rough=1, bump=1, sheen=.6), 1.2),
    'curtain': (mat('curtain', tex='linen-cream', normal='linen-cream-normal', tint=srgb('#fffaf1'), rough=1, bump=.3, sheen=.3), 1.6),
    'white': (mat('white', color=srgb('#f2ede4'), rough=.5), 2),
    'paper': (mat('paper', color=srgb('#fbf8f2'), rough=.9), 1),
    'mirror': (mat('mirror', color=(.8, .8, .8), rough=.03, metal=1), 1),
    'view': (mat('view', tex=os.path.join(SRC, 'window-view.webp'), emit=os.path.join(SRC, 'window-view.webp'), emit_strength=1.), 0),
    'leaf': (mat('leaf', color=srgb('#5d6b45'), rough=.6), 1),
    'beyond': (mat('beyond', color=(0, 0, 0), emit=srgb('#a08d74'), emit_strength=.12), 0),
    'glow': (mat('glow', color=(1, 1, 1), emit=srgb('#fff1dc'), emit_strength=0), 1),
})

# ---------------------------------------------------------------- shapes
def ring(a, b, n, segs):
    """A rounded rectangle (a superellipse), half-sizes a by b, as points."""
    out = []
    for i in range(segs):
        t = 2 * pi * i / segs; c, s = cos(t), sin(t)
        out.append((a * math.copysign(abs(c) ** (2 / n), c), b * math.copysign(abs(s) ** (2 / n), s)))
    return out

def loft(name, key, cx, cz, rings, n=4., segs=64, bake=True):
    """Rounded rings (y, a, b) one over the next, the first and last closed:
    a tub's shell (out, over the rim, in and down to its floor)."""
    bm = bmesh.new(); rs = []
    for y, a, b in rings:
        rs.append([bm.verts.new(P(cx + x, y, cz + z)) for x, z in ring(a, b, n, segs)])
    for r0, r1 in zip(rs, rs[1:]):
        for i in range(segs): bm.faces.new((r0[i], r0[(i + 1) % segs], r1[(i + 1) % segs], r1[i]))
    bm.faces.new(rs[0]); bm.faces.new(rs[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = mesh_from(bm, name); link(o, key, bake); smooth(o)
    return o

def plate(name, key, cx, cy, w, h, n, z0, z1, bake=True):
    """A rounded rectangle on the north wall (w by h, round as `n`), from
    z0 out to z1: the mirror's frame, its glass."""
    bm = bmesh.new()
    vs = [bm.verts.new(P(cx + x, cy + y, z0)) for x, y in ring(w / 2, h / 2, n, 64)]
    f = bm.faces.new(vs)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, verts=[v for v in ext['geom'] if isinstance(v, bmesh.types.BMVert)], vec=P(0, 0, z1 - z0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = mesh_from(bm, name); link(o, key, bake); return o

# ---------------------------------------------------------------- the room
T = A['wallH']; D = A['door']; G = A['glass']
X0, X1, ZN, ZS = A['west'], A['east'], A['north'], A['south']
dz0, dz1 = D['z'] - D['w'] / 2, D['z'] + D['w'] / 2
TH = .3  # the walls' thickness, outward, so light can't leak at the seams

box('floor', 'stone', X0 - TH, X1 + TH, -.3, 0, ZN - TH, ZS + TH)
box('ceiling', 'ceiling', X0 - TH, X1 + TH, T, T + .3, ZN - TH, ZS + TH)
# Walls, as named panels: the bedroom's side with the doorway (west), the
# glass wall (north: plaster each side of the glass and over it), east, south.
def wall(name, x0, x1, y0, y1, z0, z1): return box(name, 'wall', x0, x1, y0, y1, z0, z1)
wall('wall-west-0', X0 - TH, X0, 0, T, ZN - TH, dz0)
wall('wall-west-1', X0 - TH, X0, D['h'], T, dz0, dz1)
wall('wall-west-2', X0 - TH, X0, 0, T, dz1, ZS + TH)
wall('wall-north-0', X0 - TH, G['x0'], 0, T, ZN - TH, ZN)
wall('wall-north-2', G['x0'], G['x1'], G['h'], T, ZN - TH, ZN)
wall('wall-north-3', G['x1'], X1 + TH, 0, T, ZN - TH, ZN)
wall('wall-east', X1, X1 + TH, 0, T, ZN, ZS)
wall('wall-south', X0 - TH, X1 + TH, 0, T, ZS, ZS + TH)
# (Behind the doorway: a dim glow, the bedroom, so no daylight pours in.)
box('door-dark', 'beyond', X0 - TH - .05, X0 - TH, 0, D['h'], dz0, dz1, bake=False)
# Stone skirting; the doorway's white lining through the wall.
for x0, x1, z0, z1 in [(X0, G['x0'], ZN, ZN + .04), (G['x1'], X1, ZN, ZN + .04), (X0, X1, ZS - .04, ZS),
                       (X1 - .04, X1, ZN, ZS), (X0, X0 + .04, ZN, dz0), (X0, X0 + .04, dz1, ZS)]:
    box('skirt', 'stone', x0, x1, 0, .2, z0, z1)
for z in (dz0 - .08, dz1): box('lining', 'white', X0 - TH, X0 + .02, 0, D['h'], z, z + .08)
box('lining', 'white', X0 - TH, X0 + .02, D['h'], D['h'] + .1, dz0 - .08, dz1 + .08)
# The door's leaf, folded back against the west wall (the app's, moving: here
# only for its shadow).
LW = D['w'] - .28
box('leaf', 'white', X0, X0 + .12, 0, D['h'] - .05, dz1, dz1 + LW, bake=False)
for x, z in [(9.5, -2.6), (13.6, -2.6), (9.6, -6.6), (13.6, -6.2)]:
    cyl('downlight', 'glow', x, T - .01, z, .16, .02, bake=False)

# The glass wall: the sea view outside (lit by itself), slim bronze bars,
# five panes across, a transom near the top.
gx, gw = (G['x0'] + G['x1']) / 2, G['x1'] - G['x0']
vw = plane('view', 'view', gw + 6, G['h'] + 5, P(gx, G['h'] / 2 + 1, ZN - TH - 3.5), (0, -1, 0), bake=False)
vw.visible_shadow = False
for i in range(6):
    x = G['x0'] + gw * i / 5
    box('bars', 'bronze', x - .05, x + .05, 0, G['h'], ZN - .12, ZN)
for y in (.06, 6.3, G['h'] - .06):
    box('bars', 'bronze', G['x0'], G['x1'], y - .06, y + .06, ZN - .12, ZN)
# Sheer linen at each end of the glass, from a bronze rod, between the glass
# and the tub.
rodY = G['h'] + .5
cyl('rod', 'bronze', gx - .2, rodY, ZN + .1, .035, gw + 1.2, verts=12).rotation_euler = (0, pi / 2, 0)
def curtain(cx, w):
    h, n = rodY - .04, 40
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=n, y_segments=8, size=.5)
    for v in bm.verts:
        u = v.co.x * w; t = v.co.y + .5
        v.co.x = u; v.co.z = v.co.y * h
        v.co.y = sin(u * 14.3) * .035 * (1 - .3 * t)
    o = mesh_from(bm, 'curtain'); o.location = P(cx, .04 + h / 2, ZN + .1)
    link(o, 'curtain'); smooth(o)
    o.modifiers.new('solid', 'SOLIDIFY').thickness = .015
# (Mostly off the glass: the west one over the plaster by it, the east one
# in the narrow end by the east wall.)
curtain(G['x0'] - .3, .75); curtain(G['x1'] - .05, .4)

# ---------------------------------------------------------------- the tub
# A clawfoot tub under the glass: an ivory shell with a rolled rim, on four
# brass lion's feet; a tall brass filler standing at its west end.
Tb = A['tub']
tcx, tcz = (Tb['x0'] + .35 + Tb['x1'] - .2) / 2, (Tb['z0'] + Tb['z1']) / 2 + .05
ta, tb, top = (Tb['x1'] - .2 - Tb['x0'] - .35) / 2, .86, Tb['top']
loft('tub', 'enamel', tcx, tcz, [
    (.42, ta - .45, tb - .3), (.5, ta - .25, tb - .16), (.75, ta - .08, tb - .05), (1.1, ta - .02, tb - .01),
    (top - .08, ta, tb), (top - .01, ta - .02, tb - .02), (top, ta - .07, tb - .07), (top - .03, ta - .12, tb - .12),
    (top - .18, ta - .14, tb - .14), (.95, ta - .25, tb - .22), (.68, ta - .45, tb - .36), (.6, ta - .6, tb - .45)], n=3.2)
def foot(x, z, sx):
    """A lion's foot: a paw of three toes on the floor, a leg curving up
    under the tub."""
    cyl('foot-leg', 'brass', x, .3, z, .09, .36, r2=.13, verts=16)
    sphere('foot-ankle', 'brass', x, .14, z, .12, sy=.9, segs=16)
    for k in (-1, 0, 1):
        sphere('foot-toe', 'brass', x + sx * .12 + k * .02, .06, z + k * .09, .065, segs=12)
for sx in (-1, 1):
    for sz in (-1, 1):
        foot(tcx + sx * (ta - .55), tcz + sz * (tb - .35), sx)
# The filler: up from a round foot on the floor, over in a swan neck, its
# spout over the rim; a hand shower on its cradle.
fx, fz = Tb['x0'] + .08, tcz
cyl('filler-foot', 'brass', fx, .03, fz, .16, .06, verts=24)
tube('filler', 'brass', [(fx, 0, fz), (fx, 2.0, fz), (fx, 2.55, fz), (fx + .2, 2.75, fz), (fx + .45, 2.6, fz), (fx + .5, 2.3, fz)], .045)
for y in (1.75, 1.95): cyl('filler-tap', 'brass', fx, y, fz + .12, .05, .1, verts=12).rotation_euler = (pi / 2, 0, 0)
cyl('handshower', 'brass', fx - .1, 1.55, fz, .05, .55, verts=12)

# ---------------------------------------------------------------- the vanity
# A floating walnut vanity (four drawers, brass pulls) under a thick cream
# stone top; a stone bowl on it; the tall brass tap (the app's water falls
# from its spout); a soft glow under it at night; a mirror in a rounded
# brass frame, an opal-glass sconce each side.
Vn = A['vanity']; Bs = A['basin']; Tp = A['tap']
vtop = Vn['top']
box('vanity', 'walnut', Vn['x0'], Vn['x1'], .55, vtop - .2, Vn['z0'], Vn['z1'] - .06, bevel=.02)
box('vanity-top', 'stone', Vn['x0'] - .04, Vn['x1'] + .04, vtop - .2, vtop, Vn['z0'], Vn['z1'], bevel=.03)
dw = (Vn['x1'] - Vn['x0']) / 2
for i in range(2):
    for y0, y1 in ((.62, 1.18), (1.24, vtop - .26)):
        x0, x1 = Vn['x0'] + i * dw + .05, Vn['x0'] + (i + 1) * dw - .05
        box('drawer', 'walnut', x0, x1, y0, y1, Vn['z1'] - .06, Vn['z1'] - .02, bevel=.015)
        box('pull', 'brass', (x0 + x1) / 2 - .25, (x0 + x1) / 2 + .25, y1 - .14, y1 - .09, Vn['z1'] - .02, Vn['z1'] + .03, bevel=.015)
box('vanity-glow', 'glow', Vn['x0'] + .1, Vn['x1'] - .1, .53, .55, Vn['z1'] - .2, Vn['z1'] - .1, bake=False)
r, h = Bs['r'], Bs['h']
prof = [(.14, 0), (.2, .01)] + [(.12 + (r - .12) * sin(a * pi / 20), h * (1 - cos(a * pi / 20))) for a in range(1, 11)]
prof += [(r - .04, h), (r - .05, h - .02)] + [(.1 + (r - .17) * sin(a * pi / 20), .05 + (h - .07) * (1 - cos(a * pi / 20))) for a in range(9, -1, -1)]
lathe('basin', 'stone', Bs['x'], vtop, Bs['z'], prof)
cyl('tap-foot', 'brass', Tp['x'], vtop + .05, Tp['z0'], .08, .1, r2=.07, verts=20)
tube('tap', 'brass', [(Tp['x'], vtop, Tp['z0']), (Tp['x'], vtop + Tp['h'] - .25, Tp['z0']), (Tp['x'], vtop + Tp['h'], Tp['z0'] + .2),
                      (Tp['x'], vtop + Tp['h'] - .05, Tp['z1'] - .12), (Tp['x'], vtop + Tp['h'] - .35, Tp['z1'])], .04)
o = cyl('tap-lever', 'brass', Tp['x'] + .16, vtop + .5, Tp['z0'], .02, .32, verts=8); o.rotation_euler = (0, 1.1, 0)
# On the counter, at its east end past the bowl (she drinks and sits at its
# west half, clipping.mjs): a stone dish with a cream soap, a little vase of twigs.
dx, dz = Vn['x1'] - .3, Vn['z1'] - .25
box('dish', 'travertine', dx - .17, dx + .17, vtop, vtop + .06, dz - .12, dz + .12, bevel=.02)
box('soap', 'towel', dx - .11, dx + .11, vtop + .06, vtop + .15, dz - .07, dz + .07, bevel=.04, segs=3)
vx, vz = Vn['x1'] - .28, Vn['z0'] + .3
lathe('vase', 'travertine', vx, vtop, vz, [(.01, 0), (.13, 0), (.18, .12), (.17, .26), (.08, .4), (.07, .48), (.05, .47), (.06, .4), (.01, .38)], segs=24)
random.seed(7)
for k in range(3):
    ln, rz, rx = 1.0 + k * .25, (k - 1) * .35, -.1 + k * .1
    tip = Vector((0, 0, ln)); tip.rotate(__import__('mathutils').Euler((rx, rz, 0)))
    c = cyl('twig', 'walnut', vx + tip.x / 2, vtop + .45 + tip.z / 2, vz - tip.y / 2, .012, ln, verts=5, bake=False)
    c.rotation_euler = (rx, rz, 0)
    for j in range(5):
        f = .4 + j * .13; p = P(vx + tip.x * f, vtop + .45 + tip.z * f, vz - tip.y * f)
        lf = sphere('leaf', 'leaf', 0, 0, 0, .05, bake=False, segs=6); lf.location = p + Vector(((j % 2 - .5) * .07, 0, 0)); lf.scale = (1, .35, 1.6)
# The mirror: rounded, in a slim brass frame, on the wall over the vanity.
mc, my = (Vn['x0'] + Vn['x1']) / 2, 5.2
plate('mirror-frame', 'brass', mc, my, 2.5, 3.2, 5, ZN, ZN + .07)
plate('mirror', 'mirror', mc, my, 2.32, 3.02, 5, ZN + .07, ZN + .075, bake=False)
SCONCES = []
for sx in (-1, 1):
    x = mc + sx * 1.65
    cyl('sconce-plate', 'brass', x, my + .3, ZN + .02, .12, .04, verts=20).rotation_euler = (pi / 2, 0, 0)
    box('sconce-arm', 'brass', x - .025, x + .025, my + .27, my + .33, ZN, ZN + .38)
    for y in (my + .02, my + .58):
        cyl('sconce-cup', 'brass', x, y - .2, ZN + .38, .05, .1, verts=12)
        sphere('sconce-globe', 'opal', x, y, ZN + .38, .2, segs=24)
        SCONCES.append(P(x, y, ZN + .38))
    box('sconce-stem', 'brass', x - .02, x + .02, my - .2, my + .38, ZN + .36, ZN + .4)

# ---------------------------------------------------------------- the rest
# The toilet against the east wall: a cistern, the pan on its foot, the seat
# and lid down, a brass button.
Tl = A['toilet']; tmz = (Tl['z0'] + Tl['z1']) / 2
box('cistern', 'porcelain', Tl['x1'] - .55, Tl['x1'], 1.35, 2.6, Tl['z0'] + .05, Tl['z1'] - .05, bevel=.08, segs=4)
box('cistern-lid', 'porcelain', Tl['x1'] - .6, Tl['x1'], 2.6, 2.7, Tl['z0'], Tl['z1'], bevel=.04, segs=3)
cyl('flush', 'brass', Tl['x1'] - .3, 2.72, tmz, .07, .04, verts=16)
loft('pan', 'porcelain', Tl['x0'] + .72, tmz, [(0, .32, .27), (.3, .36, .3), (.6, .5, .4), (Tl['seat'] - .1, .62, .5)], n=2.2, segs=40)
loft('seat', 'porcelain', Tl['x0'] + .76, tmz, [(Tl['seat'] - .1, .65, .53), (Tl['seat'] - .03, .66, .54), (Tl['seat'], .64, .52)], n=2.2, segs=40)
loft('lid', 'porcelain', Tl['x0'] + .78, tmz, [(Tl['seat'], .62, .5), (Tl['seat'] + .05, .62, .5), (Tl['seat'] + .07, .6, .48)], n=2.2, segs=40)
# The roll's holder (brass); the roll itself is the app's (it unrolls).
R = A['roll']
o = cyl('roll-arm', 'brass', X1 - .1, R['y'], R['z'] - .2, .04, .2, verts=12); o.rotation_euler = (0, pi / 2, 0)
o = cyl('roll-rod', 'brass', R['x'], R['y'], R['z'], .025, .44, verts=12); o.rotation_euler = (pi / 2, 0, 0)
o = cyl('roll', 'paper', R['x'], R['y'], R['z'], R['r'], .36, verts=20, bake=False); o.rotation_euler = (pi / 2, 0, 0)
# The rail on the east wall by the tub, a cream towel folded over it.
Rl = A['rail']; rx = X1 - .22
o = cyl('rail', 'brass', rx, Rl['y'], (Rl['z0'] + Rl['z1']) / 2, .035, Rl['z1'] - Rl['z0'] + .2, verts=12); o.rotation_euler = (pi / 2, 0, 0)
for z in (Rl['z0'] - .05, Rl['z1'] + .05): box('rail-post', 'brass', rx, X1, Rl['y'] - .03, Rl['y'] + .03, z - .03, z + .03)
tw, tz = Rl['z1'] - Rl['z0'] - .3, (Rl['z0'] + Rl['z1']) / 2
box('towel', 'towel', rx - .1, rx - .02, Rl['y'] - 1.45, Rl['y'] + .02, tz - tw / 2, tz + tw / 2, bevel=.03, segs=3)
box('towel', 'towel', rx + .03, rx + .1, Rl['y'] - 1.15, Rl['y'] + .02, tz - tw / 2, tz + tw / 2, bevel=.03, segs=3)
box('towel', 'towel', rx - .1, rx + .1, Rl['y'], Rl['y'] + .1, tz - tw / 2, tz + tw / 2, bevel=.04, segs=3)
# Her mat (where she naps): a deep cream shag, its edge soft.
Mt = A['mat']
# (Thin: she naps at floor height on it, clipping.mjs.)
box('mat', 'shag', Mt['x0'], Mt['x1'], 0, .04, Mt['z0'], Mt['z1'], bevel=.015, segs=2)
# The travertine stool by the tub's end, in the corner by the vanity
# (inside the space she keeps clear of the tub and vanity), a folded towel on it.
sx, sz = 11.55, -8.4
for k in range(4):
    a = k * pi / 2 + pi / 4
    cyl('stool', 'travertine', sx + cos(a) * .12, .55, sz + sin(a) * .12, .19, 1.1, verts=24)
cyl('stool-top', 'travertine', sx, 1.15, sz, .32, .1, verts=32)
box('stool-towel', 'towel', sx - .24, sx + .24, 1.2, 1.36, sz - .2, sz + .2, bevel=.06, segs=3)
# The snake plant in the corner between the vanity and the tub.
Pl = A['plant']
cyl('pot', 'travertine', Pl['x'], .25, Pl['z'], .24, .5, r2=.19, verts=24)
for i in range(9):
    a, hh = i * 2.4, 1.4 + (i % 4) * .35
    o = box('blade', 'leaf', Pl['x'] - .05, Pl['x'] + .05, .45, .45 + hh, Pl['z'] - .01, Pl['z'] + .01, bake=False)
    o.rotation_euler = (.08 + (i % 3) * .05, 0, a)

# ---------------------------------------------------------------- UVs, light
prepare(X0, X1, ZN, ZS, TH, 'stone')
bg = sky()
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); col.objects.link(sun)
moon = bpy.data.objects.new('moon', bpy.data.lights.new('moon', 'SUN')); col.objects.link(moon)
lamps = []
for i, p in enumerate(SCONCES):
    l = bpy.data.lights.new(f'sconce{i}', 'POINT'); l.shadow_soft_size = .2; l.color = (1, .8, .56)
    o = bpy.data.objects.new(f'sconce{i}', l); o.location = p + Vector((0, -.25, 0)); col.objects.link(o); lamps.append(o)
# (The sky's light through the glass, filling it.)
portal = bpy.data.lights.new('glass', 'AREA'); portal.shape = 'RECTANGLE'; portal.size = gw; portal.size_y = G['h']
pobj = bpy.data.objects.new('glass-light', portal); pobj.location = P(gx, G['h'] / 2, ZN - .02)
pobj.rotation_euler = (pi / 2, 0, 0); col.objects.link(pobj)

def set_time(night):
    # Afternoon: a low warm sun from the north-west through the glass, across
    # the tub and her mat; blue sky light. Night: the sconces, the glow under
    # the vanity, the downlights faint, a little moonlight.
    sun.data.energy = 0 if night else 5.5
    sun.data.color = (1, .82, .62); sun.data.angle = math.radians(3)
    sun.rotation_euler = Vector((-.35, .75, .62)).to_track_quat('Z', 'Y').to_euler()
    moon.data.energy = .12 if night else 0; moon.data.color = (.55, .65, 1)
    moon.rotation_euler = Vector((.3, .8, .5)).to_track_quat('Z', 'Y').to_euler()
    portal.energy = 30 if night else 1400; portal.color = (.4, .5, .9) if night else (1, .93, .84)
    for l in lamps: l.data.energy = 90 if night else 0
    bsdf('glow').inputs['Emission Strength'].default_value = 8 if night else 0
    bsdf('beyond').inputs['Emission Strength'].default_value = .03 if night else .12
    bsdf('view').inputs['Emission Strength'].default_value = .04 if night else 1.2
    bsdf('opal').inputs['Emission Strength'].default_value = 3 if night else 0
    bg.inputs['Color'].default_value = (.01, .012, .02, 1) if night else (.55, .7, 1, 1)
    bg.inputs['Strength'].default_value = .2 if night else 1.5
    scene.view_settings.exposure = .5 if night else .85

# ---------------------------------------------------------------- render
cy = render_setup(FAST)
# About the app's Room view: from the south wall by the middle, at a
# person's eye height, looking north: the vanity on the left, the tub under
# the glass, the toilet on the right.
camera(P(10.6, 4.8, -.7), P(12.9, 2.6, -9.9), 14)

os.makedirs(QA, exist_ok=True); os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'bathroom.blend'))
if 'stills' in ARGS: stills(set_time, QA)
if 'bake' in ARGS:
    maps = bake('bathroom', OUT, set_time, FAST)
    phone_preview(maps, set_time, (sun, moon, pobj, *lamps), bg, QA)
