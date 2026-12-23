/**
 * A computer that cannot draw in 3D (a remote desktop, a blocked graphics driver, or one that only does it slowly in software) still gets the scene:
 * the same thing, filmed beforehand on a see-through ground and played by the scroll. The words, the colours and the layout stay the page's own.
 * /public/reel/NAME-pc|ph/reel.json says for each picture at which place of the scroll it was taken and how the camera stood, so that it lands exactly where
 * the real thing would stand in this window. `idle` are pictures that go back and forth while the visitor stays where the page begins or ends.
 */
export type Eye = { unit: number; x: number; y: number };
type Shot = [name: number, x: number, y: number, w: number, h: number, unit: number, ax: number, ay: number];
type Roll = { from: number; step: number; n: number; shots: Shot[]; idle?: { a: number; b: number; i: number; n: number; fps: number }[] };

/** a graphics card that is really the processor pretending: right, but a few pictures a second */
export function pretends(g: WebGLRenderingContext | WebGL2RenderingContext) {
    const x = g.getExtension("WEBGL_debug_renderer_info"), s = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER));
    return /swiftshader|llvmpipe|softpipe|software|basic render|gdi generic/i.test(s);
}

export class Reel {
    private roll: Roll | null = null; private blobs: (Blob | null)[] = []; private kept = new Map<number, ImageBitmap | null>(); private c: CanvasRenderingContext2D | null; private v: HTMLCanvasElement; /** the canvas it stands in for, which stays until the first picture is there */ private old: HTMLCanvasElement | null = null; shown = false; private dead = false; private was = ""; private at = 0; private t0 = 0;
    constructor(v: HTMLCanvasElement, private name: string, private ready: () => void) {
        const soft: CanvasRenderingContext2DSettings = { willReadFrequently: true }; let c = v.getContext("2d", soft); if (!c) { const n = v.cloneNode() as HTMLCanvasElement; n.dataset.reel = "1"; v.after(n); /* on top of the first one, wherever the page put that */ n.style.position = "absolute"; n.style.left = `${v.offsetLeft}px`; n.style.top = `${v.offsetTop}px`; this.old = v; v = n; c = n.getContext("2d", soft) as CanvasRenderingContext2D | null; } this.v = v; this.c = c;
        fetch(`/reel/${name}/reel.json`).then((r) => r.json()).then((r: Roll) => { if (this.dead) return; this.roll = r; this.blobs = r.shots.map(() => null); this.fetch(); ready(); }).catch(() => {});
    }
    /** first a few pictures along the whole way, then the ones between them, always the nearest to the visitor first */
    private async fetch() {
        const r = this.roll!, line: number[] = [], has = new Set<number>(), put = (i: number) => { if (i < r.shots.length && !has.has(i)) { has.add(i); line.push(i); } }; put(0); for (let s = 16; s >= 1; s >>= 1) for (let i = 0; i < r.n; i += s) put(i); for (let i = r.n; i < r.shots.length; i++) put(i);
        const pass = (i: number) => { let s = 16; while (s > 1 && i % s) s >>= 1; return i >= r.n ? 1.5 : 1 / s; };
        const one = async () => { while (line.length && !this.dead) { let best = 0, cost = 1e9; line.forEach((i, k) => { const q = pass(i) * 100 + Math.abs(i - this.at); if (q < cost) { cost = q; best = k; } }); const [i] = line.splice(best, 1); try { const b = await (await fetch(`/reel/${this.name}/${r.shots[i][0]}.webp`)).blob(); if (this.dead) return; this.blobs[i] = b; if (Math.abs(i - this.at) < 17 || i >= r.n) this.ready(); } catch { /* the pictures around it stand in */ } } };
        await Promise.all([one(), one(), one(), one(), one()]);
    }
    private want(i: number) { const b = this.blobs[i]; if (!b || this.kept.has(i)) return; this.kept.set(i, null); createImageBitmap(b).then((m) => { if (this.dead || !this.kept.has(i)) { m.close(); return; } this.kept.set(i, m); this.ready(); }).catch(() => this.kept.delete(i)); }
    /** y: where the scroll is. now: seconds, for the pictures that go back and forth; leave it out and nothing moves by itself. Says whether there is more to show without any scrolling */
    show(w: number, h: number, dpr: number, y: number, eye: Eye, now?: number): boolean {
        const r = this.roll, c = this.c; if (!r || !c) return false; const k = Math.max(0, Math.min(r.n - 1, (y - r.from) / r.step)), loop = now === undefined ? undefined : r.idle?.find((q) => y >= q.a && y <= q.b); let i = Math.round(k); this.at = i;
        if (loop && now !== undefined) { if (!this.t0) this.t0 = now; const m = Math.floor((now - this.t0) * loop.fps) % (loop.n * 2 - 2), j = loop.i + (m < loop.n ? m : loop.n * 2 - 2 - m); if (this.blobs[j]) i = j; for (let q = 0; q < 4; q++) this.want(loop.i + ((m + q) % loop.n)); } else this.t0 = 0;
        for (const d of [0, 1, -1, 2, -2, 3]) if (i + d >= 0 && i + d < r.shots.length) this.want(i + d);
        let pic: ImageBitmap | null = null, j = i; for (let d = 0; d < r.shots.length && !pic; d++) for (const s of [i - d, i + d]) { const b = this.kept.get(s); if (b && (s < r.n) === (i < r.n)) { pic = b; j = s; break; } } if (!pic) { for (let d = 1; d < r.n; d++) { const s = this.blobs[i - d] ? i - d : this.blobs[i + d] ? i + d : -1; if (s >= 0) { this.want(s); break; } } if (this.kept.size === 0 || !this.was) return !!loop; }
        for (const q of Array.from(this.kept.keys())) if (this.kept.size > 26 && Math.abs(q - i) > 8 && q !== j) { this.kept.get(q)?.close(); this.kept.delete(q); }
        if (!pic) return !!loop; const X = Math.round(w * dpr), Y = Math.round(h * dpr), [, x0, y0, sw, sh, u0, ax, ay] = r.shots[j], s = eye.unit / u0, key = [j, X, Y, s.toFixed(4), eye.x.toFixed(1), eye.y.toFixed(1)].join(); if (key === this.was) return !!loop; this.was = key;
        if (this.v.width !== X || this.v.height !== Y) { this.v.width = X; this.v.height = Y; } c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); c.imageSmoothingQuality = "high"; if (sw) c.drawImage(pic, eye.x + (x0 - ax) * s, eye.y + (y0 - ay) * s, sw * s, sh * s); if (!this.shown) { this.shown = true; if (this.old) this.old.style.visibility = "hidden"; } return !!loop;
    }
    /** a small jump, for a press */
    hop() { this.v.animate([{ transform: "none" }, { transform: "translateY(3px) scaleY(0.985)", offset: 0.14 }, { transform: "translateY(-46px)", offset: 0.5, easing: "ease-in" }, { transform: "translateY(3px) scaleY(0.985)", offset: 0.88 }, { transform: "none" }], { duration: 620, easing: "ease-out" }); }
    free() { this.dead = true; this.kept.forEach((b) => b?.close()); this.kept.clear(); if (this.v.dataset.reel) this.v.remove(); }
}
