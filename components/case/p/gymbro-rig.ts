/** The macaque of the app, drawn from the app's own file: every part has four drawings, one for each level, and anything between two levels is worked out. */
type Shape = { d: string; fill: string; mode?: number; width?: number; clip?: string[] };
type Item = { part: string; group?: string; fill?: string; x: number; y: number; r?: number; sx?: number; sy?: number; view?: string; expression?: string; w?: number; h?: number };
type File = { c: Record<string, string>; parts: Record<string, { fill: string; d: string[][] }>; heads: Record<string, { under: Shape[]; nose: Shape[]; ex: Record<string, { eyes: Shape[]; mouth: Shape[] }> }>; poses: Record<string, { st: Item[][]; faces: string[] }> };
const D = Math.PI / 180, lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export class Macaque {
    private paths = new Map<string, Path2D>(); private nums = new Map<string, number[]>();
    constructor(private f: File) {}
    private values(d: string) { let v = this.nums.get(d); if (!v) { v = (d.match(/-?\d*\.?\d+/g) ?? []).map(Number); this.nums.set(d, v); } return v; }
    private path(d: string) { let p = this.paths.get(d); if (!p) { p = new Path2D(d); this.paths.set(d, p); } return p; }
    private part(n: string, i: number, stage: number) {
        const q = Math.round(stage * 24) / 24, lo = Math.min(2, Math.floor(q) - 1), t = q - 1 - lo, P = this.f.parts[n]; if (t === 0) return this.path(P.d[lo][i]); if (t === 1) return this.path(P.d[lo + 1][i]);
        const key = `${n}${i}${q.toFixed(3)}`; let p = this.paths.get(key); if (!p) { const a = this.values(P.d[lo][i]), b = this.values(P.d[lo + 1][i]); let k = 0; p = new Path2D(P.d[lo][i].replace(/-?\d*\.?\d+/g, () => { const v = lerp(a[k], b[k], t).toFixed(2); k++; return v; })); this.paths.set(key, p); } return p;
    }
    private head(c: CanvasRenderingContext2D, view: string, face: string) {
        const h = this.f.heads[view], e = h.ex[face] ?? Object.values(h.ex)[0], one = (s: Shape) => { const col = this.f.c[s.fill] ?? s.fill; if (s.clip?.length) { c.save(); const u = new Path2D(); s.clip.forEach((x) => u.addPath(this.path(x))); c.clip(u); } if (s.mode === 2) { c.strokeStyle = col; c.lineWidth = s.width ?? 4; c.lineCap = c.lineJoin = "round"; c.stroke(this.path(s.d)); } else { c.fillStyle = col; c.fill(this.path(s.d)); } if (s.clip?.length) c.restore(); };
        h.under.forEach(one); e.eyes.forEach(one); h.nose.forEach(one); e.mouth.forEach(one);
    }
    /** feet on y 610 of a 600 wide sheet. low: how deep the push-up is, 0 to 1 */
    draw(c: CanvasRenderingContext2D, pose: "pushup" | "flex", stage: number, low: number, ground: string, face?: string) {
        const P = this.f.poses[pose], lo = Math.min(2, Math.floor(stage) - 1), t = stage - 1 - lo, A = P.st[lo], B = P.st[lo + 1], near = t < 0.5 ? A : B, turn = pose === "pushup" ? low * 18.5 : 0, T = { x: 100, y: 604 }, co = Math.cos(turn * D), si = Math.sin(turn * D), spin = (x: number, y: number) => ({ x: T.x + (x - T.x) * co - (y - T.y) * si, y: T.y + (x - T.x) * si + (y - T.y) * co });
        const at = near.map((n, i) => ({ ...n, x: lerp(A[i].x, B[i].x, t), y: lerp(A[i].y, B[i].y, t), r: lerp(A[i].r ?? 0, B[i].r ?? 0, t), w: lerp(A[i].w ?? 0, B[i].w ?? 0, t) }));
        if (turn) for (const side of ["arm-near", "arm-far"]) { const g = at.filter((x) => x.group === side), [up, fore, hand] = [g[0], g[1], g[2]], s = spin(up.x, up.y), w = { x: hand.x, y: hand.y }, l1 = 96 * (up.sx ?? 1), l2 = 86 * (fore.sx ?? 1), dx = w.x - s.x, dy = w.y - s.y, d = Math.min(l1 + l2 - 0.5, Math.hypot(dx, dy)), a = Math.atan2(dy, dx) + Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))), e = { x: s.x + Math.cos(a) * l1, y: s.y + Math.sin(a) * l1 }; Object.assign(up, { ...s, r: a / D }); Object.assign(fore, { ...e, r: Math.atan2(w.y - e.y, w.x - e.x) / D }); }
        for (const n of at) {
            if (n.part === "shadow") { c.fillStyle = ground; c.beginPath(); c.roundRect(n.x - n.w / 2, n.y - 9, n.w, 18, 9); c.fill(); continue; }
            let { x, y, r } = n; if (turn && !/^arm/.test(n.group ?? "") && n.part !== "foot.toes") { ({ x, y } = spin(x, y)); r += n.part === "head" ? turn * 0.35 : turn; }
            c.save(); c.translate(x, y); c.rotate(r * D); c.scale(n.sx ?? 1, n.sy ?? 1); if (n.part === "head") this.head(c, n.view!, face ?? n.expression!); else { c.fillStyle = this.f.c[n.fill ?? this.f.parts[n.part].fill]; const k = this.f.parts[n.part].d[0].length; for (let i = 0; i < k; i++) c.fill(this.part(n.part, i, stage)); } c.restore();
        }
    }
    /** the top of his head, where something heavy can lie */
    crown(low: number) { const a = low * 18.5 * D, x = 404 - 100, y = 330 - 604 + low * 9; return { x: 100 + x * Math.cos(a) - y * Math.sin(a), y: 604 + x * Math.sin(a) + y * Math.cos(a) }; }
}
