"""Turns the portrait (public/avatar.png) into outlines for the relief on the About page: python trace.py AVATAR OUT.json   (numpy, pillow)
ink: the dark shapes; plate: everything inside the figure; inlay: each light area that the ink closes in, with its box."""
import json, sys
import numpy as np
from PIL import Image, ImageDraw
a = np.asarray(Image.open(sys.argv[1]).convert("L")).astype(float); bg = a[5, 5]; n = a.shape[0]
v = np.clip((bg - a) / (bg - a.min()), 0, 1); v[[0, -1]] = 0; v[:, [0, -1]] = 0                    # 1 on ink, 0 on paper
def flood(mask, start):
    out = np.zeros_like(mask); st = [start]; out[start] = True
    while st:
        y, x = st.pop()
        for q in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= q[0] < n and 0 <= q[1] < n and mask[q] and not out[q]: out[q] = True; st.append(q)
    return out
# the drawing leaves some outlines open (the headband, the hood, the seams): these strokes close them, for the plate only
SHUT = [[(338, 97), (364, 101)], [(185, 308), (205, 306)], [(173, 352), (153, 382)], [(168, 431), (196, 424)], [(316, 548), (338, 548)], [(415, 548), (429, 548)]]
im = Image.fromarray((v * 255).astype(np.uint8)); d_ = ImageDraw.Draw(im)
for l in SHUT: d_.line(l, fill=255, width=3)
w = np.asarray(im) / 255.0
paper = v < 0.5; outside = flood(w < 0.5, (1, 1))
def grow(m): r = m.copy(); r[1:] |= m[:-1]; r[:-1] |= m[1:]; r[:, 1:] |= m[:, :-1]; r[:, :-1] |= m[:, 1:]; return r
def loops(f):
    """the half-way line of a field, as closed loops, placed between the pixels"""
    seg = {}; g = f >= 0.5
    ys, xs = np.nonzero((g[:-1, :-1] != g[1:, 1:]) | (g[:-1, 1:] != g[1:, :-1]) | (g[:-1, :-1] != g[:-1, 1:]))
    for y, x in zip(ys.tolist(), xs.tolist()):
        c = [(y, x), (y, x + 1), (y + 1, x + 1), (y + 1, x)]; cut = []
        for i in range(4):
            p, q = c[i], c[(i + 1) % 4]
            if g[p] != g[q]: t = (0.5 - f[p]) / (f[q] - f[p]); cut.append((tuple(sorted((p, q))), (p[1] + (q[1] - p[1]) * t, p[0] + (q[0] - p[0]) * t), bool(g[p])))
        if len(cut) == 4 and not cut[0][2]: cut = cut[1:] + cut[:1]
        for i in range(0, len(cut), 2):
            u, w = cut[i], cut[i + 1]
            if not u[2]: u, w = w, u
            seg[u[0]] = (w[0], u[1])
    out = []
    while seg:
        k = next(iter(seg)); line = []
        while k in seg: k, p = seg.pop(k); line.append(p)
        if len(line) > 12: out.append(line)
    return out
def thin(p, tol):
    """keeps the corners, drops what lies on a straight line"""
    p = np.array(p); far = int(np.argmax(((p - p[0]) ** 2).sum(1))); keep = {0, far, len(p)}; q = np.vstack([p, p[:1]]); st = [(0, far), (far, len(p))]
    while st:
        i, j = st.pop()
        if j - i < 2: continue
        d = q[j] - q[i]; L = np.hypot(*d) or 1; m = q[i + 1:j] - q[i]; e = np.abs(d[0] * m[:, 1] - d[1] * m[:, 0]) / L; k = int(np.argmax(e))
        if e[k] > tol: k += i + 1; keep.add(k); st += [(i, k), (k, j)]
    return [[round(float(x), 2), round(float(y), 2)] for x, y in q[sorted(keep)][:-1]]
full = np.where(outside, v * 0, 1.0); edge = grow(outside) & ~outside; full[edge] = np.maximum(w[edge], 0.5); full[outside] = np.minimum(w[outside], 0.49)
res = dict(size=n, ink=[thin(l, 0.9) for l in loops(v)], plate=[thin(l, 0.9) for l in loops(full)], inlay=[])
left = paper & ~outside
while left.any():
    m = flood(left, tuple(int(k) for k in np.argwhere(left)[0])); left &= ~m; ys, xs = np.nonzero(m)
    if m.sum() < 60: continue
    f = np.where(grow(grow(m)), 1 - v, 0.0); res["inlay"].append(dict(box=[int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())], area=int(m.sum()), line=[thin(l, 0.9) for l in loops(f)]))
json.dump(res, open(sys.argv[2], "w"), separators=(",", ":")); print({k: len(w) for k, w in res.items() if k != "size"}, [len(l) for l in res["ink"]], [(i["box"], i["area"]) for i in res["inlay"]])
