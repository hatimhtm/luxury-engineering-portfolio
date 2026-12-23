"""Turns the Blender bakes of films_set.py into the files the page loads (public/work/stage).
python pack.py BAKES_DIR OUT_DIR    (needs numpy and pillow; glow.json holds each film's colour, 8 times a second)
Light is stored as the square root of (light / gain), so 8 bits are enough even in the dark layer."""
import json, os, struct, sys
import numpy as np
from PIL import Image
src, out = sys.argv[1:3]
GLOW = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "glow.json")))
def fill(a, mask, steps=24):
    """grows the edges of every island into the empty parts, so nothing dark bleeds in when the map is shrunk"""
    a = a.copy(); m = mask.copy()
    for _ in range(steps):
        s = np.zeros_like(a); n = np.zeros(m.shape, np.float32)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            r = np.roll(m, (dy, dx), (0, 1)); s += np.roll(a, (dy, dx), (0, 1)) * r[..., None]; n += r
        new = (~m) & (n > 0); a[new] = s[new] / n[new][:, None]; m |= new
    a[~m] = a[m].mean(0); return a
def clean(a, m):
    """the denoiser smears the empty black around an island into its outermost texels, which draws a dark line along every edge: those texels take
    the light of the ones further in; a strip too thin to have an inside keeps the brightest of its neighbours"""
    shift = [(y, x) for y in (-1, 0, 1) for x in (-1, 0, 1) if y or x]; core = m.copy()
    for d in shift: core &= np.roll(m, d, (0, 1))
    near = core.copy()
    for _ in range(2):
        for d in shift[1::2]: near = near | np.roll(near, d, (0, 1))
    thin = m & ~near; top = a.copy()
    for d in shift: top = np.maximum(top, np.where(np.roll(m, d, (0, 1))[..., None], np.roll(a, d, (0, 1)), 0))
    return np.where(thin[..., None], top, a), core | thin
def tex(name, a, gain_pct, q, cover=None):
    a = np.clip(np.nan_to_num(a.astype(np.float32)), 0, None)
    if cover is not None: a = fill(*clean(a, cover))
    k = float(min(np.percentile(a.max(-1), gain_pct), 1.9)) or 1.0
    v = np.sqrt(np.clip(a / k, 0, 1)) * 255
    v += np.random.default_rng(1).random(v.shape[:2])[..., None] - 0.5
    Image.fromarray(np.clip(v + 0.5, 0, 255).astype(np.uint8)).save(os.path.join(out, name + ".webp"), quality=q, method=6); return round(k, 5)
def cover(U, I, n):
    """which texels the visible triangles touch"""
    m = np.zeros((n, n), bool); t = U[I.reshape(-1, 3)] * n
    for tri in t:
        x0, y0 = np.floor(tri.min(0)).astype(int); x1, y1 = np.ceil(tri.max(0)).astype(int) + 1
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, n), min(y1, n)
        if x1 <= x0 or y1 <= y0: continue
        xs, ys = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); a, b, c = tri
        d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-9: continue
        u = ((b[1] - c[1]) * (xs - c[0]) + (c[0] - b[0]) * (ys - c[1])) / d; v = ((c[1] - a[1]) * (xs - c[0]) + (a[0] - c[0]) * (ys - c[1])) / d
        m[y0:y1, x0:x1] |= (u > -.02) & (v > -.02) & (u + v < 1.02)
    return m
def taller(f, up=6.0):
    """the wall carried on above its top edge in the light it has there, so a squarer screen never looks over it"""
    P, N, U, I = f["P"], f["N"], f["U"], f["I"].reshape(-1, 3); top = np.flatnonzero(P[:, 1] > P[:, 1].max() - 1e-3); top = top[np.argsort(P[top, 0])]
    Q = P[top].copy(); Q[:, 1] += up; n, b = len(P), len(top); a, c = np.arange(b - 1), np.arange(1, b); t = top
    J = np.vstack([np.stack([t[a], t[c], n + c], 1), np.stack([t[a], n + c, n + a], 1)]).astype(I.dtype)
    w = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])[:, 2].sum(); return dict(P=np.vstack([P, Q]), N=np.vstack([N, N[top]]), U=np.vstack([U, U[top]]), I=np.vstack([I, J if w > 0 else J[:, ::-1]]).reshape(-1))
def part(name, f, nor, blob):
    P, N, U, I = f["P"], f["N"], f["U"], f["I"]; lo, hi = P.min(0), P.max(0); sz = np.maximum(hi - lo, 1e-6); n = len(P)
    b = np.zeros((n, 16 if nor else 12), np.uint8)
    b[:, 0:6] = np.round((P - lo) / sz * 65535).astype("<u2").view(np.uint8).reshape(n, 6); b[:, 8:12] = np.round(np.clip(U, 0, 1) * 65535).astype("<u2").view(np.uint8).reshape(n, 4)
    if nor: b[:, 12:15] = np.round(np.clip(N, -1, 1) * 127).astype(np.int8).view(np.uint8)
    wide = n > 65535
    def add(x):
        while len(blob) % 4: blob.append(0)
        at = len(blob); blob.extend(x); return at
    return dict(name=name, v=n, i=len(I), at=add(b.tobytes()), idx=add(I.astype("<u4" if wide else "<u2").tobytes()), wide=bool(wide), min=[round(float(x), 5) for x in lo], size=[round(float(x), 5) for x in sz])
def save(name, head, blob):
    h = json.dumps(head, separators=(",", ":")).encode()
    h += b" " * (-len(h) % 4)
    open(os.path.join(out, name + ".bin"), "wb").write(struct.pack("<I", len(h)) + h + bytes(blob))
jet = np.load(src + "/jet_mesh.npz"); jt = np.load(src + "/jet_tex.npy"); blob = bytearray()
gj = tex("jet", jt, 99.8, 86, cover(jet["U"], jet["I"], jt.shape[0])); save("jet", dict(parts=[part("jet", jet, True, blob)]), blob)
SHAPE = {"wide": dict(safe=[1.0, 0.80], raise_=0.0, jet=dict([("from", [10.5, 3.5, -1.9]), ("to", [-11.5, 3.9, -1.9]), ("scale", 2.7 / 46)]), start=2.4,
                      leave=dict(cam=[-0.9, 1.55, -2.8], aim=[0.1, -0.35, 0.0]), vault=[-0.125, 0, 0, -0.4375], cut=2.2),
         "tall": dict(safe=[1.0, 0.86], raise_=0.105, jet=dict([("from", [5.4, 5.3, -1.9]), ("to", [-6.0, 5.65, -1.9]), ("scale", 2.35 / 46)]), start=-1.3,
                      leave=dict(cam=[-0.6, 1.6, -3.0], aim=[0.1, -0.55, 0.0]), vault=[0, 8, 0, -13.6], cut=0.2)}
LIGHTS = (("day", "day"), ("night", "night"), ("screen", "film"), ("lamps", "lamps")); MOVERS = ("door", "wheel", "slab", "ladder")
Q = {"stage": 95, "letters": 93, "picture": 90}
for lay in ("wide", "tall"):
    if not os.path.exists(f"{src}/{lay}_info.json"): continue
    info = json.load(open(f"{src}/{lay}_info.json")); blob = bytearray(); parts = []; gain = {"jet": gj}
    load = lambda n: np.load(f"{src}/{lay}_{n}.npy").astype(np.float32)
    for g in ("stage", "letters", "props", "picture"):
        f = np.load(f"{src}/{lay}_{g}_mesh.npz"); f = taller(f) if g == "stage" else f; parts.append(part(g, f, False, blob))
        for l, nm in LIGHTS:
            a = load(f"{g}_{l}"); gain[f"{g}-{nm}"] = tex(f"{lay}-{g}-{nm}", a, 99.7, Q.get(g, 86), None if g == "stage" else cover(f["U"], f["I"], a.shape[0]))
    # what moves: its two poses side by side in one picture, shut on the left, open on the right
    fs = [np.load(f"{src}/{lay}_{m}_mesh.npz") for m in MOVERS]; parts += [part(m, f, False, blob) for m, f in zip(MOVERS, fs)]
    for l, nm in LIGHTS:
        one = load(f"movers_{l}_1"); n = one.shape[0]; c = np.logical_or.reduce([cover(f["U"], f["I"], n) for f in fs])
        zero = np.zeros_like(one) if l == "lamps" else fill(load(f"movers_{l}_0"), c); gain[f"movers-{nm}"] = tex(f"{lay}-movers-{nm}", np.hstack([zero, fill(one, c)]), 99.7, 88)
    # the shadows that travel with the slab and the door: day over night, slab beside door; plain floor is white
    e = np.clip(np.minimum(np.linspace(0, 1, 160), np.linspace(1, 0, 160)) / 0.09, 0, 1); e = np.outer(e, e)[..., None]
    sh = lambda k, l: 1 - (1 - load(f"shade_{k}_{l}")) * e
    im = np.vstack([np.hstack([sh("slab", l), sh("door", l)]) for l in ("day", "night")]); Image.fromarray((np.clip(im, 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(out, f"{lay}-shade.webp"), quality=92, method=6)
    a = info["aspect"]; half = 18.0 / info["lens"]; tan = [half, half / a] if a > 1 else [half * a, half]; s = SHAPE[lay]; j = s["jet"]
    j["start"] = round((s["start"] - j["from"][0]) / (j["to"][0] - j["from"][0]), 4)
    keep = {k: info[k] for k in ("cam", "aim", "screen", "door", "slab", "ladder", "hit")}
    save(lay, dict(parts=parts, gain=gain, glow=GLOW, tan=[round(t, 5) for t in tan], safe=s["safe"], jet=j, leave=s["leave"], vault=s["vault"], cut=s["cut"], **{"raise": s["raise_"]}, **keep), blob)
    print(lay, tan, {k: v for k, v in gain.items()})
print({f: os.path.getsize(os.path.join(out, f)) // 1024 for f in sorted(os.listdir(out))})
