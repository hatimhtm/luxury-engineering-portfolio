"""Turns the bakes of sets.py into the files the pages load (public/work/sets):  python pack_sets.py BAKES_DIR OUT_DIR [SET ...]
One picture per light: floor, still things and movers each have their own; the travelling shadows share one small sheet."""
import json, os, struct, sys
import numpy as np
from PIL import Image
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
def fill(a, m, steps=24):
    """grows the edges of every island into the empty parts, so nothing dark bleeds in when the map is shrunk"""
    a, m = a.copy(), m.copy()
    for _ in range(steps):
        s = np.zeros_like(a); n = np.zeros(m.shape, np.float32)
        for d in ((1, 0), (-1, 0), (0, 1), (0, -1)): r = np.roll(m, d, (0, 1)); s += np.roll(a, d, (0, 1)) * r[..., None]; n += r
        new = (~m) & (n > 0); a[new] = s[new] / n[new][:, None]; m |= new
    a[~m] = a[m].mean(0); return a
def cover(fs, n):
    """which texels the visible triangles touch"""
    m = np.zeros((n, n), bool)
    for f in fs:
        for a, b, c in f["U"][f["I"].reshape(-1, 3)] * n:
            lo = np.maximum(np.floor(np.minimum(np.minimum(a, b), c)).astype(int), 0); hi = np.minimum(np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1, n)
            if (hi <= lo).any(): continue
            xs, ys = np.meshgrid(np.arange(lo[0], hi[0]) + .5, np.arange(lo[1], hi[1]) + .5); d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
            if abs(d) < 1e-9: continue
            u = ((b[1] - c[1]) * (xs - c[0]) + (c[0] - b[0]) * (ys - c[1])) / d; v = ((c[1] - a[1]) * (xs - c[0]) + (a[0] - c[0]) * (ys - c[1])) / d; m[lo[1]:hi[1], lo[0]:hi[0]] |= (u > -.02) & (v > -.02) & (u + v < 1.02)
    return m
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
def despeck(a, m, r=4):
    """black slivers where one part goes into another (a chair's posts into its back) take the middle value of the light around them"""
    lum = np.where(m, a.sum(-1), np.nan); n = len(m); c = np.zeros_like(lum); k = np.zeros_like(lum)
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1): q = np.roll(lum, (dy, dx), (0, 1)); ok = ~np.isnan(q); c += np.where(ok, q, 0); k += ok
    ys, xs = np.nonzero(m & (np.nan_to_num(lum) < .5 * c / np.maximum(k, 1))); out_ = a.copy(); t = 0
    for y, x in zip(ys, xs):
        w = (slice(max(y - r, 0), y + r + 1), slice(max(x - r, 0), x + r + 1)); v = a[w][m[w]]; mid = np.median(v, 0)
        if a[y, x].sum() < .55 * mid.sum(): out_[y, x] = mid; t += 1
    print("   slivers cleaned:", t); return out_
def lend(fs, m):
    """a facet too small to have a texel of its own, or one that curls under a thing where it meets the floor (black, and it shows as teeth), takes the
    light at the nearest corners of the facets beside it"""
    n = len(m); at = lambda u: m[tuple(np.clip((u * n).astype(int), 0, n - 1).T[::-1])]; out_, k = [], 0
    for f in fs:
        P, U, I = f["P"], f["U"], f["I"].reshape(-1, 3); t = U[I] * n; g = P[I]; side = lambda q: np.max([np.linalg.norm(q[:, i] - q[:, (i + 1) % 3], axis=1) for i in range(3)], axis=0)
        long, real = side(t), side(g); nor = np.cross(g[:, 1] - g[:, 0], g[:, 2] - g[:, 0]); nor /= np.maximum(np.linalg.norm(nor, axis=1), 1e-12)[:, None]
        W = f.get("at"); up = nor @ W[1, :3] if W is not None else nor[:, 1]; high = (g @ W[1, :3] + W[1, 3]).max(1) if W is not None else g[:, :, 1].max(1)   # as it stands in the room, not in its own frame: an open lid is not lying on the floor
        bad = ((long < 5) & ~at(t.mean(1) / n)) | ((up < -.15) & (high < .04)); good = np.unique(I[~bad])
        if bad.any() and len(good):
            dens = np.median(long[~bad] / np.maximum(real[~bad], 1e-6)); near = lambda x: good[np.argmin(((P[good] - x) ** 2).sum(-1))]; Q, V = [], []
            for tri, r in zip(g[bad], real[bad]):
                mid = tri.mean(0); w = [near(x * .98 + mid * .02) for x in tri]; u = U[w]; far = max(np.linalg.norm(u[a] - u[b]) for a, b in ((0, 1), (1, 2), (2, 0))) * n
                Q.append(tri); V.append(u if far < 1.5 * dens * r + 3 else np.repeat(U[[near(mid)]], 3, 0))
            b = len(Q); k += b; P, U, I = np.vstack([P, np.concatenate(Q)]), np.vstack([U, np.concatenate(V)]), np.vstack([I[~bad], np.arange(3 * b).reshape(-1, 3) + len(P)])
        out_.append(dict(P=P, U=U, I=I.reshape(-1).astype(np.uint32)))
    return out_, k
def tex(name, a, q, m=None):
    a = np.clip(np.nan_to_num(a.astype(np.float32)), 0, None); a = a if m is None else fill(*clean(a, m)); k = float(min(np.percentile(a.max(-1), 99.7), 1.9)) or 1.0
    v = np.sqrt(np.clip(a / k, 0, 1)) * 255 + np.random.default_rng(1).random(a.shape[:2])[..., None] - 0.5
    Image.fromarray(np.clip(v + 0.5, 0, 255).astype(np.uint8)).save(os.path.join(out, name + ".webp"), quality=q, method=6); return round(k, 5)
def part(name, f, blob):
    P, U, I = f["P"], f["U"], f["I"]; lo = P.min(0); sz = np.maximum(P.max(0) - lo, 1e-6); n = len(P); b = np.zeros((n, 12), np.uint8); wide = n > 65535
    b[:, 0:6] = np.round((P - lo) / sz * 65535).astype("<u2").view(np.uint8).reshape(n, 6); b[:, 8:12] = np.round(np.clip(U, 0, 1) * 65535).astype("<u2").view(np.uint8).reshape(n, 4)
    def add(x):
        while len(blob) % 4: blob.append(0)
        at = len(blob); blob.extend(x); return at
    return dict(name=name, v=n, i=len(I), at=add(b.tobytes()), idx=add(I.astype("<u4" if wide else "<u2").tobytes()), wide=bool(wide), min=[round(float(x), 5) for x in lo], size=[round(float(x), 5) for x in sz])
for s in sys.argv[3:] or [f[:-10] for f in sorted(os.listdir(src)) if f.endswith("_info.json")]:
    info = json.load(open(f"{src}/{s}_info.json")); blob = bytearray(); parts, gain = [], {}; mesh = lambda n: np.load(f"{src}/{s}_{n}_mesh.npz")
    groups = {"floor": ["floor"], **({"set": ["set"]} if info["still"] else {}), "movers": list(info["movers"])}
    for g, names in groups.items():
        fs = [dict(mesh(n)) for n in names]
        if g == "movers":
            for n, f in zip(names, fs): f["at"] = np.array(info["movers"][n]["at"], float).reshape(4, 4).T
        if g != "floor": m = cover(fs, np.load(f"{src}/{s}_{g}_day.npy").shape[0]); fs, k = lend(fs, m); print(s, g, "facets lent light:", k)
        parts += [part(n, f, blob) for n, f in zip(names, fs)]
        for l in ("day", "night"): a = np.load(f"{src}/{s}_{g}_{l}.npy").astype(np.float32); a = despeck(a, m) if s == "seat" and g != "floor" else a; gain[f"{g}-{l}"] = tex(f"{s}-{g}-{l}", a, 99 if g == "floor" else 90, None if g == "floor" else m)
    if info["sheets"]:                                                    # day over night, side by side; half grey leaves the floor as it is
        n = 224; e = np.clip(np.minimum(np.linspace(0, 1, n), np.linspace(1, 0, n)) / 0.12, 0, 1); e = np.outer(e, e)[..., None]; e = e * e * (3 - 2 * e)
        f = lambda k, l: np.power(1 + (np.clip(np.load(f"{src}/{s}_sheet_{k}_{l}.npy").astype(np.float32), 0, 4.5) - 1) * e, .4545) / 2
        Image.fromarray((np.clip(np.vstack([np.hstack([f(k, l) for k in info["sheets"]]) for l in ("day", "night")]), 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(out, s + "-sheets.webp"), quality=94, method=6)
    h = json.dumps(dict(parts=parts, gain=gain, groups=groups, **{k: info[k] for k in ("views", "movers", "screens", "sheets", "ratio")}), separators=(",", ":")).encode(); h += b" " * (-len(h) % 4)
    open(os.path.join(out, s + ".bin"), "wb").write(struct.pack("<I", len(h)) + h + bytes(blob)); print(s, gain, {f: os.path.getsize(os.path.join(out, f)) // 1024 for f in sorted(os.listdir(out)) if f.startswith(s + "-") or f == s + ".bin"})
