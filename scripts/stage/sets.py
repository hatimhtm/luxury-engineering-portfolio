"""The small sets of the other pages, in the light of the FILMS stage (films_set.py): home-wide, home-tall, work, seat, app, part, stack, about, contact.
A picture:  blender -b --python sets.py -- OUTDIR --set work --mode preview [--view tall] [--light night] [--pose 0] [--w 900]
The light:  blender -b --python sets.py -- OUTDIR --set work --mode bake            (then pack_sets.py)
Each set has a floor, things that stand still and things that move. A mover is lit once, where it rests, and keeps its own axis; the page
(components/set) moves it. Its shadow, when it travels, is a sheet of its own: how much darker or lighter it makes the floor.
Screens are left out of the bake: the page puts the app's own picture there. tex/ holds those pictures; portrait.json comes from trace.py.
clash.ttf, not kept here, is the site's display face at weight 700 with its overlapping strokes merged: overlaps show as seams in 3D."""
import bpy, bmesh, sys, os, math, random, json
from mathutils import Vector, Matrix, Euler
argv = sys.argv[sys.argv.index("--") + 1:]
OUT = os.path.abspath(os.path.expanduser(argv[0])); os.makedirs(OUT, exist_ok=True); HERE = os.path.dirname(os.path.abspath(__file__))
def opt(n, d, c=str): return c(argv[argv.index(n) + 1]) if n in argv else d
SET, MODE, LIGHT, W = opt("--set", "work"), opt("--mode", "preview"), opt("--light", "day"), opt("--w", 900, int); POSE = opt("--pose", 1.0, float); ONLY = opt("--only", "")    # --only floor: the floor again, nothing else
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
COLL = bpy.data.collections.new("Set"); sc.collection.children.link(COLL); R = math.radians; rnd = random.Random(7)
T = Matrix.Translation
def rot(x=0, y=0, z=0): return Euler((R(x), R(y), R(z))).to_matrix().to_4x4()

# ---- materials
def pmat(name, col, rough=0.6, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal; return m
BLUE, WHITE, FLOOR = pmat("Blue", (0.035, 0.085, 0.62), 0.42), pmat("White", (0.80, 0.785, 0.755), 0.5), pmat("Floor", (0.74, 0.725, 0.695), 0.55)
INK, GLASS, METAL = pmat("Ink", (0.018, 0.019, 0.024), 0.45), pmat("Glass", (0.010, 0.010, 0.012), 0.22), pmat("Titanium", (0.60, 0.585, 0.56), 0.36, 1.0)
GREY, STEEL, RED, GOLD = pmat("Grey", (0.30, 0.30, 0.31), 0.5), pmat("Steel", (0.32, 0.33, 0.34), 0.38, 1.0), pmat("Flag", (0.80, 0.10, 0.03), 0.4), pmat("Brass", (0.70, 0.48, 0.16), 0.35, 1.0)
def lit(name, img, e):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new("ShaderNodeOutputMaterial"); em = nt.nodes.new("ShaderNodeEmission"); t = nt.nodes.new("ShaderNodeTexImage")
    t.image = bpy.data.images.load(os.path.join(HERE, "tex", img)); em.inputs["Strength"].default_value = e; nt.links.new(t.outputs[0], em.inputs[0]); nt.links.new(em.outputs[0], o.inputs[0]); return m

# ---- shapes
def new(name, me, m):
    ob = bpy.data.objects.new(name, me); COLL.objects.link(ob); me.materials.append(m); return ob
def mesh(name, bm, m, M=None, smooth=False, sharp=40):
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free()
    if smooth:
        for p in me.polygons: p.use_smooth = True
        me.set_sharp_from_angle(angle=R(sharp))
    o = new(name, me, m)
    if M is not None: o.matrix_world = M
    return o
def box(name, lo, hi, m, bev=0.0, M=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector([lo[i] + (v.co[i] + 0.5) * (hi[i] - lo[i]) for i in range(3)])
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=3, affect="EDGES", profile=0.5)
    return mesh(name, bm, m, M, bool(bev), 30)
def slab(name, w, h, t, r, m, M=None, bev=0.0, seg=10):
    """a rounded card, w by h, lying flat, its middle at the origin, from z=0 up to t"""
    pts = [(sx * (w / 2 - r) + r * math.cos(a), sy * (h / 2 - r) + r * math.sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in [R(a0 + 90 * i / seg) for i in range(seg + 1)]]
    return prism(name, [pts], t, m, M, bev)
def prism(name, loops, t, m, M=None, bev=0.0):
    """a flat outline (the first loop, with the others as holes) given a thickness, from z=0 up to t"""
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"; cu.extrude = t / 2 - bev; cu.bevel_depth = bev; cu.bevel_resolution = 2; cu.offset = -bev
    for l in loops:
        s = cu.splines.new("POLY"); s.points.add(len(l) - 1); s.use_cyclic_u = True
        for p, c in zip(s.points, l): p.co = (c[0], c[1], 0, 1)
    return solid(name, cu, t, m, M)
def solid(name, cu, t, m, M):
    o = bpy.data.objects.new("tmp", cu); COLL.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0006); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bmesh.ops.translate(bm, verts=bm.verts[:], vec=(0, 0, t / 2))
    bpy.data.meshes.remove(me); return mesh(name, bm, m, M, True, 35)
FONT = bpy.data.fonts.load(os.path.join(HERE, "clash.ttf"))
def word(name, body, cap, t, m, M=None, bev=0.0, size=None):
    """letters `cap` high, standing on y=0 with their middle at x=0, `t` thick along z; with `size`, set at that size from x=0 on, whatever their height"""
    def curve(size):
        cu = bpy.data.curves.new(name, "FONT"); cu.font = FONT; cu.body = body; cu.size = size; cu.resolution_u = 8; return cu
    o = bpy.data.objects.new("m", curve(1.0)); COLL.objects.link(o); bpy.context.view_layer.update(); vs = [v.co.copy() for v in o.to_mesh().vertices]; o.to_mesh_clear(); bpy.data.objects.remove(o)
    y0, y1, x0, x1 = min(v.y for v in vs), max(v.y for v in vs), min(v.x for v in vs), max(v.x for v in vs); s = size or cap / (y1 - y0); cu = curve(s); cu.extrude = t / 2 - bev; cu.bevel_depth = bev; cu.bevel_resolution = 2
    ob = solid(name, cu, t, m, None); ob.data.transform(T((-x0 * s, 0, 0)) if size else T((-(x0 + x1) / 2 * s, -y0 * s, 0)))
    if M is not None: ob.matrix_world = M
    return ob, (x1 - x0) * s
def rod(name, r, a, b, m, M=None, r2=None, seg=28, bev=0.0):
    a, b = Vector(a), Vector(b); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=(b - a).length)
    if bev: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > 1.2], offset=bev, segments=3, affect="EDGES", profile=0.5)
    bmesh.ops.transform(bm, matrix=T((a + b) / 2) @ (b - a).to_track_quat("Z", "Y").to_matrix().to_4x4(), verts=bm.verts[:]); return mesh(name, bm, m, M, True, 40)
UP = rot(90)                                                              # a flat card stood up, its face towards the camera

# ---- what a set is made of
TURN = None                                                                # (turn(degrees), degrees between two teeth), for a set that never stands still
MOV, SCR, SHEET, VIEW, LOOK = {}, {}, {}, {}, dict(k=1.0, fx=(-8.2, 8.2), fy=(-8.0, 3.0), floor=768, set=768, movers=768)
def mover(name, objs, pivot, tint=False):
    MOV[name] = dict(objs=objs, at=pivot.copy(), rest=[pivot.inverted() @ o.matrix_world for o in objs], tint=tint)
    for o in objs: o["mv"] = name
def put(name, M):
    for o, r_ in zip(MOV[name]["objs"], MOV[name]["rest"]): o.matrix_world = M @ r_
def screen(name, on, M, w, h, r, img, e=1.6):
    """a display: M is its middle, facing +z, in the frame of the thing it is part of"""
    bm = bmesh.new(); vs = [bm.verts.new((x * w / 2, y * h / 2, 0)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; f = bm.faces.new(vs); uv = bm.loops.layers.uv.new("UVMap")
    for l, c in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[uv].uv = c
    o = mesh("Screen_" + name, bm, lit("Screen_" + name, img, e)); o["screen"] = 1; SCR[name] = dict(on=on, m=M, w=w, h=h, r=r, ob=o)
    MOV[on]["objs"].append(o); MOV[on]["rest"].append(M); o.matrix_world = MOV[on]["at"] @ M
def view(name, cam, aim, lens, res, shift=0.0): VIEW[name] = dict(cam=cam, aim=aim, lens=lens, res=res, shift=shift)
def device(name, w, h, t, r, img, M, bezel=0.030, e=1.6, body=METAL):
    """a real device: metal body, black glass front, the display under it; M puts its middle, its face looks along +z"""
    a = slab(name + "Body", w, h, t, r, body, M @ T((0, 0, -t / 2)), t * 0.40); g = slab(name + "Glass", w - 0.016, h - 0.016, 0.004, max(r - 0.008, 0.01), GLASS, M @ T((0, 0, t / 2 - 0.001)))
    mover(name, [a, g], M); screen(name, name, T((0, 0, t / 2 + 0.0045)), w - 2 * bezel, h - 2 * bezel, max(r - bezel * 0.9, 0.012), img, e)

PH = 2868 / 1320; pose = lambda u: None
if SET.startswith("home"):                                                 # the phones and the Mac window of the front page, where they have always stood
    w, h = 0.86, 0.86 * PH; h2 = 0.86 * 2796 / 1290; hw, hh = 2.6, 2.6 * 1640 / 1960; TALL = SET == "home-tall"
    P = dict(gopilates=(-0.50, 0.0, 11), estelle=(0.54, 0.42, -10), hope=(0.02, 2.15, -4)) if TALL else dict(gopilates=(0.25, 0.0, 14), player=(-0.95, 1.05, 28), estelle=(1.45, 0.55, -12), hope=(0.55, 2.35, -6))
    UPZ = 0.18; bx = (-1.42, 1.42, -0.78, 2.72) if TALL else (-1.90, 2.12, -0.86, 2.92); slab("Podium", bx[1] - bx[0], bx[3] - bx[2], UPZ, 0.55, BLUE, T(((bx[0] + bx[1]) / 2, (bx[2] + bx[3]) / 2, 0)), 0.022, 20)
    for n, (x, y, a) in P.items():
        if n == "hope": device(n, hw, hh, 0.05, 0.05, "hope-home.png", T((x, y, UPZ + hh / 2 + 0.002)) @ rot(0, 0, a) @ UP, 0.05, 1.3)
        else: q = h2 if n == "estelle" else h; device(n, w, q, 0.075, 0.14, dict(gopilates="gopilates-root.png", player="gopilates-player.png", estelle="estelle-today.png")[n], T((x, y, UPZ + q / 2 + 0.002)) @ rot(0, 0, a) @ UP)
    if TALL: az, d = R(11), 7.0; view("main", (-d * math.sin(az), -d * math.cos(az), 1.28), (0.02, 0.2, 0.90), 81.0, (4, 5))
    else: view("main", (-3.2, -10.8, 1.25), (0.32, 0.85, 1.10), 56.0, (16, 10), -0.262); view("mid", (-3.2, -10.8, 1.45), (0.16, 0.80, 1.10), 70.0, (5, 4))   # mid: a tablet held upright, the words under it
    LOOK["sweep"] = ((-7.5, -7.0, 4.2), (3.4, 5.0, 0.2), 47) if not TALL else ((-6.0, -7.0, 4.2), (1.6, 5.0, 0.3), 36)
    LOOK.update(k=0.62, fx=(-4.6, 8.3) if not TALL else (-2.4, 4.2), fy=(-3.6, 4.2), floor=1408 if not TALL else 1280, movers=1152)

elif SET == "work":                                                        # the word, with real projects standing about it
    CAP, DEP, x = 2.35, 0.92, -5.75; G = {}
    for ch, y, a in (("W", 0.10, 7), ("O", -0.05, -4), ("R", 0.12, 5), ("K", 0.0, -9)):
        o, wd = word("Letter_" + ch, ch, CAP, DEP, BLUE, None, 0.03); o.matrix_world = T((x + wd / 2, y, 0)) @ rot(0, 0, a) @ T((0, DEP / 2, 0)) @ UP; G[ch] = (x + wd / 2, y, wd, a); x += wd + 0.16
    # a phone standing in the hole of the O
    ox, oy, ow, oa = G["O"]; om = T((ox, oy, 0)) @ rot(0, 0, oa); vs = [om.inverted() @ (bpy.data.objects["Letter_O"].matrix_world @ v.co) for v in bpy.data.objects["Letter_O"].data.vertices]
    mid = CAP / 2; rim = [v for v in vs if (v.x / (ow / 2)) ** 2 + ((v.z - mid) / (CAP / 2)) ** 2 < 0.62]; z_lo, z_hi = min(v.z for v in rim), max(v.z for v in rim)
    edge = sorted((v.z, v.x) for v in rim if v.x > 0.01)
    def wide_at(z): return min([x_ for z_, x_ in edge if abs(z_ - z) < 0.05] or [0.0]) if z_lo + 0.02 < z < z_hi - 0.02 else 0.0
    def reach(half):                                                       # lowest and highest level where the hole is at least this wide
        zs = [z_lo + (z_hi - z_lo) * k_ / 400 for k_ in range(401)]; ok = [z for z in zs if wide_at(z) >= half]; return (min(ok), max(ok)) if ok else (0, 0)
    pw = 0.05
    while (lambda r: r[1] - r[0])(reach((pw + 0.006) / 2 * 0.90)) > (pw + 0.006) * PH + 0.06: pw += 0.006
    z0 = reach(pw / 2 * 0.90)[0]; ph = pw * PH; print("O hole", round(z_lo, 3), round(z_hi, 3), "phone", round(pw, 3), round(ph, 3), "stands at", round(z0, 3))
    device("phone", pw, ph, 0.05, pw * 0.16, "gopilates-root.png", om @ T((0, -0.16, z0 + ph / 2 + 0.002)) @ rot(-3) @ UP, 0.022 * pw / 0.6)
    # a laptop open on the floor, in front of the W and the O
    lx, ly = -2.75, -2.55; L = T((lx, ly, 0)) @ rot(0, 0, 9); lw, ld, lt = 2.36, 1.56, 0.07
    slab("Base", lw, ld, lt, 0.09, METAL, L @ T((0, 0, 0.008)), 0.014); slab("Well", lw - 0.20, ld * 0.44, 0.0015, 0.03, INK, L @ T((0, ld * 0.17, 0.008 + lt - 0.0005)))
    cw = (lw - 0.30) / 13; ch = ld * 0.085
    for r_ in range(5):
        for c in range(13):
            if r_ == 0 and 3 < c < 9: continue
            box("Key", (-cw * 0.43, -ch * 0.43, 0), (cw * 0.43, ch * 0.43, 0.009), GLASS, 0, L @ T(((c - 6) * cw, ld * 0.17 + (r_ - 2) * ch, 0.008 + lt + 0.0008)))
    box("Space", (-cw * 2.4, -ch * 0.43, 0), (cw * 2.4, ch * 0.43, 0.009), GLASS, 0, L @ T((0, ld * 0.17 - 2 * ch, 0.008 + lt + 0.0008))); slab("Pad", 0.80, 0.44, 0.0012, 0.03, GREY, L @ T((0, -ld * 0.27, 0.008 + lt)))
    HL = L @ T((0, ld / 2 - 0.02, 0.008 + lt + 0.004)); OPEN = 108
    def lid(a): return HL @ rot(180 - a)                                   # its frame: +y runs from the hinge to its top edge, +z is the side of the display
    LM = lid(OPEN); a = slab("LidBody", lw, ld, 0.030, 0.08, METAL, LM @ T((0, ld / 2, -0.030)) , 0.010); g = slab("LidGlass", lw - 0.02, ld - 0.02, 0.003, 0.07, GLASS, LM @ T((0, ld / 2, -0.001)))
    mover("lid", [a, g], LM); screen("lid", "lid", T((0, ld / 2 + 0.015, 0.0035)), lw - 0.09, (lw - 0.09) * 10 / 16, 0.02, "laptop-1.jpg", 1.4)
    SHEET["lid"] = dict(of=["lid"], m=T((lx, ly, 0)), box=(-1.5, -2.7, 3.4, 1.5), pose=1.0)
    # a second phone leaning on the leg of the K
    kx, ky, kw, ka = G["K"]; kp = 0.76; device("lean", kp, kp * PH, 0.062, 0.124, "estelle-today.png", T((kx + kw * 0.34, ky - DEP / 2 - 0.60, 0)) @ rot(0, 0, -14) @ rot(-11) @ T((0, 0, kp * PH / 2 + 0.014)) @ UP, 0.027)
    view("wide", (1.0, -14.6, 2.9), (0.05, 0, 0.98), 37.0, (21, 10)); view("tall", (1.0, -15.4, 3.6), (0.05, 0, 1.86), 41.5, (25, 17))
    LOOK.update(fx=(-11.0, 9.8), fy=(-6.0, 2.6), floor=1536, set=1280, movers=896)
    def pose(u): put("lid", lid(4 + (OPEN - 4) * u))

elif SET == "seat":                                                        # inside your team: a table, three chairs taken, one blue chair for me
    S = 1.55; rod("Top", 0.60 * S, (0, 0, 0.71 * S), (0, 0, 0.745 * S), WHITE, seg=72, bev=0.012 * S); rod("Stem", 0.045 * S, (0, 0, 0.02 * S), (0, 0, 0.71 * S), WHITE); rod("Foot", 0.30 * S, (0, 0, 0), (0, 0, 0.022 * S), WHITE, seg=56, bev=0.008 * S)
    def chair(m, M):
        o = [slab("Seat", 0.44 * S, 0.43 * S, 0.035 * S, 0.09 * S, m, M @ T((0, 0, 0.44 * S)), 0.010 * S), slab("Back", 0.42 * S, 0.30 * S, 0.028 * S, 0.09 * S, m, M @ T((0, 0.235 * S, 0.72 * S)) @ rot(-9) @ UP @ T((0, 0, -0.014 * S)), 0.009 * S)]
        for sx in (-1, 1):
            o.append(rod("Leg", 0.015 * S, (sx * 0.165 * S, -0.155 * S, 0.443 * S), (sx * 0.20 * S, -0.20 * S, 0), m, M, 0.011 * S, 16)); o.append(rod("Leg", 0.015 * S, (sx * 0.165 * S, 0.165 * S, 0.443 * S), (sx * 0.20 * S, 0.225 * S, 0), m, M, 0.011 * S, 16)); o.append(rod("Post", 0.0115 * S, (sx * 0.13 * S, 0.190 * S, 0.445 * S), (sx * 0.13 * S, 0.2285 * S, 0.68 * S), m, M, None, 16))
        return o
    for a in (68, -4, -78): chair(WHITE, rot(0, 0, a) @ T((0, 0.66 * S, 0)))
    IN = rot(0, 0, 197) @ T((0, 0.62 * S, 0)); OUTM = rot(0, 0, 197) @ T((0.10 * S, 1.02 * S, 0)) @ rot(0, 0, -24)
    mover("chair", chair(BLUE, IN), IN); SHEET["chair"] = dict(of=["chair"], m=IN, box=(-1.7, -1.7, 1.7, 1.7), pose=1.0, local=True)
    TB = 0.7455 * S
    def paper(x, y, a, w, h, m, t=0.004): slab("Paper", w * S, h * S, t * S, 0.008 * S, m, T((x * S, y * S, TB + 0.0006)) @ rot(0, 0, a))
    paper(0.30, 0.18, 20, 0.21, 0.29, WHITE); paper(-0.33, 0.14, -35, 0.21, 0.29, WHITE); rod("Cup", 0.036 * S, (-0.12 * S, 0.33 * S, TB), (-0.12 * S, 0.33 * S, TB + 0.085 * S), INK, None, 0.042 * S, 32, 0.004 * S)
    M = T((-0.17 * S, -0.34 * S, TB + 0.0006)) @ rot(0, 0, 206 - 180); slab("NoteBase", 0.32 * S, 0.22 * S, 0.012 * S, 0.016 * S, METAL, M, 0.003 * S); slab("NoteLid", 0.32 * S, 0.21 * S, 0.008 * S, 0.016 * S, METAL, M @ T((0, 0.108 * S, 0.012 * S)) @ rot(72) @ T((0, 0.105 * S, 0)), 0.002 * S)
    view("main", (-2.6, -5.9, 3.5), (0.06, -0.16, 0.58), 55.0, (4, 3)); LOOK.update(k=0.5, fx=(-2.7, 6.0), fy=(-2.7, 2.4), floor=960, set=896, movers=512)
    def pose(u): p, q, s_ = OUTM.decompose(); a, b, c = IN.decompose(); put("chair", T(p.lerp(a, u)) @ q.slerp(b, u).to_matrix().to_4x4())

elif SET == "app":                                                         # a whole app: one phone, taken apart, that closes into one piece
    w, h, r_ = 1.0, 1.0 * PH, 0.155; A = T((0.0, 0.0, h / 2 + 0.30)) @ rot(0, 0, 33) @ rot(-7) @ UP; GAP_ = 0.40
    layers = [("back", 0.050), ("board", 0.030), ("frame", 0.034), ("front", 0.012)]; z = 0; REST = {}
    for i, (n, t) in enumerate(layers):
        M = A @ T((0, 0, (i - 1.5) * GAP_)); o = []
        if n == "back":
            o = [slab("Shell", w, h, t, r_, BLUE, M, 0.018)]
            for (cx, cy) in ((-0.24, 0.76), (-0.24, 0.50)): o.append(rod("Lens", 0.10, (cx, cy, t - 0.002), (cx, cy, t + 0.022), INK, M, None, 36, 0.006))
        elif n == "board":
            o = [slab("Board", w - 0.10, h - 0.10, 0.012, r_ - 0.05, INK, M), slab("Battery", 0.40, 1.16, 0.030, 0.05, WHITE, M @ T((0.19, -0.28, 0.0118)), 0.008)]
            for (cx, cy, cw_, ch_, m_) in ((-0.22, 0.10, 0.30, 0.30, METAL), (-0.24, -0.34, 0.26, 0.36, BLUE), (-0.22, -0.78, 0.30, 0.22, METAL), (0.20, 0.66, 0.36, 0.30, METAL), (-0.24, 0.62, 0.26, 0.50, GREY)): o.append(slab("Chip", cw_, ch_, 0.022, 0.03, m_, M @ T((cx, cy, 0.0118)), 0.005))
        elif n == "frame":
            pts = lambda W_, H_, r: [(sx * (W_ / 2 - r) + r * math.cos(a), sy * (H_ / 2 - r) + r * math.sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in [R(a0 + 9 * i_) for i_ in range(11)]]
            o = [prism("Ring", [pts(w, h, r_), pts(w - 0.075, h - 0.075, r_ - 0.037)], t, METAL, M, 0.006)]
        else: o = [slab("Front", w - 0.012, h - 0.012, t, r_ - 0.006, GLASS, M, 0.004)]
        mover(n, o, M)
    screen("front", "front", T((0, 0, 0.0128)), w - 0.075, h - 0.075, r_ - 0.034, "gopilates-root.png", 1.5)
    rest = {n: MOV[n]["at"].copy() for n, _ in layers}; shut = [-0.075, -0.030, -0.018, 0.012]
    def pose(u):
        for i, (n, t) in enumerate(layers): put(n, A @ T((0, 0, (i - 1.5) * GAP_ * u + shut[i] * (1 - u))))
    names = [n for n, _ in layers]; SHEET["open"] = dict(of=names, m=T((0.5, -0.4, 0)), box=(-2.6, -2.3, 2.6, 2.3), pose=1.0); SHEET["shut"] = dict(of=names, m=T((0.5, -0.4, 0)), box=(-2.6, -2.3, 2.6, 2.3), pose=0.0)
    view("main", (-1.4, -8.2, 2.3), (0.05, 0.0, 1.28), 62.0, (4, 3)); LOOK.update(k=0.5, fx=(-2.9, 4.4), fy=(-2.7, 2.4), floor=768, set=0, movers=1024)

elif SET == "part":                                                        # one scoped job: the piece that was missing, and everything turns
    MODU = 0.092
    def gear(name, z, t, m, M, hole):
        rp, ra_, rf = MODU * z / 2, MODU * z / 2 + MODU * 0.92, MODU * z / 2 - MODU * 1.12; pts = []; p = 2 * math.pi / z
        for i in range(z):
            c = i * p
            for f, rr in ((-0.335, rf), (-0.245, rp), (-0.125, ra_), (0.125, ra_), (0.245, rp), (0.335, rf)): pts.append((rr * math.cos(c + f * p), rr * math.sin(c + f * p)))
        ring = lambda r, n=48: [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n)) for i in range(n)]
        holes = [ring(hole)] + ([[(rp * 0.56 * math.cos(q) + rp * 0.16 * math.cos(k), rp * 0.56 * math.sin(q) + rp * 0.16 * math.sin(k)) for k in [2 * math.pi * j / 28 for j in range(28)]] for q in [2 * math.pi * j / 6 for j in range(6)]] if z > 13 else [])
        return prism(name, [pts] + holes, t, m, M, 0.010)
    pw, ph, pt = 4.7, 2.78, 0.12; slab("Panel", pw, ph, pt, 0.20, WHITE, T((0, 0, ph / 2 + 0.002)) @ UP @ T((0, 0, -pt)), 0.02)   # its face is the plane y=0
    for sx in (-1, 1): box("FootP", (sx * 1.7 - 0.11, -0.36, 0), (sx * 1.7 + 0.11, 0.46, 0.07), WHITE, 0.02)
    F_ = lambda x, z_: T((x, -0.045, z_)) @ UP
    zA, zB, zC = 18, 12, 20; rA, rB, rC = (MODU * z_ / 2 for z_ in (zA, zB, zC)); pA = Vector((-1.26, 0.0, 1.05)); th1 = R(38); pB = pA + Vector((math.cos(th1), 0, math.sin(th1))) * (rA + rB + 0.006); th2 = R(-22); pC = pB + Vector((math.cos(th2), 0, math.sin(th2))) * (rB + rC + 0.006)
    print("GEARS", [tuple(round(v, 3) for v in p) for p in (pA, pB, pC)]); GT = 0.17
    phA = 0.0; phB = th1 + math.pi + math.pi / zB - (phA - th1) * zA / zB; phC = th2 + math.pi + math.pi / zC - (phB - th2) * zB / zC
    for n, p, z_, ph_, m_ in (("gearA", pA, zA, phA, WHITE), ("gearB", pB, zB, phB, BLUE), ("gearC", pC, zC, phC, WHITE)):
        M = F_(p.x, p.z) @ Matrix.Rotation(ph_, 4, "Z"); mover(n, [gear(n, z_, GT, m_, M, 0.075)], M); rod("Pin", 0.070, (p.x, 0.0, p.z), (p.x, -0.045 - GT - 0.05, p.z), STEEL, None, None, 32, 0.010)
    SHEET["gearB"] = dict(of=["gearB"], m=T((pB.x, -0.0012, pB.z)) @ UP, box=(-1.1, -1.1, 1.1, 1.1), pose=1.0, on="set")
    def pose(u): put("gearB", MOV["gearB"]["at"] @ T((0, 0, 1.5 * (1 - u))))
    def turn(a):                                                                # they never stand still on the page: see spun() below
        for n, q in (("gearA", a), ("gearB", -a * zA / zB), ("gearC", a * zA / zC)): put(n, MOV[n]["at"] @ rot(0, 0, q))
    TURN = (turn, 360 / zA)
    view("main", (-2.2, -7.4, 2.3), (0.02, 0.0, 1.30), 47.0, (4, 3)); LOOK.update(k=0.5, fx=(-3.5, 6.1), fy=(-2.9, 1.8), floor=704, set=640, movers=896); LOOK["ratio"] = [zA / zB, zB / zC]

elif SET == "stack":                                                       # what an app is made of: five layers, each with its name
    w, d, t, r_ = 3.0, 2.1, 0.36, 0.24; STEP = 0.52; NAMES = ["Shipping", "AI", "Web and back end", "Android", "Apple platforms"]; YAW = rot(0, 0, -24)
    for i, n in enumerate(NAMES):
        M = YAW @ T((0, 0, 0.004 + i * STEP)); a = slab("Slab", w, d, t, r_, WHITE, M, 0.03, 14); o, wd = word("Name", n, 0, 0.026, WHITE, M @ T((-w / 2 + 0.27, -d / 2 + 0.004, t / 2 - 0.075)) @ UP, 0, 0.235)
        mover("s%d" % i, [a], M, True); mover("n%d" % i, [o], M, True); print("label", n, round(wd, 2))
    view("main", (-1.6, -9.6, 5.2), (0.02, 0.0, 1.10), 68.0, (1, 1)); LOOK.update(k=0.55, fx=(-3.1, 4.6), fy=(-3.0, 2.8), floor=768, set=0, movers=1280)

elif SET == "about":                                                       # my portrait, cut out and standing
    D = json.load(open(os.path.join(HERE, "portrait.json"))); s = 2.15 / 460; Z0 = 0.16; P2 = lambda l: [((x - 305) * s, (549.5 - y) * s) for x, y in l]
    M = T((0, 0, Z0 + 0.002)) @ rot(0, 0, 10) @ UP; o = [rod("Plinth", 1.36, (0, 0, 0), (0, 0, Z0), BLUE, seg=96, bev=0.02)]   # it turns with him, so his shadow on it does too
    o.append(prism("Plate", [P2(l) for l in D["plate"]], 0.20, WHITE, M @ T((0, 0, -0.10)), 0.008)); o.append(prism("Ink", [P2(l) for l in D["ink"]], 0.075, INK, M @ T((0, 0, 0.099)), 0.006))
    for k, up in ((0, 0.13), (2, 0.15), (4, 0.17)): o.append(prism("Phones", [P2(l) for l in D["inlay"][k]["line"]], up, BLUE, M @ T((0, 0, 0.099)), 0.006))
    mover("man", o, T((0, 0, Z0 + 0.002)) @ rot(0, 0, 10)); view("main", (0.9, -8.0, 1.75), (0.02, 0, 1.17), 74.0, (1, 1)); LOOK.update(k=0.5, fx=(-3.7, 2.9), fy=(-2.6, 2.2), floor=768, set=512, movers=896)

elif SET == "contact":                                                     # a letter box: the letter goes in when the message is sent, and the flag goes up
    Sz = 1.0; YAW = rot(0, 0, -34); B = T((0, 0, 1.16)) @ YAW; bw, bh, bl = 0.74, 0.50, 1.36
    def arch(w, h, n=26): return [(-w / 2, 0), (w / 2, 0)] + [(w / 2 * math.cos(a), h + w / 2 * math.sin(a)) for a in [math.pi * i / n for i in range(n + 1)]]
    FR = B @ T((0, -bl / 2, 0)) @ UP                                       # the opening: x across, y up, z out of it
    prism("Shell", [arch(bw, bh), [(x * (1 - 0.07 / bw * 1), 0.030 + y * (1 - 0.055 / (bh + bw / 2))) for x, y in arch(bw, bh)]], bl - 0.02, BLUE, FR @ T((0, 0, -bl + 0.02)), 0.010); prism("BackWall", [arch(bw - 0.01, bh - 0.004)], 0.03, BLUE, FR @ T((0, 0.004, -bl)), 0.008)
    box("Post", (-0.085, -0.085, 0), (0.085, 0.085, 1.10), WHITE, 0.012, YAW); box("Shelf", (-0.27, -0.46, 1.09), (0.27, 0.46, 1.159), WHITE, 0.012, YAW); rod("Base", 0.46, (0, 0, 0), (0, 0, 0.05), WHITE, seg=64, bev=0.012)
    DH = FR @ T((0, 0.0, 0.012)); a = prism("Door", [arch(bw, bh)], 0.028, pmat("BlueMatt", (0.035, 0.085, 0.62), 0.95), DH @ rot(88), 0.008); k_ = rod("Knob", 0.030, (0, bh + bw / 2 - 0.10, 0.026), (0, bh + bw / 2 - 0.10, 0.085), GOLD, DH @ rot(88), None, 24, 0.008); mover("door", [a, k_], DH @ rot(88))
    FL = B @ T((bw / 2 + 0.008, -0.20, 0.36)) @ rot(0, 90, 0); fa = [slab("Arm", 0.60, 0.055, 0.016, 0.026, RED, FL @ T((-0.25, 0, 0)), 0.004), slab("Pennant", 0.17, 0.25, 0.016, 0.018, RED, FL @ T((-0.47, 0.12, 0)), 0.004)]
    mover("flag", fa, FL); rod("Bolt", 0.030, (0, 0, 0), (0, 0, 0.030), GOLD, FL, None, 20, 0.006)
    LT = FR @ T((0.0, 0.16, 0.30)) @ rot(-90) @ rot(0, 0, 0); env = [slab("Envelope", 0.52, 0.80, 0.016, 0.014, WHITE, LT, 0.004)]
    env.append(slab("Stamp", 0.10, 0.13, 0.002, 0.006, BLUE, LT @ T((0.17, 0.30, 0.0158)))); [env.append(box("Line", (-0.14, -0.006, 0), (0.14 - 0.05 * j, 0.006, 0.0014), GREY, 0, LT @ T((0.0, -0.02 - 0.055 * j, 0.0158)))) for j in range(3)]
    mover("letter", env, LT); view("main", (-2.0, -8.0, 2.7), (0.0, -0.05, 1.14), 50.0, (2, 1)); LOOK.update(k=0.5, fx=(-3.0, 4.9), fy=(-2.8, 2.2), floor=832, set=896, movers=640, alone=True, apart=("flag",))   # the letter must not stay printed on the door, nor the raised flag's shadow on the box

# ---- the floor that turns up into a wall
def squeeze(v, a, b, m0, m1, t0, t1):
    if v < m0: return (v - a) / (m0 - a) * t0
    if v > m1: return t1 + (v - m1) / (b - m1) * (1 - t1)
    return t0 + (v - m0) / (m1 - m0) * (t1 - t0)
K = LOOK["k"]; half, front, back, wall, rad = 14.0 * K, 13.0 * K, (6.0 if not SET.startswith("home") else 9.0) * K, 9.0 * K, 3.5 * K
prof = [(-front + (front + back - rad) * i / 40, 0.0) for i in range(41)] + [(back - rad + rad * math.sin(a), rad - rad * math.cos(a)) for a in [math.pi / 2 * i / 24 for i in range(1, 25)]] + [(back, rad + (wall - rad) * i / 8) for i in range(1, 9)]
V, F = [(-half + 2 * half * i / 60, y, z) for i in range(61) for y, z in prof], []; k = len(prof)
for i in range(60):
    for j in range(k - 1): F.append((i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1))
me = bpy.data.meshes.new("Stage"); me.from_pydata(V, [], F); ST = new("Stage", me, FLOOR); uv = me.uv_layers.new(name="Bake"); flat, arc = front + back - rad, rad * math.pi / 2; tot = flat + arc + wall - rad
for p in me.polygons: p.use_smooth = True
for lo in me.loops:
    c = me.vertices[lo.vertex_index].co; s = c.y + front if c.z < 1e-5 else flat + rad * math.asin(max(-1, min(1, (c.y - (back - rad)) / rad))) if c.y < back - 1e-5 else flat + arc + c.z - rad
    uv.data[lo.index].uv = (squeeze(c.x, -half, half, *LOOK["fx"], 0.03, 0.97), squeeze(s, 0, tot, LOOK["fy"][0] + front, LOOK["fy"][1] + front, 0.04, 0.80))

# ---- light: the same studio as FILMS, its size scaled with the set
wd = bpy.data.worlds.new("W"); sc.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes["Background"]
def lamp(kind, col, e, loc, aim, size=None, ang=1.3):
    l = bpy.data.lights.new(kind, kind); l.color = col; l.energy = e; o = bpy.data.objects.new(kind, l); COLL.objects.link(o)
    if kind == "SUN": l.angle = R(ang)
    else: l.shape = "RECTANGLE"; l.size, l.size_y = size
    o.location = loc; o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
def set_light(L_):
    for o in list(bpy.data.objects):
        if o.type == "LIGHT": bpy.data.objects.remove(o, do_unlink=True)
    ST.visible_shadow = L_ != "day"; cy = VIEW[next(iter(VIEW))]["cam"][1]
    for m in bpy.data.materials:
        if m.name.startswith("Screen_"): m.node_tree.nodes["Emission"].inputs["Strength"].default_value = 0.9 if L_ == "day" else 1.5
    if "sweep" in LOOK:                                                    # a round pool of light: its edge draws an arc across the wall
        p_, a_, w_ = LOOK["sweep"]; l = bpy.data.lights.new("SPOT", "SPOT"); l.color = (1.0, 0.93, 0.84) if L_ == "day" else (0.52, 0.64, 1.0); l.energy = 2600 if L_ == "day" else 330; l.spot_size = R(w_); l.spot_blend = 0.10; l.shadow_soft_size = 0.05
        o = bpy.data.objects.new("SPOT", l); COLL.objects.link(o); o.location = p_; o.rotation_euler = (Vector(a_) - Vector(p_)).to_track_quat("-Z", "Y").to_euler()
    if L_ == "day":
        bg.inputs[0].default_value = (0.80, 0.87, 1.0, 1); bg.inputs[1].default_value = 0.26; lamp("SUN", (1.0, 0.93, 0.83), 3.9, (0, 0, 0), (0.64, -0.60, -0.52))
        lamp("AREA", (1.0, 0.965, 0.91), 820 * K * K, (-1.5 * K, back - 4.6 * K, wall + 1.5 * K), (0.5 * K, back, 2.0 * K), (25 * K, 2.5 * K)); lamp("AREA", (1.0, 0.97, 0.93), 600 * K * K, (-7.0 * K, -10.8 * K, 7.5 * K), (0.5 * K, 0, 1.6 * K), (5 * K, 3 * K))
    else:
        big = SET.startswith("home"); f_ = 2.05 if SET == "work" else 1.0; bg.inputs[0].default_value = (0.35, 0.45, 0.75, 1); bg.inputs[1].default_value = 0.014 if big else 0.008
        lamp("AREA", (0.55, 0.68, 1.0), (230 if big else 150) * K * K, (3.0 * K, 1.5 * K, wall - 1.2 * K), (0.5 * K, 0, 0.8 * K), (9 * K, 2 * K))
        if not big:                                                        # a lamp of its own for each small thing: warm in front, a cold edge from behind
            c_ = Vector(VIEW[next(iter(VIEW))]["aim"]); l = bpy.data.lights.new("SPOT", "SPOT"); l.color = (1.0, 0.84, 0.64); l.energy = 620 * f_ * f_; l.spot_size = R(44); l.spot_blend = 0.75; l.shadow_soft_size = 0.16 * f_
            o = bpy.data.objects.new("SPOT", l); COLL.objects.link(o); o.location = c_ + f_ * Vector((-3.4, -4.6, 4.4)); o.rotation_euler = (c_ - o.location).to_track_quat("-Z", "Y").to_euler()
            lamp("AREA", (0.50, 0.64, 1.0), 70 * f_ * f_, tuple(c_ + f_ * Vector((3.0, 1.6, 2.6))), tuple(c_), (1.2 * f_, 2.2 * f_))
        lamp("AREA", (1.0, 0.86, 0.68), 60 * K * K, (-6.0 * K, -8.0 * K, 6.0 * K), (0, 0, 0.8 * K), (3 * K, 2 * K))          # one warm lamp, so the faces are read at night
set_light(LIGHT); pose(POSE); bpy.context.view_layer.update()

def aim(v):
    V_ = VIEW[v]; cam.location = V_["cam"]; cam.rotation_euler = (Vector(V_["aim"]) - Vector(V_["cam"])).to_track_quat("-Z", "Y").to_euler(); cam.data.lens = V_["lens"]; cam.data.shift_x = V_["shift"]; cam.data.sensor_fit = "HORIZONTAL"
    sc.render.resolution_x, sc.render.resolution_y = W, int(W * V_["res"][1] / V_["res"][0])
cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam")); COLL.objects.link(cam); sc.camera = cam; aim(next(iter(VIEW)))
sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = opt("--samples", 32, int); sc.cycles.use_denoising = True; sc.cycles.denoiser = "OPENIMAGEDENOISE"; sc.cycles.max_bounces = 6; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.03
sc.view_settings.view_transform = "Standard"; sc.render.resolution_percentage = 100; sc.render.image_settings.file_format = "PNG"
if MODE == "preview":
    for v in (opt("--view", ",".join(VIEW))).split(","):
        aim(v); sc.render.filepath = os.path.join(OUT, "set_%s_%s_%s%s.png" % (SET, v, LIGHT, opt("--tag", ""))); bpy.ops.render.render(write_still=True)

if MODE == "bake":
    import numpy as np, time
    T0 = time.time(); Q = opt("--q", 1.0, float); pose(1.0); shiny = lambda o: o.data.materials[0].name in ("Titanium", "Steel", "Brass", "Glass")
    def fuse(l):
        """Blender works out the whole scene again for every object it bakes: few objects, few times"""
        r = []
        for part_ in ([o for o in l if not shiny(o)], [o for o in l if shiny(o)]):
            if not part_: continue
            for o in part_: o.data = o.data.copy()
            bpy.ops.object.select_all(action="DESELECT")
            for o in part_: o.select_set(True)
            bpy.context.view_layer.objects.active = part_[0]
            if len(part_) > 1: bpy.ops.object.join()
            r.append(part_[0])
        return r
    fuse([o for o in COLL.objects if o.type == "MESH" and o is not ST and "mv" not in o and "screen" not in o])
    for n, m in MOV.items():
        glass_ = [(o, r) for o, r in zip(m["objs"], m["rest"]) if "screen" in o]; one = fuse([o for o in m["objs"] if "screen" not in o]); m["objs"] = one + [o for o, _ in glass_]; bpy.context.view_layer.update(); m["rest"] = [m["at"].inverted() @ o.matrix_world for o in one] + [r for _, r in glass_]
    mv_obs = {o: n for n, m in MOV.items() for o in m["objs"]}
    screens = [s["ob"] for s in SCR.values()]; obs = [o for o in COLL.objects if o.type == "MESH" and o is not ST]; movers = [o for o in obs if o in mv_obs and o not in screens]; still = [o for o in obs if o not in mv_obs]
    def pick(l):
        bpy.ops.object.select_all(action="DESELECT")
        for o in l: o.select_set(True)
        bpy.context.view_layer.objects.active = l[0]
    def seen(o, turn):
        """the faces some camera of the set can meet; a mover also turns a little"""
        mw = o.matrix_world; n3 = mw.to_3x3().inverted().transposed(); cams = [Vector(v["cam"]) for v in VIEW.values()]
        return [p.index for p in o.data.polygons if any((n3 @ p.normal).normalized().dot((c - mw @ p.center).normalized()) > (-0.55 if turn else -0.12) for c in cams)]
    vis = {}
    for l in (movers, still):
        if not l: continue
        for o in l:
            if o.data.users > 1: o.data = o.data.copy()
            vis[o.name] = set(seen(o, l is movers)) if SET not in ("app", "part") or l is still else set(range(len(o.data.polygons))); u = o.data.uv_layers.new(name="Bake"); o.data.uv_layers.active = u
            for p in o.data.polygons: p.select = p.index in vis[o.name]
        sc.tool_settings.mesh_select_mode = (False, False, True); pick(l); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.uv.smart_project(angle_limit=R(62), island_margin=0.0, area_weight=0.6, correct_aspect=True, scale_to_bounds=False)
        bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, margin_method="FRACTION", margin=0.004, shape_method="AABB"); bpy.ops.object.mode_set(mode="OBJECT")
        for o in l:
            u = o.data.uv_layers["Bake"].data
            for p in o.data.polygons:
                if p.index not in vis[o.name]:
                    for li in p.loop_indices: u[li].uv = (0.0005, 0.0005)
    vis[ST.name] = set(range(len(ST.data.polygons)))
    bk = sc.render.bake; bk.view_from = "ACTIVE_CAMERA"; bk.margin_type = "EXTEND"; bk.use_clear = True
    def bake(l, n, spp, adapt=0.012, denoise=True):
        img = bpy.data.images.new("bake", n, n, float_buffer=True, alpha=False); img.colorspace_settings.name = "Linear Rec.709"
        for o in l:
            for s in o.material_slots:
                nt = s.material.node_tree; t = nt.nodes.get("BAKE_T") or nt.nodes.new("ShaderNodeTexImage"); t.name = "BAKE_T"; t.image = img
                for nd in nt.nodes: nd.select = False
                t.select = True; nt.nodes.active = t; u = nt.nodes.get("BAKE_U") or nt.nodes.new("ShaderNodeUVMap"); u.name = "BAKE_U"; u.uv_map = "Bake"; nt.links.new(u.outputs[0], t.inputs[0])
        sc.cycles.use_denoising = denoise; sc.cycles.samples = spp; sc.cycles.adaptive_threshold = adapt; bk.margin = 0; pick(l)
        bpy.ops.object.bake(type="COMBINED", pass_filter={"EMIT", "DIRECT", "INDIRECT", "COLOR", "DIFFUSE", "GLOSSY", "TRANSMISSION"}, use_selected_to_active=False)
        a = np.empty(n * n * 4, dtype=np.float32); img.pixels.foreach_get(a); bpy.data.images.remove(img); return a.reshape(n, n, 4)[:, :, :3]
    def save(name, a): np.save(os.path.join(OUT, "%s_%s.npy" % (SET, name)), a.astype(np.float16)); print("BAKED", name, a.shape[0], round(time.time() - T0), "s", flush=True)
    def two(l, n, spp):                                                    # shiny things without the denoiser, which smears them
        a = [o for o in l if not shiny(o)]; b = [o for o in l if shiny(o)]; r = [bake(a, n, spp * 6)] if a else []
        if b: r.append(bake(b, n, spp * 10, 0.012, False))
        return r[0] if len(r) == 1 else np.maximum(*r)
    def spun(f, way, k):
        """the mean light over a turn, for things that keep turning: one frozen pose would travel round with them"""
        if not TURN: return f()
        r = 0
        for i in range(k): TURN[0](way * i / k); r = r + f() / k
        TURN[0](0); return r
    def alone(n, spp):
        """each turning thing by itself: a neighbour's shade and colour would stay printed on its side"""
        r = 0
        for a in MOV:
            for b in MOV:
                for o in MOV[b]["objs"]: o.hide_render = a != b
            r = r + spun(lambda: two(MOV[a]["objs"], n, spp), 360, 8)
        for b in MOV:
            for o in MOV[b]["objs"]: o.hide_render = False
        return r
    travel = {n for s in SHEET.values() for n in s["of"]}
    for L_, spp in (("day", max(2, int(16 * opt("--spp", 1.0, float)))), ("night", max(3, int(24 * opt("--spp", 1.0, float))))):
        set_light(L_); pose(1.0)
        for n in travel:
            for o in MOV[n]["objs"]: o.hide_render = True
        save("floor_" + L_, bake([ST], int(LOOK["floor"] * Q), spp * 3))
        if ONLY: continue
        onset = {n for s in SHEET.values() if s.get("on") == "set" for n in s["of"]}
        for n in travel - onset:
            for o in MOV[n]["objs"]: o.hide_render = False
        away = [o for n in LOOK.get("apart", ()) for o in MOV[n]["objs"]]
        for o in away: o.hide_render = True
        if still: save("set_" + L_, spun(lambda: two(still, int(LOOK["set"] * Q), spp // 2 if TURN else spp), TURN and TURN[1], 6))
        for o in away: o.hide_render = False
        for n in onset:
            for o in MOV[n]["objs"]: o.hide_render = False
        save("movers_" + L_, alone(int(LOOK["movers"] * Q), spp // 4 if TURN else spp) if TURN or LOOK.get("alone") else two(movers, int(LOOK["movers"] * Q), spp))
        for k_, s in SHEET.items():
            pose(s["pose"]); x0, y0, x1, y1 = s["box"]; me = bpy.data.meshes.new("Sheet"); me.from_pydata([(x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0)], [], [(0, 1, 2, 3)]); u = me.uv_layers.new(name="Bake")
            for q, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): u.data[q].uv = c
            o = new("Sheet", me, (WHITE if s.get("on") else FLOOR).copy()); o.matrix_world = s["m"] @ T((0, 0, 0.0008)); r = []
            for hid in (False, True):
                for n in travel:
                    for q in MOV[n]["objs"]: q.hide_render = hid or n not in s["of"]
                r.append(spun(lambda: bake([o], 224, spp * 12, 0.006), TURN and TURN[1], 6).mean(-1))
            for n in travel:
                for q in MOV[n]["objs"]: q.hide_render = False
            bpy.data.objects.remove(o); save("sheet_%s_%s" % (k_, L_), np.repeat(np.where(r[1] > 2e-3, r[0] / np.maximum(r[1], 2e-3), 1)[..., None], 3, -1)); pose(1.0)
    # ---- the shapes, each mover in its own frame; the page has y up
    C = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1))); Ci = C.inverted(); m16 = lambda M: [round(v, 5) for c in (C @ M @ Ci).transposed() for v in c]; yup = lambda v: [round(v[0], 4), round(v[2], 4), round(-v[1], 4)]
    def dump(l, name, frame):
        P, U, I, seenv = [], [], [], {}
        for o in l:
            me = o.data; me.calc_loop_triangles(); mw = frame @ o.matrix_world; uv = me.uv_layers["Bake"].data
            for t in me.loop_triangles:
                if t.polygon_index not in vis[o.name]: continue
                tri = []
                for li in t.loops:
                    p = mw @ me.vertices[me.loops[li].vertex_index].co; w_ = uv[li].uv; key = (round(p.x, 4), round(p.y, 4), round(p.z, 4), round(w_.x, 5), round(w_.y, 5))
                    if key not in seenv: seenv[key] = len(P); P.append((p.x, p.z, -p.y)); U.append((w_.x, w_.y))
                    tri.append(seenv[key])
                if len(set(tri)) == 3: I.extend(tri)
        np.savez(os.path.join(OUT, "%s_%s_mesh.npz" % (SET, name)), P=np.array(P, np.float32), U=np.array(U, np.float32), I=np.array(I, np.uint32)); print("MESH", name, len(P), len(I) // 3)
    dump([ST], "floor", Matrix())
    if ONLY: open(os.path.join(OUT, "done_" + SET), "w").write("ok"); sys.exit()
    if still: dump(still, "set", Matrix())
    for n, m in MOV.items(): dump([o for o in m["objs"] if o not in screens], n, m["at"].inverted())
    corner = lambda n: [yup(MOV[n]["at"].inverted() @ (o.matrix_world @ Vector(c))) for o in MOV[n]["objs"][:1] for c in o.bound_box]
    info = dict(views={n: dict(cam=yup(v["cam"]), aim=yup(v["aim"]), tan=[round(18 / v["lens"], 5), round(18 / v["lens"] * v["res"][1] / v["res"][0], 5)], shift=round(-v["shift"] * 36 / v["lens"], 5)) for n, v in VIEW.items()},
                movers={n: dict(at=m16(m["at"]), tint=m["tint"], box=corner(n)) for n, m in MOV.items()}, still=bool(still), ratio=LOOK.get("ratio"),
                screens={n: dict(on=s["on"], m=m16(s["m"]), w=round(s["w"], 5), h=round(s["h"], 5), r=round(s["r"], 5)) for n, s in SCR.items()}, sheets={n: dict(m=m16(s["m"]), box=s["box"], of=s["of"][0] if s.get("local") else None) for n, s in SHEET.items()})
    json.dump(info, open(os.path.join(OUT, SET + "_info.json"), "w")); open(os.path.join(OUT, "done_" + SET), "w").write("ok"); print("ALL", SET, round(time.time() - T0), "s")
