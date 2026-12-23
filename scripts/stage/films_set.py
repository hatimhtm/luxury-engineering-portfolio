"""The FILMS stage of the /reel page: painted letters on a cyclorama, with props from the Shorts.
A picture:   blender -b --python films_set.py -- OUTDIR --layout wide|tall --mode preview [--light day|night|screen] [--w 960]
The light:   blender -b --python films_set.py -- OUTDIR --layout wide|tall --mode bake --mesh 1     (then pack.py)
The faults:  blender -b --python films_set.py -- OUTDIR --layout wide|tall --mode check     (what runs through what, what floats, faces on one plane)
The jet:     blender -b --python films_set.py -- OUTDIR --mode jet
Four things move on the page and have their own meshes: the vault door, its handle, the slab over the hole and the ladder. They are lit twice,
shut and open (POSE), and the page mixes the two as they move. The warm lamps (vault, hole, picture) are a layer of light of their own.
FILM_SETS names the folders of the films' own sets, which are not in this repo. clash700.ttf, the site's display face at weight 700
with its overlaps removed, stands beside this file."""
import bpy, bmesh, sys, os, math, random
from mathutils import Vector, Matrix, Euler
argv = sys.argv[sys.argv.index("--") + 1:]
OUT = os.path.abspath(os.path.expanduser(argv[0])); os.makedirs(OUT, exist_ok=True)
def opt(n, d, c=str): return c(argv[argv.index(n) + 1]) if n in argv else d
LAYOUT, MODE, LIGHT, W = opt("--layout", "wide"), opt("--mode", "preview"), opt("--light", "day"), opt("--w", 960, int)
SAMPLES = opt("--samples", 64, int)
HERE = os.path.dirname(os.path.abspath(__file__))
for p in filter(None, os.environ.get("FILM_SETS", "").split(":")): sys.path.insert(0, p)   # the folders holding the films' own sets: the vault, the painting, the airliner
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
COLL = bpy.data.collections.new("Set"); sc.collection.children.link(COLL)

def pmat(name, col, rough=0.6, metal=0.0, emit=None, es=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if emit: b.inputs["Emission Color"].default_value = (*emit, 1); b.inputs["Emission Strength"].default_value = es
    return m
PAINT = opt("--paint", "blue")
PLASTER = pmat("Plaster", {"white": (0.83, 0.815, 0.785), "blue": (0.035, 0.085, 0.62), "red": (0.70, 0.075, 0.035)}[PAINT], 0.72 if PAINT == "white" else 0.42)
STAGE = pmat("Stage", (0.74, 0.725, 0.695), 0.55)
BLACK = pmat("Bezel", (0.012, 0.012, 0.014), 0.35)
CONC = pmat("Concrete", (0.30, 0.285, 0.265), 0.9)
STEEL = pmat("LadderSteel", (0.32, 0.33, 0.34), 0.38, 1.0)

def new(name, me, mats):
    ob = bpy.data.objects.new(name, me); COLL.objects.link(ob)
    for m in mats: me.materials.append(m)
    return ob
def box(name, lo, hi, m, bev=0.0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    lo, hi = Vector(lo), Vector(hi)
    for v in bm.verts: v.co = Vector([lo[i] + (v.co[i] + 0.5) * (hi[i] - lo[i]) for i in range(3)])
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=3, affect="EDGES", profile=0.5)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return new(name, me, [m])
FONT = bpy.data.fonts.load(os.path.join(HERE, "clash700.ttf"))
def letter(ch, x, y, z, cap, depth, rot):
    """a letter standing on z, its left edge at x, turned about its own middle"""
    cu = bpy.data.curves.new("L_" + ch, "FONT"); cu.font = FONT; cu.body = ch; cu.size = 1.0; cu.resolution_u = 10
    o = bpy.data.objects.new("tmp", cu); COLL.objects.link(o); bpy.context.view_layer.update()
    vs = [v.co for v in o.to_mesh().vertices]; h = max(v.y for v in vs) - min(v.y for v in vs); o.to_mesh_clear()
    s = cap / h
    cu.size = s; cu.extrude = depth / 2 - 0.03; cu.bevel_depth = 0.03; cu.bevel_resolution = 3
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0008); bm.to_mesh(me); bm.free()   # face and bevel are one skin: no seam in the light map
    for p in me.polygons: p.use_smooth = abs(p.normal.z) < 0.999
    me.set_sharp_from_angle(angle=math.radians(40))
    me.materials.clear(); ob = new("Letter_" + ch, me, [PLASTER])
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]
    cx = (min(xs) + max(xs)) / 2
    me.transform(Matrix.Rotation(math.pi / 2, 4, "X") @ Matrix.Translation((-cx, -min(ys), 0)))
    wd = max(xs) - min(xs)
    ob.location = (x + wd / 2, y, z); ob.rotation_euler = (0, 0, math.radians(rot))
    return ob, wd

def squeeze(v, a, b, m0, m1, t0, t1):
    if v < m0: return (v - a) / (m0 - a) * t0
    if v > m1: return t1 + (v - m1) / (b - m1) * (1 - t1)
    return t0 + (v - m0) / (m1 - m0) * (t1 - t0)
def stage(front, back, half, wall_h, r, hole=None, z=0.0):
    prof = [(-front, 0.0)] + [(-front + (front + back - r) * i / 40, 0.0) for i in range(1, 41)]
    prof += [(back - r + r * math.sin(a), r - r * math.cos(a)) for a in [math.pi / 2 * i / 24 for i in range(1, 25)]]
    prof += [(back, r + (wall_h - r) * i / 8) for i in range(1, 9)]
    n = 60; V = []; F = []
    for i in range(n + 1):
        for (y, zz) in prof: V.append((-half + 2 * half * i / n, y, zz))
    k = len(prof)
    for i in range(n):
        for j in range(k - 1): F.append((i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1))
    me = bpy.data.meshes.new("Stage"); me.from_pydata(V, [], F); ob = new("Stage", me, [STAGE])
    for p in me.polygons: p.use_smooth = True
    if hole:
        x0, x1, y0, y1 = hole
        for co, no in (((x0, 0, 0), (1, 0, 0)), ((x1, 0, 0), (1, 0, 0)), ((0, y0, 0), (0, 1, 0)), ((0, y1, 0), (0, 1, 0))):
            bm = bmesh.new(); bm.from_mesh(me)
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, dist=1e-6)
            bm.to_mesh(me); bm.free()
        bm = bmesh.new(); bm.from_mesh(me)
        kill = [f for f in bm.faces if x0 < f.calc_center_median().x < x1 and y0 < f.calc_center_median().y < y1 and f.calc_center_median().z < 0.01]
        bmesh.ops.delete(bm, geom=kill, context="FACES"); bm.to_mesh(me); bm.free()
    # one flat map of the sheet: across, and along its curve
    uv = me.uv_layers.new(name="Bake"); L0 = -front; flat = front + back - r; arc = r * math.pi / 2; tot = flat + arc + wall_h - r
    for lo in me.loops:
        c = me.vertices[lo.vertex_index].co
        if c.z < 1e-5: s = c.y + front
        elif c.y < back - 1e-5: s = flat + r * math.asin(max(-1, min(1, (c.y - (back - r)) / r)))
        else: s = flat + arc + c.z - r
        uv.data[lo.index].uv = (squeeze(c.x, -half, half, -FX, FX, 0.06, 0.94), squeeze(s, 0, tot, FY[0] + front, FY[1] + front, 0.04, 0.80))
    return ob

# ---- layouts
BLOCK = None
if LAYOUT == "wide":
    CAP, DEP, X0, GAP, SCREEN_H = 2.45, 0.95, -6.72, 0.15, 4.05
    parts = [("F", 0.15, 10), ("I", 0.45, -4), ("L", 0.10, 6), ("M", -0.10, -3), ("S", 0.05, -12)]
    CAM, AIM, LENS = (1.1, -14.4, 2.35), (0.12, 0.0, 1.50), 35.0
    HOLE = (4.35, 5.25, -2.45, -1.55); half, front, back, wall, rad = 14.0, 13.0, 6.0, 9.0, 3.5
    FX, FY = 8.2, (-8.0, 3.0)
    JETAT, JETROT, JS = (2.6, -0.6, 3.75), (-16, -6, 14), 2.7 / 46.0
    res = (W, int(W * 0.625)); LOOK = [(1.1, -14.4, 2.35), (2.1, -14.4, 2.35), (0.1, -14.4, 2.35), (1.1, -14.4, 2.8), (1.7, -11.6, 3.9), (-0.5, -11.6, 3.9)]
else:
    CAP, DEP, X0, GAP, SCREEN_H = 1.66, 0.75, -2.98, 0.12, 5.0
    parts = [("L", -1.75, 6), ("M", -1.95, -3), ("S", -1.80, -10)]
    BLOCK = (-3.6, 3.6, -1.15, 2.6, 1.72)
    TOP = dict(cap=2.42, dep=0.95, fx=-3.0, fy=0.15, frot=9, sx=1.42, sy=0.35, srot=-5)
    CAM, AIM, LENS = (0.9, -21.0, 5.0), (0.0, 0.0, 2.95), 56.0
    HOLE = (1.15, 2.00, -4.75, -3.95); half, front, back, wall, rad = 9.0, 19.0, 7.0, 14.0, 3.5
    FX, FY = 4.6, (-11.0, 1.0)
    JETAT, JETROT, JS = (-1.75, -0.9, 5.45), (-20, -8, 20), 2.5 / 46.0
    res = (W, int(W * 1.95)); LOOK = [(0.9, -21.0, 5.0), (1.8, -21.0, 5.0), (0.0, -21.0, 5.0), (1.5, -18.0, 6.6), (-0.1, -18.0, 6.6)]
G = {}
for ch, y, rot in parts:
    x = X0 if ch == parts[0][0] else x
    if ch == "I":
        w = SCREEN_H * 9 / 16
        G["I"] = dict(x=x + w / 2 + 0.05, y=y, w=w, rot=rot); x += w + 0.10 + GAP
    else:
        ob, wd = letter(ch, x, y, 0.0, CAP, DEP, rot); G[ch] = dict(ob=ob, x=x + wd / 2, w=wd, y=y, rot=rot); x += wd + GAP
if BLOCK:
    x0, x1, y0, y1, zt = BLOCK
    box("Block", (x0, y0, 0), (x1, y1, zt), STAGE, 0.03)
    ob, wd = letter("F", TOP["fx"], TOP["fy"], zt, TOP["cap"], TOP["dep"], TOP["frot"]); G["F"] = dict(ob=ob, x=TOP["fx"] + wd / 2, w=wd, y=TOP["fy"], rot=TOP["frot"])
    G["I"] = dict(x=TOP["sx"], y=TOP["sy"], w=SCREEN_H * 9 / 16, rot=TOP["srot"])
BZ = BLOCK[4] if BLOCK else 0.0
print("WORD ends at", x, {k: (round(v["x"], 2), round(v["w"], 2)) for k, v in G.items()})
ST_OB = stage(front, back, half, wall, rad, (HOLE[0] - 0.04, HOLE[1] + 0.04, HOLE[2] - 0.04, HOLE[3] + 0.04))   # its cut edge ends inside the lip

# the screen: a slab that stands on the floor; its picture is a separate, live object on the page
i = G["I"]; T = Matrix.Translation((i["x"], i["y"], BZ)) @ Matrix.Rotation(math.radians(i["rot"]), 4, "Z")
slab = box("ScreenSlab", (-i["w"] / 2 - 0.05, -0.09, 0.0), (i["w"] / 2 + 0.05, 0.09, SCREEN_H + 0.10), BLACK, 0.03); slab.matrix_world = T
me = bpy.data.meshes.new("Picture"); me.from_pydata([(-i["w"] / 2, -0.0915, 0.05), (i["w"] / 2, -0.0915, 0.05), (i["w"] / 2, -0.0915, 0.05 + SCREEN_H), (-i["w"] / 2, -0.0915, 0.05 + SCREEN_H)], [], [(0, 1, 2, 3)])
uv = me.uv_layers.new(name="UVMap")
for k, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[k].uv = c
PICM = pmat("Picture", (0, 0, 0), 0.4, 0, (1, 1, 1), 0.0); pic = new("Picture", me, [PICM]); pic.matrix_world = T

# ---- F: the Antwerp vault door, mirrored so its face turns to the camera, ajar on a lit vault of gold
import antwerp_vault_2003 as AV
before = set(bpy.data.objects)
piv = bpy.data.objects.new("DoorPivot", None); COLL.objects.link(piv); piv.location = (AV.LEAF_X0, AV.FRONT_Y, 0)
kids = [AV.door_leaf(COLL)]
bez, wheel = AV.combination_dial(COLL); hnd = AV.spoke_handle(COLL); kh = AV.keyhole_plate(COLL)
for o, (a, b) in ((bez, AV.DIAL), (wheel, AV.DIAL), (hnd, AV.HUB), (kh, AV.KEYHOLE)): o.location = (a - AV.LEAF_X0, 0, b); kids.append(o)
hnd.rotation_euler = (0, math.radians(20), 0)
for k_, f in enumerate(AV.BOLT_FRAC):
    b_ = AV.bolt(COLL, "Bolt%d" % k_); b_.location = (AV.LEAF_W - 0.04 - 0.034, 0.25, AV.LEAF_Z1 - f * AV.LEAF_H); kids.append(b_)
for o in kids: o.parent = piv
DOOR_OPEN, DOOR_SHUT = 104.0, 0.0
door_root = bpy.data.objects.new("DoorRoot", None); COLL.objects.link(door_root)
for o in set(bpy.data.objects) - before:
    if o.parent is None and o is not door_root: o.parent = door_root
fw = AV.FRAME_X1 - AV.FRAME_X0; fcx = (AV.FRAME_X0 + AV.FRAME_X1) / 2; FDEP = TOP["dep"] if BLOCK else DEP
F = G["F"]; FT = Matrix.Translation((F["x"], F["y"], BZ)) @ Matrix.Rotation(math.radians(F["rot"]), 4, "Z")
# the opening under the letter's arm, measured on the letter itself
fv = [v.co for v in F["ob"].data.vertices]; fx1 = max(v.x for v in fv)
ARM_END = max(v.x for v in fv if 0.3 < v.z / (TOP["cap"] if BLOCK else CAP) < 0.6); FOOT = [v for v in fv if v.z < 0.05]; STEM = max(v.x for v in FOOT)
ARM_Z = min(v.z for v in fv if v.x > STEM + 0.1)
JW, GAP_D = 0.046, 0.006                                             # the frame's width, and the air round the leaf
DS = (ARM_Z - 0.078 - JW - GAP_D) / AV.LEAF_Z1; DX = (STEM + ARM_END) / 2 - 0.02; YF = -FDEP / 2 + 0.12      # a hand's width of wall over the frame; the wall stands back from the letter's face
LW, LH = AV.LEAF_W * DS, AV.LEAF_Z1 * DS; ox0, ox1, oz = DX - LW / 2 - GAP_D, DX + LW / 2 + GAP_D, LH + GAP_D      # the doorway
print("F opening: stem", round(STEM, 3), "arm end", round(ARM_END, 3), "arm underside", round(ARM_Z, 3), "door scale", round(DS, 4), "frame top", round(oz + JW, 3))
DM = FT @ Matrix.Translation((DX, YF - AV.FRONT_Y * DS, 0)) @ Matrix.Diagonal((DS, DS, DS, 1)) @ Matrix.Translation((-fcx, 0, 0))
door_root.matrix_world = DM
# the strongroom fills the arch: a wall with a doorway, a side and a back, its top and left edge a little way inside the letter
PROUD, RY0, RY1, RH = 0.018, YF + 0.19, FDEP / 2 - 0.10, ARM_Z - 0.03                            # how far the frame stands out of the wall; the room behind it
BX0, BX1 = STEM - 0.02, ARM_END - 0.07; RX0, RX1 = BX0 + 0.05, BX1 - 0.03
def sheets_of(name, quads, m, bev=0.0):
    bm = bmesh.new()
    for q in quads: bm.faces.new([bm.verts.new(c) for c in q])
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if bev:
        bm.normal_update(); bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > 0.5], offset=bev, segments=2, affect="EDGES", profile=0.5)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = new(name, me, [m]); o.matrix_world = FT; return o
def ring(x0, x1, z1, X0, X1, Z1, y):
    """a wall at depth y from X0 to X1 and up to Z1, with a doorway from x0 to x1 and up to z1"""
    return [[(X0, y, 0), (x0, y, 0), (x0, y, z1), (X0, y, z1)], [(x1, y, 0), (X1, y, 0), (X1, y, z1), (x1, y, z1)],
            [(X0, y, z1), (x0, y, z1), (x0, y, Z1), (X0, y, Z1)], [(x0, y, z1), (x1, y, z1), (x1, y, Z1), (x0, y, Z1)], [(x1, y, z1), (X1, y, z1), (X1, y, Z1), (x1, y, Z1)]]
yw, yb, top = YF + PROUD, FDEP / 2 - 0.08, ARM_Z + 0.02; e_ = 0.014
bk_ = sheets_of("Bank", ring(ox0 - JW + e_, ox1 + JW - e_, oz + JW - e_, BX0, BX1, top, yw) + [[(BX1, yw, 0), (BX1, yb, 0), (BX1, yb, top), (BX1, yw, top)], [(BX1, yb, 0), (BX0, yb, 0), (BX0, yb, top), (BX1, yb, top)],
                [(BX0, yw, top), (BX1, yw, top), (BX1, yb, top), (BX0, yb, top)]], STAGE)
for f in bk_.data.polygons:                                               # they look outwards
    if (f.center.y < yw + 1e-4 and f.normal.y > 0) or (f.center.x > BX1 - 1e-4 and f.normal.x < 0): f.flip()
# the frame: one clean piece, round the doorway and through the thickness of the wall
X0, X1, Z1 = ox0 - JW, ox1 + JW, oz + JW; ya, yc = YF, RY0 + 0.012
fr = sheets_of("DoorFrame", [[(X0, ya, 0), (ox0, ya, 0), (ox0, ya, oz), (X0, ya, Z1)], [(ox1, ya, 0), (X1, ya, 0), (X1, ya, Z1), (ox1, ya, oz)], [(X0, ya, Z1), (ox0, ya, oz), (ox1, ya, oz), (X1, ya, Z1)],
                [(X0, ya, 0), (X0, ya, Z1), (X0, yw + 0.02, Z1), (X0, yw + 0.02, 0)], [(X1, ya, 0), (X1, yw + 0.02, 0), (X1, yw + 0.02, Z1), (X1, ya, Z1)], [(X0, ya, Z1), (X1, ya, Z1), (X1, yw + 0.02, Z1), (X0, yw + 0.02, Z1)],
                [(ox0, ya, 0), (ox0, yc, 0), (ox0, yc, oz), (ox0, ya, oz)], [(ox1, ya, 0), (ox1, ya, oz), (ox1, yc, oz), (ox1, yc, 0)], [(ox0, ya, oz), (ox0, yc, oz), (ox1, yc, oz), (ox1, ya, oz)]], AV.mat("door"), 0.004)
if fr.data.polygons[0].normal.y > 0 or min((f for f in fr.data.polygons), key=lambda f: f.center.y).normal.y > 0:
    for f in fr.data.polygons: f.flip()
# inside: one closed room, wider than the door, so its light comes out through the doorway only
room = sheets_of("Strongroom", ring(ox0 - 0.004, ox1 + 0.004, oz + 0.004, RX0, RX1, RH, RY0) + [[(RX0, RY1, 0), (RX1, RY1, 0), (RX1, RY1, RH), (RX0, RY1, RH)], [(RX0, RY0, 0), (RX0, RY1, 0), (RX0, RY1, RH), (RX0, RY0, RH)],
                [(RX1, RY1, 0), (RX1, RY0, 0), (RX1, RY0, RH), (RX1, RY1, RH)], [(RX0, RY0, RH), (RX0, RY1, RH), (RX1, RY1, RH), (RX1, RY0, RH)], [(RX0, RY0, 0.003), (RX1, RY0, 0.003), (RX1, RY1, 0.003), (RX0, RY1, 0.003)]], pmat("Strongroom", (0.40, 0.35, 0.28), 0.75))
mid = Vector(((RX0 + RX1) / 2, (RY0 + RY1) / 2, RH / 2))
for f in room.data.polygons:
    if f.normal.dot(mid - f.center) < 0: f.flip()
GOLD = pmat("Gold", (1.0, 0.72, 0.29), 0.24, 1.0)
rnd = random.Random(3)
bw, bd, bh = 0.165, 0.074, 0.050
def bar_at(M, name="Bar"):
    b = box(name, (-bw / 2, -bd / 2, 0), (bw / 2, bd / 2, bh), GOLD, 0.008); b.matrix_world = M; return b
# stacks against the back wall, and a low one in front of them
pit, back_y = bw + 0.012, RY1 - 0.055; n_c = int((RX1 - RX0 - 0.06) / pit); high = [6, 8, 7, 9, 6, 8]
for c in range(n_c):
    for lay in range(high[c % 6]):
        bar_at(FT @ Matrix.Translation(((RX0 + RX1) / 2 + (c - (n_c - 1) / 2) * pit, back_y - (lay % 2) * 0.005, 0.004 + lay * (bh + 0.0005))) @ Matrix.Rotation(rnd.uniform(-0.03, 0.03), 4, "Z"))
for c, n_ in enumerate((3, 2)):
    for lay in range(n_): bar_at(FT @ Matrix.Translation((DX + 0.10 - c * pit, back_y - 0.105 - (lay % 2) * 0.004, 0.004 + lay * (bh + 0.0005))) @ Matrix.Rotation(rnd.uniform(-0.04, 0.04), 4, "Z"))
# the hinge: the door turns about it, so its meshes are kept in this frame (metres, no scale)
HINGE = FT @ Matrix.Translation((DX + (AV.LEAF_X0 - fcx) * DS, YF, 0)); SWEEP = math.hypot(0.95 * DS, 0.30 * DS)
# three bars that never made it out, beyond the reach of the door
hx_ = DX + (AV.LEAF_X0 - fcx) * DS
for (ax, ay, lv, r_) in ((hx_ + SWEEP + 0.135, YF - 0.10, 0, 0.16), (hx_ + SWEEP + 0.125, YF - 0.20, 0, -0.08), (hx_ + SWEEP + 0.14, YF - 0.15, 1, 0.6)):
    bar_at(FT @ Matrix.Translation((ax, ay, lv * (bh + 0.0005) + 0.001)) @ Matrix.Rotation(r_, 4, "Z"))
Lp = bpy.data.lights.new("VaultLamp", "POINT"); Lp.color = (1.0, 0.74, 0.42); Lp.shadow_soft_size = 0.06
lp = bpy.data.objects.new("VaultLamp", Lp); COLL.objects.link(lp); lp.matrix_world = FT @ Matrix.Translation((DX + 0.04, RY0 + 0.13, RH - 0.09))

# ---- L: the Mona Lisa in her frame, standing on its foot
import louvre_1911 as LV
ml = LV.mona_lisa(COLL, res=0.0045, with_glass=False)
Ls = G["L"]; LT = Matrix.Translation((Ls["x"], Ls["y"], 0)) @ Matrix.Rotation(math.radians(Ls["rot"]), 4, "Z")
foot = [v.co for v in Ls["ob"].data.vertices]; foot_z = sorted(set(round(v.z, 3) for v in foot if v.x > Ls["w"] / 2 - 0.05))[-1]
print("L foot top", foot_z, "frame", LV.FRAME_W, LV.FRAME_H)
MS = 0.56 * CAP / LV.FRAME_H
MR = LT @ Matrix.Translation((0.11 * CAP, 0.10, foot_z)) @ Matrix.Rotation(math.radians(-7), 4, "X") @ Matrix.Translation((0, 0, LV.FRAME_H * MS / 2))
ml["root"].matrix_world = MR @ Matrix.Scale(MS, 4); bpy.context.view_layer.update()
low = min((ml["frame"].matrix_world @ v.co).z for v in ml["frame"].data.vertices); LIFT = foot_z - low + 0.001
MR = Matrix.Translation((0, 0, LIFT)) @ MR; ml["root"].matrix_world = MR @ Matrix.Scale(MS, 4); bpy.context.view_layer.update()
print("picture lifted", round(LIFT, 4), "to stand on", round(foot_z, 3))
PH = LV.FRAME_H * MS / 2; inv_ = MR.inverted(); fy = [(inv_ @ (ml["frame"].matrix_world @ v.co)).y for v in ml["frame"].data.vertices]; FY0, FY1 = min(fy), max(fy)
WOOD = pmat("Strut", (0.16, 0.095, 0.05), 0.6); BRASS = pmat("Brass", (0.78, 0.56, 0.26), 0.28, 1.0)

# ---- the floor of S: El Chapo's shaft, its ladder and the slab pushed aside
hx0, hx1, hy0, hy1 = HOLE; D = 2.2; RIM = 0.035
g = 0.03; sz = -0.085                                   # the walls start under the lip and stand back from it: no two faces share a plane
bm = bmesh.new()
V = [bm.verts.new(c) for c in ((hx0 - g, hy0 - g, sz), (hx1 + g, hy0 - g, sz), (hx1 + g, hy1 + g, sz), (hx0 - g, hy1 + g, sz), (hx0 - g, hy0 - g, -D), (hx1 + g, hy0 - g, -D), (hx1 + g, hy1 + g, -D), (hx0 - g, hy1 + g, -D))]
for a, b, c, d in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)): bm.faces.new((V[a], V[b], V[c], V[d]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
me = bpy.data.meshes.new("Shaft"); bm.to_mesh(me); bm.free(); new("Shaft", me, [CONC])
t = 0.075
def lip():
    """one concrete ring round the hole, its edges rounded, no joints"""
    bm = bmesh.new(); r = lambda e, z: [bm.verts.new(c) for c in ((hx0 - e, hy0 - e, z), (hx1 + e, hy0 - e, z), (hx1 + e, hy1 + e, z), (hx0 - e, hy1 + e, z))]
    A, B, C, E = r(t, -0.10), r(t, RIM), r(0, RIM), r(0, -0.10)
    for P, Q in ((A, B), (B, C), (C, E)):
        for k in range(4): bm.faces.new((P[k], P[(k + 1) % 4], Q[(k + 1) % 4], Q[k]))
    es = [e for e in bm.edges if e.verts[0].co.z > 0 and e.verts[1].co.z > 0 and not (len(e.link_faces) == 2 and all(abs(f.normal.z) > 0.9 for f in e.link_faces))]
    bm.normal_update(); es = [e for e in es if e.calc_face_angle(0) > 0.5]
    bmesh.ops.bevel(bm, geom=es, offset=0.007, segments=2, affect="EDGES", profile=0.5)
    me = bpy.data.meshes.new("Rim"); bm.to_mesh(me); bm.free(); return new("Rim", me, [CONC])
lip()
def cyl(name, a, b, r, m, seg=16):
    a, b = Vector(a), Vector(b); d = b - a; bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=d.length)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = len(p.vertices) == 4
    o = new(name, me, [m]); o.matrix_world = Matrix.Translation((a + b) / 2) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4(); return o
lx, ly, tilt = (hx0 + hx1) / 2 - 0.02, hy1 - 0.030, 0.10       # it leans on the far lip of the hole
def lad(s, z): return (lx + s * 0.19, ly + tilt * (z - 0.0) * 0.9, z)
for s in (-1, 1): cyl("Rail", lad(s, -D + 0.03), lad(s, 0.92), 0.022, STEEL)
for k in range(12): z = -D + 0.18 + k * 0.265; cyl("Rung%d" % k, lad(-1, z), lad(1, z), 0.014, STEEL)
# the slab: it slides off to the left, and tips off the lip once its middle is past the edge (engine.ts has the same few lines)
SB = 0.49; sl = box("FloorSlab", (-SB, -SB, 0), (SB, SB, 0.085), CONC, 0.012)
SLIDE = dict(x0=(hx0 + hx1) / 2, y=(hy0 + hy1) / 2, z=RIM + 0.001, edge=hx0 - t, out=0.24, yaw=13.0, half=SB, dy=-0.10)
def slab_pose(u):
    S = SLIDE; x = S["x0"] + (S["edge"] - S["out"] - S["x0"]) * u; yaw = math.radians(S["yaw"]) * u * u; y = S["y"] + S["dy"] * u
    over = S["edge"] - x; reach = over + S["half"] * (math.cos(yaw) + math.sin(yaw)); k = min(1.0, max(0.0, over / 0.16)); k = k * k * (3 - 2 * k)
    tip = math.asin(min(1.0, S["z"] / reach)) * k if over > 0 else 0.0
    return Matrix.Translation((S["edge"], y, S["z"])) @ Matrix.Rotation(-tip, 4, "Y") @ Matrix.Translation((x - S["edge"], 0, 0)) @ Matrix.Rotation(yaw, 4, "Z")
LADDER_DROP = 1.06; LADDER_DIR = Vector((0, tilt * 0.9, 1)).normalized()
Lh = bpy.data.lights.new("ShaftLamp", "POINT"); Lh.color = (1.0, 0.66, 0.32); Lh.shadow_soft_size = 0.05
lh = bpy.data.objects.new("ShaftLamp", Lh); COLL.objects.link(lh); lh.location = ((hx0 + hx1) / 2 + 0.2, hy0 + 0.2, -1.15)

# the picture's strut and lamp
top_ = MR @ Vector((0, FY1 + 0.004, PH * 0.55)); foot_ = Vector((top_.x, top_.y, 0)) + (LT.to_3x3() @ Vector((0, 0.17, 0))); foot_.z = foot_z + 0.012
cyl("Strut", top_, foot_, 0.011, WOOD, 10)
tube_y, tube_z = FY0 - 0.085, PH + 0.075
cyl("LampTube", MR @ Vector((-0.17, tube_y, tube_z)), MR @ Vector((0.17, tube_y, tube_z)), 0.017, BRASS, 20)
cyl("LampArm", MR @ Vector((0, FY0 + 0.02, PH - 0.008)), MR @ Vector((0, FY0 + 0.004, tube_z - 0.004)), 0.0065, BRASS, 10); cyl("LampArm", MR @ Vector((0, FY0 + 0.007, tube_z - 0.004)), MR @ Vector((0, tube_y, tube_z)), 0.0065, BRASS, 10)
Lq = bpy.data.lights.new("PictureLamp", "AREA"); Lq.shape = "RECTANGLE"; Lq.size, Lq.size_y = 0.30, 0.025; Lq.color = (1.0, 0.80, 0.52)
lq = bpy.data.objects.new("PictureLamp", Lq); COLL.objects.link(lq); at_ = MR @ Vector((0, tube_y, tube_z - 0.022)); to_ = MR @ Vector((0, FY0, PH * 0.05))
lq.matrix_world = Matrix.Translation(at_) @ (to_ - at_).to_track_quat("-Z", "X").to_matrix().to_4x4()

# ---- the jet: only a stand-in here (it flies on the page)
LADDER = [o for o in bpy.data.objects if o.name.startswith(("Rail", "Rung"))]; LADDER_REST = {o.name: o.matrix_world.copy() for o in LADDER}
for o in [o for o in bpy.data.objects if o.name.startswith("Notice")]: bpy.data.objects.remove(o, do_unlink=True)      # papers a hair off the door leave black marks in the light map
JET = opt("--jet", 0, int)
JOBS = set(bpy.data.objects)
if JET:
    import boeing727_1971 as B7
    A = B7.airplane(COLL, gear_down=False, flaps=0.0, wet=0.0)
    A["root"].matrix_world = Matrix.Translation(JETAT) @ Euler([math.radians(v) for v in JETROT]).to_matrix().to_4x4() @ Matrix.Scale(JS, 4) @ Matrix.Translation((-22, 0, 0))

# ---- light
wd = bpy.data.worlds.new("W"); sc.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes["Background"]
def sun(col, e, ang, d):
    l = bpy.data.lights.new("Sun", "SUN"); l.color = col; l.energy = e; l.angle = math.radians(ang)
    o = bpy.data.objects.new("Sun", l); COLL.objects.link(o); o.rotation_euler = Vector(d).to_track_quat("-Z", "Y").to_euler(); return o
def area(loc, aim, size, e, col):
    l = bpy.data.lights.new("Area", "AREA"); l.shape = "RECTANGLE"; l.size, l.size_y = size; l.energy = e; l.color = col
    o = bpy.data.objects.new("Area", l); COLL.objects.link(o); o.location = loc; o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return o
FILL = opt("--fill", 600, float)
def set_pose(u, angle=None):
    """0: the door shut, the slab over the hole, the ladder down in it.   1: everything open"""
    piv.rotation_euler = (0, 0, -math.radians(DOOR_SHUT + (DOOR_OPEN - DOOR_SHUT) * u if angle is None else angle)); sl.matrix_world = slab_pose(u)
    for o in LADDER: o.matrix_world = Matrix.Translation(LADDER_DIR * LADDER_DROP * (u - 1)) @ LADDER_REST[o.name]
    bpy.context.view_layer.update()
set_pose(opt("--pose", 1.0, float))
def set_light(LIGHT):
    for o in list(bpy.data.objects):
        if o.type == "LIGHT" and o not in (lp, lh, lq): bpy.data.objects.remove(o, do_unlink=True)
    ST_OB.visible_shadow = True; PICM.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.0
    on = LIGHT == "lamps" or MODE == "preview"; Lp.energy, Lh.energy, Lq.energy = (22, 80, 1.6 if LIGHT != "day" else 0.0) if on else (0, 0, 0)
    if LIGHT == "day":
        bg.inputs[0].default_value = (0.80, 0.87, 1.0, 1); bg.inputs[1].default_value = 0.26
        ST_OB.visible_shadow = False            # the sun stands behind the wall
        sun((1.0, 0.93, 0.83), 3.9, 1.3, (0.64, -0.60, -0.52))
        area((-1.5, back - 4.6, wall + 1.5), (0.5, back, 2.0 if LAYOUT == "wide" else 5.0), (2 * half * 0.9, 2.5), 820 if LAYOUT == "wide" else 820, (1.0, 0.965, 0.91))
        if FILL: area((-7.0, CAM[1] * 0.75, 7.5), (0.5, 0.0, 1.6), (5.0, 3.0), FILL, (1.0, 0.97, 0.93))   # a soft key on the faces
    elif LIGHT == "night":
        bg.inputs[0].default_value = (0.35, 0.45, 0.75, 1); bg.inputs[1].default_value = 0.012
        area((3.0, 1.5, wall - 1.2), (0.5, 0.0, 0.8), (9.0, 2.0), 210 if LAYOUT == "wide" else 330, (0.55, 0.68, 1.0))
    elif LIGHT == "lamps": bg.inputs[1].default_value = 0.0
    else:
        bg.inputs[1].default_value = 0.0
        PICM.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 3.0
set_light(LIGHT)

cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam")); COLL.objects.link(cam); sc.camera = cam
cam.location = CAM; cam.rotation_euler = (Vector(AIM) - Vector(CAM)).to_track_quat("-Z", "Y").to_euler(); cam.data.lens = LENS
sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.cycles.denoiser = "OPENIMAGEDENOISE"
sc.cycles.max_bounces = 6; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.03
sc.view_settings.view_transform = "Standard"; sc.render.resolution_x, sc.render.resolution_y = res; sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = "PNG"
if MODE == "preview":
    sc.render.filepath = os.path.join(OUT, "pre_%s_%s%s.png" % (LAYOUT, LIGHT, opt("--tag", ""))); bpy.ops.render.render(write_still=True)

# ---- the bake: three maps (stage, letters, props), each lit by one layer of light, seen from the page's own camera
def seen(ob):
    """indices of the faces the page's camera can see (with room for its small moves)"""
    mw = ob.matrix_world; nm = mw.to_3x3().inverted_safe().transposed(); out = []
    for p in ob.data.polygons:
        w = mw @ p.center; n = nm @ p.normal
        if mw.determinant() < 0: n = -n
        if n.length and any(n.normalized().dot((Vector(c) - w).normalized()) > -0.05 for c in LOOK): out.append(p.index)
    return out
def pick(obs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
if MODE == "jet":
    import numpy as np
    for o in list(JOBS): bpy.data.objects.remove(o, do_unlink=True)
    for o in list(bpy.data.objects):
        if o.type == "LIGHT": bpy.data.objects.remove(o, do_unlink=True)
    import boeing727_1971 as B7
    A = B7.airplane(COLL, gear_down=False, flaps=0.0, wet=0.0); bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); obs = []
    for o in list(bpy.data.objects):
        if o.type == "MESH" and not o.hide_render and len(o.data.polygons):
            me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); o.modifiers.clear(); o.data = me; obs.append(o)
    for o in obs:                                                         # mirrored or inside-out parts came out black
        o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix()
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(o.data); bm.free()
    tot = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in obs}; print("JET", sum(tot.values()), sorted(tot.items(), key=lambda k: -k[1])[:12])
    ratio = 26000 / sum(tot.values())
    for o in obs:
        if tot[o.name] > 400 and ratio < 1:
            md = o.modifiers.new("d", "DECIMATE"); md.ratio = max(ratio, 300 / tot[o.name]); pick([o]); bpy.ops.object.modifier_apply(modifier="d")
        uv = o.data.uv_layers.get("Bake") or o.data.uv_layers.new(name="Bake"); o.data.uv_layers.active = uv
        for p in o.data.polygons: p.select = True; p.use_smooth = True
        o.data.set_sharp_from_angle(angle=math.radians(35))
    sc.tool_settings.mesh_select_mode = (False, False, True); pick(obs); bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin_method="FRACTION", margin=0.002, shape_method="AABB"); bpy.ops.object.mode_set(mode="OBJECT")
    bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1.0
    n = 1536; img = bpy.data.images.new("bake_jet", n, n, float_buffer=True, alpha=False); img.colorspace_settings.name = "Linear Rec.709"
    for o in obs:
        for sl in o.material_slots:
            if not sl.material: continue
            nt = sl.material.node_tree; t_ = nt.nodes.get("BAKE_T") or nt.nodes.new("ShaderNodeTexImage"); t_.name = "BAKE_T"; t_.image = img
            for nd in nt.nodes: nd.select = False
            t_.select = True; nt.nodes.active = t_; u_ = nt.nodes.get("BAKE_U") or nt.nodes.new("ShaderNodeUVMap"); u_.name = "BAKE_U"; u_.uv_map = "Bake"; nt.links.new(u_.outputs[0], t_.inputs[0])
        if not o.material_slots: o.data.materials.append(PLASTER)
    sc.cycles.use_denoising = False; bk = sc.render.bake; bk.view_from = "ABOVE_SURFACE"; bk.margin = 4; pick(obs)
    bpy.ops.object.bake(type="COMBINED", pass_filter={"EMIT", "DIRECT", "INDIRECT", "COLOR", "DIFFUSE", "GLOSSY", "TRANSMISSION"})
    a = np.empty(n * n * 4, dtype=np.float32); img.pixels.foreach_get(a); np.save(os.path.join(OUT, "jet_tex.npy"), a.reshape(n, n, 4)[:, :, :3].astype(np.float16))
    P, N, U, I = [], [], [], []; sv = {}
    for o in obs:
        me = o.data; me.calc_loop_triangles(); mw = o.matrix_world; nm = mw.to_3x3().inverted_safe().transposed(); uv = me.uv_layers["Bake"].data; flip = mw.determinant() < 0
        for t_ in me.loop_triangles:
            tri = []
            for li in (reversed(t_.loops) if flip else t_.loops):
                l = me.loops[li]; p = mw @ me.vertices[l.vertex_index].co; n_ = (nm @ me.corner_normals[li].vector).normalized(); w = uv[li].uv
                k = (l.vertex_index, o.name, round(w.x, 5), round(w.y, 5), round(n_.x, 1), round(n_.y, 1), round(n_.z, 1))
                if k not in sv: sv[k] = len(P); P.append((p.x, p.z, -p.y)); N.append((n_.x, n_.z, -n_.y)); U.append((w.x, w.y))
                tri.append(sv[k])
            if len(set(tri)) == 3: I.extend(tri)
    P = np.array(P, np.float32); print("JETMESH", len(P), len(I) // 3, P.min(0), P.max(0))
    np.savez(os.path.join(OUT, "jet_mesh.npz"), P=P, N=np.array(N, np.float32), U=np.array(U, np.float32), I=np.array(I, np.uint32)); open(os.path.join(OUT, "done_jet"), "w").write("ok")
SOFT = ("Bank", "Strongroom", "Shaft", "Rim", "Strut")          # large and matt: cleaned by the denoiser; small shiny things are not
MOVER = {"door": ("DoorLeaf", "DialBezel", "DialWheel", "Keyhole", "Bolt"), "wheel": ("SpokeHandle",), "slab": ("FloorSlab",), "ladder": ("Rail", "Rung")}
def base(o): return o.name.split(".")[0].rstrip("0123456789")
def bake_ready():
    """modifiers applied, one user each; joins what is one thing; returns the still groups and the movers"""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    obs = [o for o in JOBS if o.name in bpy.data.objects and o.type == "MESH" and o not in (slab, pic) and not o.hide_render and len(o.data.polygons)]
    obs.sort(key=lambda o: o.name)
    for o in obs:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); o.modifiers.clear(); o.data = me
    fr_ = ml["frame"]; n0 = len(fr_.data.polygons)
    if n0 > 26000:
        md = fr_.modifiers.new("d", "DECIMATE"); md.ratio = 26000 / (2 * n0); pick([fr_]); bpy.ops.object.modifier_apply(modifier="d")
    def join(names, first=None):
        nonlocal obs
        many = [o for o in obs if base(o) in names]
        if first: many.sort(key=lambda o: base(o) != first)
        if len(many) > 1: obs = [o for o in obs if o not in many] + [many[0]]; pick(many); bpy.ops.object.join()
        return many[0]
    mv = {k: join(v, v[0]) for k, v in MOVER.items()}
    join(("Bar",)); join(("LampTube", "LampArm")); join(("Letter_F", "Letter_L", "Letter_M", "Letter_S", "Block"))
    LADDER[:] = [mv["ladder"]]; LADDER_REST.clear(); LADDER_REST[mv["ladder"].name] = mv["ladder"].matrix_world.copy()
    obs = [o for o in obs if not o.name.startswith(("MonaLisa_Ring", "MonaLisa_Strap", "MonaLisa_Back", "MonaLisa_Panel"))]
    return obs, mv

if MODE == "check":
    # faults a picture hides: things that run through each other, float or sink, and faces that share a plane
    from mathutils.bvhtree import BVHTree
    from collections import defaultdict
    set_pose(1.0); obs, mv = bake_ready(); set_pose(1.0)
    def tree(o, M=None):
        M = M or o.matrix_world; return BVHTree.FromPolygons([M @ v.co for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons])
    def span(o): zs = [(o.matrix_world @ v.co).z for v in o.data.vertices]; return round(min(zs), 4), round(max(zs), 4)
    MEANT = {frozenset(x) for x in (("Bank", "Letter"), ("Bank", "DoorFrame"), ("Rim", "Shaft"), ("Rim", "Stage"), ("Strongroom", "DoorFrame"), ("LampArm", "MonaLisa_Frame"), ("Strut", "MonaLisa_Frame"), ("MonaLisa_Picture", "MonaLisa_Frame"), ("LampTube", "MonaLisa_Frame"), ("Stage", "Letter"), ("Stage", "Block"), ("Stage", "Bank"), ("Stage", "DoorFrame"), ("Block", "Letter"), ("Block", "Bank"), ("Block", "DoorFrame"), ("Strongroom", "Stage"), ("Strongroom", "Block"), ("DoorLeaf", "SpokeHandle"))}
    fam = lambda o: "Letter" if o.name.startswith("Letter") else base(o)
    T_ = {o.name: tree(o) for o in obs}; bad = 0
    for o in obs: print("SPAN", o.name, *span(o))
    for i_, a in enumerate(obs):
        for b_ in obs[i_ + 1:]:
            if a.name.startswith("MonaLisa") and b_.name.startswith("MonaLisa"): continue
            n = len(T_[a.name].overlap(T_[b_.name]))
            if n: bad += 0 if frozenset((fam(a), fam(b_))) in MEANT else 1; print("THROUGH" if frozenset((fam(a), fam(b_))) not in MEANT else "  joined", a.name, b_.name, n)
    # moving things, through their whole travel
    still_ = [o for o in obs if o not in mv.values()]
    for deg in range(0, 125, 4):
        set_pose(1.0, deg); d = tree(mv["door"]); w = tree(mv["wheel"])
        for o in still_:
            n = len(d.overlap(T_[o.name])) + len(w.overlap(T_[o.name]))
            if n: bad += 1; print("DOOR at", deg, "through", o.name, n)
        zt = max((mv["door"].matrix_world @ v.co).z for v in mv["door"].data.vertices)
    print("door top", round(zt - BZ, 3), "under the arm by", round(ARM_Z - (zt - BZ), 3))
    for k in range(0, 21):
        set_pose(k / 20); sb = tree(mv["slab"]); ld = tree(mv["ladder"])
        for o in still_:
            n = len(sb.overlap(T_[o.name])); m_ = len(ld.overlap(T_[o.name]))
            if n: bad += 1; print("SLAB at", k / 20, "through", o.name, n)
            if m_ and not o.name.startswith("Shaft"): bad += 1; print("LADDER at", k / 20, "through", o.name, m_)
        low = min((mv["slab"].matrix_world @ v.co).z for v in mv["slab"].data.vertices)
        if low < -0.0015: bad += 1; print("SLAB sinks at", k / 20, round(low, 4))
        if k == 20: print("slab at rest: lowest", round(low, 4))
    # faces on one plane that cover each other: they fight for the same pixels
    set_pose(1.0); planes = defaultdict(list)
    for o in obs:
        if o.name.startswith("MonaLisa_Frame"): continue
        mw = o.matrix_world; nm = mw.to_3x3().inverted_safe().transposed()
        for p in (o.data.polygons[k] for k in seen(o)):
            if p.area * abs(mw.determinant()) ** (2 / 3) < 4e-5: continue
            n_ = (nm @ p.normal).normalized(); c = mw @ p.center; planes[(round(n_.x, 2), round(n_.y, 2), round(n_.z, 2), round(c.dot(n_), 3))].append((o.name, [mw @ o.data.vertices[v].co for v in p.vertices], n_))
    hits = defaultdict(int)
    from mathutils.geometry import convex_hull_2d
    def flat(vs, n_):
        q = n_.to_track_quat("Z", "Y").inverted(); return [(q @ v).xy for v in vs]
    def meet(A, B):                                         # separating axis, with a millimetre of grace
        for P, Q in ((A, B), (B, A)):
            for i in range(len(P)):
                e = P[(i + 1) % len(P)] - P[i]
                if e.length < 1e-7: continue
                ax = Vector((-e.y, e.x)).normalized(); a_ = [ax.dot(v) for v in P]; b_ = [ax.dot(v) for v in Q]
                if max(a_) < min(b_) + 1e-3 or max(b_) < min(a_) + 1e-3: return False
        return True
    for key, fs in planes.items():
        if len(fs) < 2 or len(fs) > 900: continue
        fl = [(nm_, flat(vs, n_)) for nm_, vs, n_ in fs]
        for i_ in range(len(fl)):
            for j_ in range(i_ + 1, len(fl)):
                if meet(fl[i_][1], fl[j_][1]): hits[(fl[i_][0], fl[j_][0], tuple(round(v, 3) for v in fs[i_][1][0]), key[:3])] += 1
    for k, n in hits.items(): bad += 1; print("ONE PLANE", k, n)
    print("CHECK", LAYOUT, "faults:", bad, flush=True); open(os.path.join(OUT, "check_" + LAYOUT), "w").write(str(bad))

if MODE == "bake":
    import json
    import numpy as np
    Q = opt("--q", 1.0, float); what = opt("--what", "all"); T0 = __import__("time").time()
    set_pose(1.0); obs, mv = bake_ready(); set_pose(1.0)
    letters = [o for o in obs if o.name.startswith(("Letter_", "Block"))]; picture = [o for o in obs if o.name.startswith("MonaLisa_")]; movers = list(mv.values())
    props = [o for o in obs if o not in letters + picture + movers and o is not ST_OB]
    print("TRIS", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in obs})
    # the shadow each mover throws on the floor: a small sheet of the same floor, lit with the mover and without it
    def sheet(name, M, x0, y0, x1, y1):
        me = bpy.data.meshes.new(name); me.from_pydata([(x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(name="Bake")
        for k, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[k].uv = c
        o = new(name, me, [STAGE.copy()]); o.matrix_world = M; o.hide_render = True; return o
    c1 = slab_pose(1.0).translation; SHW = {"slab": (-0.95, -0.95, 0.95, 0.95), "door": (-0.22, -0.62, 0.62, 0.14)}
    DEG1 = math.radians(DOOR_OPEN); cx1 = SLIDE["edge"] - SLIDE["out"]
    sheets = {"slab": sheet("ShadeSlab", Matrix.Translation((cx1, SLIDE["y"] + SLIDE["dy"], 0.0006)), *SHW["slab"]),
              "door": sheet("ShadeDoor", HINGE @ Matrix.Rotation(-DEG1, 4, "Z") @ Matrix.Translation((0, 0, 0.0006)), *SHW["door"])}
    groups = {"stage": [ST_OB], "letters": letters, "props": props, "picture": picture, "movers": movers}
    SIZE = {"stage": 1152, "letters": 1536, "props": 960, "picture": 720, "movers": 640} if LAYOUT == "wide" else {"stage": 960, "letters": 1280, "props": 800, "picture": 480, "movers": 512}
    vis = {}
    for g_, obs_ in groups.items():
        for o in obs_:
            every = o is ST_OB or "Picture" in o.name or g_ == "movers"
            vis[o.name] = list(range(len(o.data.polygons))) if every else seen(o)
            if o is mv["slab"]: vis[o.name] = [p.index for p in o.data.polygons if p.normal.z > -0.9]
            if o is ST_OB: continue
            uv = o.data.uv_layers.get("Bake") or o.data.uv_layers.new(name="Bake"); o.data.uv_layers.active = uv
            sel = set(vis[o.name])
            for p in o.data.polygons: p.select = p.index in sel
        if g_ == "stage": ST_OB.data.uv_layers.active = ST_OB.data.uv_layers["Bake"]; continue
        obs_ = [o for o in obs_ if vis[o.name]]; groups[g_] = obs_
        if g_ == "picture":                                             # one flat map, straight from the front
            inv = ml["root"].matrix_world.inverted(); k = 1.0 / (LV.FRAME_H * 1.02)
            for o in obs_:
                u = o.data.uv_layers["Bake"].data; mw = inv @ o.matrix_world
                for l in o.data.loops:
                    c = mw @ o.data.vertices[l.vertex_index].co; u[l.index].uv = (0.5 + c.x * k + c.y * k * 0.3 * (1 if c.x > 0 else -1), 0.5 + c.z * k + c.y * k * 0.3 * (1 if c.z > 0 else -1))
            continue
        sc.tool_settings.mesh_select_mode = (False, False, True)
        pick(obs_); bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=0.0, area_weight=0.6, correct_aspect=True, scale_to_bounds=False)
        bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.average_islands_scale()
        bpy.ops.uv.pack_islands(rotate=True, margin_method="FRACTION", margin=0.004 if g_ != "movers" else 0.008, shape_method="AABB")
        bpy.ops.object.mode_set(mode="OBJECT")
        for o in obs_:                                                  # what nobody sees shares one corner of the map
            sel = set(vis[o.name]); u = o.data.uv_layers["Bake"].data
            for p in o.data.polygons:
                if p.index not in sel:
                    for li in p.loop_indices: u[li].uv = (0.0005, 0.0005)
    bk = sc.render.bake; bk.view_from = "ACTIVE_CAMERA"; bk.margin_type = "EXTEND"; bk.use_clear = True
    def bake(obs_, n, spp, denoise, margin=6, adapt=0.03):
        img = bpy.data.images.new("bake", n, n, float_buffer=True, alpha=False); img.colorspace_settings.name = "Linear Rec.709"
        for o in obs_:
            for sl_ in o.material_slots:
                nt = sl_.material.node_tree
                t_ = nt.nodes.get("BAKE_T") or nt.nodes.new("ShaderNodeTexImage"); t_.name = "BAKE_T"; t_.image = img
                for nd in nt.nodes: nd.select = False
                t_.select = True; nt.nodes.active = t_
                u_ = nt.nodes.get("BAKE_U") or nt.nodes.new("ShaderNodeUVMap"); u_.name = "BAKE_U"; u_.uv_map = "Bake"; nt.links.new(u_.outputs[0], t_.inputs[0])
        sc.cycles.use_denoising = denoise; sc.cycles.samples = spp; sc.cycles.adaptive_threshold = adapt; bk.margin = margin; pick(obs_)
        bpy.ops.object.bake(type="COMBINED", pass_filter={"EMIT", "DIRECT", "INDIRECT", "COLOR", "DIFFUSE", "GLOSSY", "TRANSMISSION"}, use_selected_to_active=False)
        a = np.empty(n * n * 4, dtype=np.float32); img.pixels.foreach_get(a); bpy.data.images.remove(img); return a.reshape(n, n, 4)[:, :, :3]
    def save(name, a): np.save(os.path.join(OUT, "%s_%s.npy" % (LAYOUT, name)), a.astype(np.float16)); print("BAKED", name, a.shape[0], round(__import__("time").time() - T0), "s", flush=True)
    FAST = opt("--fast", 0, int)
    for LIGHT, spp in (("day", 16), ("night", 24), ("screen", 48), ("lamps", 48)):
        half = 0.5 if LIGHT in ("screen", "lamps") else 1.0; set_light(LIGHT); set_pose(1.0)
        if FAST: spp = max(4, spp // 6)
        for g_, obs_ in groups.items():
            if what not in ("all", g_): continue
            n = int(SIZE[g_] * Q * (half if g_ not in ("props", "movers") else max(half, 0.6 if half < 1 else 1)))
            if g_ == "stage":                                           # the floor without the shadows of what moves; those are the sheets
                for k in ("door", "wheel", "slab"): mv[k].hide_render = LIGHT != "lamps"
                save("stage_" + LIGHT, bake(obs_, n, spp * 3, True, adapt=0.012)); 
                for k in ("door", "wheel", "slab"): mv[k].hide_render = False
            elif g_ == "letters": save("letters_" + LIGHT, bake(obs_, n, spp * 2, True, adapt=0.012))
            elif g_ == "picture": save("picture_" + LIGHT, bake(obs_, n, spp, True))
            elif g_ == "props":                                         # one map, baked in two goes
                A = [o for o in obs_ if base(o) in SOFT]; B = [o for o in obs_ if o not in A]
                a = bake(A, n, spp * 8, True, 0, 0.012); b = bake(B, n, spp * 12, False, 0, 0.012); save("props_" + LIGHT, np.maximum(a, b))
            else:
                def both(): return np.maximum(bake([mv["slab"], mv["door"]], n, spp * 6, True, 0, 0.012), bake([mv["wheel"], mv["ladder"]], n, spp * 10, False, 0, 0.012))
                save("movers_%s_1" % LIGHT, both())
                if LIGHT != "lamps": set_pose(0.0); save("movers_%s_0" % LIGHT, both()); set_pose(1.0)
        if LIGHT in ("day", "night") and what in ("all", "sheets"):
            for k, sh in sheets.items():
                sh.hide_render = False; two = []; own = [mv["slab"]] if k == "slab" else [mv["door"], mv["wheel"]]
                for hid in (False, True):
                    for o in own: o.hide_render = hid
                    two.append(bake([sh], 160, spp * 12, True, 0, 0.006))
                for o in own: o.hide_render = False
                sh.hide_render = True; w_, wo = (x.mean(-1) for x in two); r = np.where(wo > 1e-3, np.clip(w_ / np.maximum(wo, 1e-3), 0, 1), 1)
                x0, y0, x1, y1 = SHW[k]; u_, v_ = np.meshgrid((np.arange(160) + 0.5) / 160, (np.arange(160) + 0.5) / 160); lx_, ly_ = x0 + (x1 - x0) * u_, y0 + (y1 - y0) * v_
                M_ = np.array((FT.inverted() @ sh.matrix_world) if k == "door" else sh.matrix_world); wx, wy = (M_[i, 0] * lx_ + M_[i, 1] * ly_ + M_[i, 3] for i in (0, 1))
                out_ = np.clip((YF - 0.004 - wy) / 0.02, 0, 1) if k == "door" else np.clip(np.maximum.reduce([hx0 - t - wx, wx - hx1 - t, hy0 - t - wy, wy - hy1 - t]) / 0.012, 0, 1)
                save("shade_%s_%s" % (k, LIGHT), np.repeat((1 - (1 - r) * out_)[..., None], 3, -1))
    set_pose(1.0)
    def yup(v): return [round(v.x, 4), round(v.z, 4), round(-v.y, 4)]
    if opt("--mesh", 0, int):
        def dump(obs_, name, back=None):
            """one mesh: positions, uvs (each corner that differs is its own vertex), triangles; `back` puts a mover in its own frame"""
            P, N, U, I = [], [], [], []; seenv = {}
            for o in obs_:
                me = o.data; me.calc_loop_triangles(); mw = (back @ o.matrix_world) if back else o.matrix_world; flip = mw.determinant() < 0
                uv = (me.uv_layers.get("Bake") or me.uv_layers.active).data; ok = set(vis[o.name])
                for t_ in me.loop_triangles:
                    if t_.polygon_index not in ok: continue
                    tri = []
                    for li in (reversed(t_.loops) if flip else t_.loops):
                        p = mw @ me.vertices[me.loops[li].vertex_index].co; w = uv[li].uv; k = (round(p.x, 4), round(p.y, 4), round(p.z, 4), round(w.x, 5), round(w.y, 5))
                        if k not in seenv: seenv[k] = len(P); P.append((p.x, p.z, -p.y)); N.append((0, 1, 0)); U.append((w.x, w.y))
                        tri.append(seenv[k])
                    if len(set(tri)) == 3: I.extend(tri)
            np.savez(os.path.join(OUT, "%s_%s_mesh.npz" % (LAYOUT, name)), P=np.array(P, np.float32), N=np.array(N, np.float32), U=np.array(U, np.float32), I=np.array(I, np.uint32)); print("MESH", name, len(P), len(I) // 3)
        for g_, obs_ in groups.items():
            if g_ != "movers": dump(obs_, g_)
        set_pose(1.0, 0.0); dump([mv["door"]], "door", HINGE.inverted()); dump([mv["wheel"]], "wheel", HINGE.inverted()); set_pose(1.0)
        dump([mv["slab"]], "slab", slab_pose(1.0).inverted()); dump([mv["ladder"]], "ladder")
        hub = Vector(((AV.HUB[0] - AV.LEAF_X0) * DS, 0, AV.HUB[1] * DS)); hub_rest = Vector(HINGE.translation)
        def boxed(os_, grow=0.0):
            """the corners of what the pointer can press, on the page the smallest box round them"""
            vs = [o.matrix_world @ v.co for o in os_ for v in o.data.vertices]; return [yup(Vector((x, y, z))) for x in (min(v.x for v in vs) - grow, max(v.x for v in vs) + grow) for y in (min(v.y for v in vs), max(v.y for v in vs)) for z in (min(v.z for v in vs), max(v.z for v in vs) + grow)]
        nm_ = {base(o): o for o in props}
        info = dict(cam=yup(Vector(CAM)), aim=yup(Vector(AIM)), lens=LENS, aspect=res[0] / res[1], screen=dict(at=yup(T.translation), rot=G["I"]["rot"], w=G["I"]["w"], h=SCREEN_H),
                    door=dict(at=yup(HINGE.translation), rot=F["rot"], hub=yup(hub), open=DOOR_OPEN, shade=SHW["door"]), slab=dict({k: round(float(v), 4) for k, v in SLIDE.items()}, shade=SHW["slab"]),
                    ladder=dict(dir=yup(LADDER_DIR), drop=LADDER_DROP), hit=dict(vault=boxed([nm_["DoorFrame"], mv["door"]]), shaft=boxed([nm_["Rim"]]) + boxed([mv["ladder"]])[1::2], picture=boxed([o for o in picture])),
                    lamps=dict(vault=yup(lp.matrix_world.translation), shaft=yup(lh.location), picture=yup(lq.matrix_world.translation)))
        json.dump(info, open(os.path.join(OUT, LAYOUT + "_info.json"), "w")); print(info)
    open(os.path.join(OUT, ("done_%s" % LAYOUT) + ("" if what == "all" else "_" + what)), "w").write("ok"); print("ALL", round(__import__("time").time() - T0), "s")
