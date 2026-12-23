import type { Tick } from "./kit";
import { travel } from "./kit";
import { pretends } from "@/components/world/reel";

/**
 * A project page on a computer that cannot draw in 3D (or only pretends to, a few pictures a second): its scene was filmed beforehand, picture by picture, and the
 * scroll plays it. What the visitor chooses has pictures of its own, named: they come in over the last one. /public/reel/case/NAME-pc|ph/reel.json says where each
 * picture belongs. Places are counted as the page counts them: 0 to 1 is the opening, then one more for every window of the story.
 */
type Roll = { w: number; h: number; /** the place of each picture of the way */ at: number[]; shots: [x: number, y: number, w: number, h: number][]; sets: Record<string, [first: number, many: number, fps: number]>; /** where the last line of a text ends */ low?: Record<string, number> };
/** cover: the scene is the whole window. low, high, mid: a thing on a see-through ground, held at the foot, the top or the middle of the window. top: how much of what does not fit is cut above (0) or shared (0.5) */
export type Fit = { how: "cover" | "low" | "high" | "mid"; top?: number; x?: number; y?: number; /** a picture that fills the window, smaller than it would have to be: held at the right, for what must be read to the end */ zoom?: number;
    /** exactly where the filmed window lies: its corner, and how large one of its pixels is across and down */ box?: [x: number, y: number, kx: number, ky: number];
    /** a page of text that must be read to its last line: from this height of the film on, laid at this height of the window, it gets as small as it has to. much: 0 to 1, how far that has gone */ read?: { from: number; at: number; much: number; /** two columns of the film between which the paper is empty */ edge: [number, number] };
    /** what the opening shows goes on below the window, by this much of the film: it is drawn on from its own last line when the page moves up */ below?: number };

export const blind = (g: WebGLRenderingContext | WebGL2RenderingContext | null) => !g || pretends(g);

/** how fine a plain canvas may be drawn: as sharp as the screen, but never more dots than a slow processor can fill */
export const sharp = (w: number, h: number, most = 1.4e6) => Math.max(0.75, Math.min(devicePixelRatio || 1, 2, Math.sqrt(most / Math.max(1, w * h))));
/** When the pictures come too slowly a plain canvas gets fewer dots, in two or three steps, never less than a readable number */
export function pacer() { let ease = 1, slow = 0, t0 = 0; const born = performance.now(); return (w: number, dpr: number) => { const n = performance.now(), d = n - t0, least = w < 700 ? 0.9 : 0.55; t0 = n; slow = d > 400 || n - born < 1500 ? 0 : d > 30 ? slow + 1 : Math.max(0, slow - 0.4); if (slow > 8 && dpr * ease > least) { ease *= 0.76; slow = 0; } return Math.max(Math.min(dpr, least), dpr * ease); }; }
/** A very small soft picture, made larger in two steps: the first one smooth, on few dots, so that the last one can be the cheap one */
export function grower() { const m = document.createElement("canvas"); return (s: HTMLCanvasElement, k = 4) => { const g = m.getContext("2d")!, w = s.width * k, h = s.height * k; if (m.width !== w || m.height !== h) { m.width = w; m.height = h; } else g.clearRect(0, 0, w, h); g.imageSmoothingQuality = "high"; g.drawImage(s, 0, 0, w, h); return m; }; }
/** The page's own code goes on without 3D: every order to the graphics card falls into nothing, and `c` is a plain canvas to draw on instead. Null when the machine can draw in 3D by itself. */
export function plain(cv: HTMLCanvasElement, g: WebGL2RenderingContext | null) {
    if (!blind(g)) return null; let v = cv; if (g) { v = cv.cloneNode() as HTMLCanvasElement; cv.after(v); cv.style.display = "none"; }
    const c = v.getContext("2d", { alpha: true })!, gl = new Proxy({}, { get: () => () => ({}) }) as unknown as WebGL2RenderingContext;
    const pace = pacer();
    return { v, c, gl, /** the canvas in the size of the window */ size(w: number, h: number, most: number) { const dpr = pace(w, most), X = Math.round(w * dpr), Y = Math.round(h * dpr); if (v.width !== X || v.height !== Y) { v.width = X; v.height = Y; } c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }, off() { v.remove(); } };
}

type Aim = { dist: number; ox: number; oy: number };
/** where the filmed window lies in this one: both cameras look at the same point, so its place and its distance say it */
export const lies = (w: number, h: number, s: Aim, W: number, H: number, o: Aim): [number, number, number, number] => { const k = h / s.dist / (H / o.dist); return [(w / 2) * (1 + s.ox) - (W / 2) * (1 + o.ox) * k, (h / 2) * (1 - s.oy) - (H / 2) * (1 - o.oy) * k, k, k]; };

export class Film {
    /** how long a chosen picture takes to come in, in seconds */ fade = 0.26; lost = false;
    roll: Roll | null = null; private raw = new Map<number, Blob | null>(); private kept = new Map<number, ImageBitmap | null>(); private c: CanvasRenderingContext2D; v: HTMLCanvasElement; private dead = false; private was = ""; private at = 0; private set = ""; private t0 = 0; private old: HTMLCanvasElement | null = null; private since = 0; private shown = -1;
    constructor(v: HTMLCanvasElement, name: string, private wake: () => void, /** false: only what is asked for is fetched, for a page that shows two or three places */ all = true) {
        let c = v.getContext("2d"); if (!c) { const n = v.cloneNode() as HTMLCanvasElement; if (v.parentNode) { v.after(n); v.style.display = "none"; n.dataset.film = "1"; } c = n.getContext("2d"); v = n; } this.v = v; this.c = c!;
        this.dir = `/reel/case/${name}-${innerWidth < 960 ? "ph" : "pc"}`; fetch(`${this.dir}/reel.json`).then((r) => r.json()).then((r: Roll) => { if (this.dead) return; this.roll = r; if (all) this.way(); wake(); }).catch(() => { this.lost = true; wake(); });
    }
    private dir: string;
    /** first a few pictures along the whole way, then the ones between them, always the nearest to the visitor first. The named ones wait until they are asked for */
    private async way() {
        const n = this.roll!.at.length, line = Array.from({ length: n }, (_, i) => i), pass = (i: number) => { let s = 8; while (s > 1 && i % s) s >>= 1; return 1 / s; };
        const one = async () => { while (line.length && !this.dead) { let best = 0, cost = 1e9; line.forEach((i, k) => { const q = pass(i) * 100 + Math.abs(i - this.at); if (q < cost) { cost = q; best = k; } }); await this.get(line.splice(best, 1)[0]); } };
        await Promise.all([one(), one(), one(), one()]);
    }
    private async get(i: number) { if (this.raw.has(i)) return; this.raw.set(i, null); try { const b = await (await fetch(`${this.dir}/${i}.webp`)).blob(); if (this.dead) return; this.raw.set(i, b); this.wake(); } catch { this.raw.delete(i); } }
    private want(i: number) { const b = this.raw.get(i); if (b === undefined) { void this.get(i); return; } if (!b || this.kept.has(i)) return; this.kept.set(i, null); createImageBitmap(b).then((m) => { if (this.dead || !this.kept.has(i)) { m.close(); return; } this.kept.set(i, m); this.wake(); }).catch(() => this.kept.delete(i)); }
    has(set: string) { return !!this.roll?.sets[set]; }
    private near(z: number) { const at = this.roll!.at; let i = 0; while (i < at.length - 1 && Math.abs(at[i + 1] - z) <= Math.abs(at[i] - z)) i++; return i; }
    /** the picture of this place, or the closest one that has come */
    private pick(i: number) { const n = this.roll!.at.length; for (const d of [0, 1, -1, 2, -2]) if (i + d >= 0 && i + d < n) this.want(i + d); for (let d = 0; d < n; d++) for (const q of [i - d, i + d]) if (this.kept.get(q)) return q; for (let d = 1; d < n; d++) { const q = this.raw.get(i - d) ? i - d : this.raw.get(i + d) ? i + d : -1; if (q >= 0) { this.want(q); break; } } return -1; }
    /** the picture of a set that is there and stands closest to this one */
    private close(a: number, n: number, i: number) { for (let d = 1; d < n; d++) for (const q of [i - d, i + d]) if (q >= a && q < a + n && this.kept.get(q)) return q; return this.shown >= 0 && this.kept.get(this.shown) ? this.shown : this.pick(this.near(this.at)); }
    /** z: the place. gone: how far the opening has already gone up with the page, in pixels: what was there at the end of it, or what was chosen, goes up with it, over the pictures of the story. set: the name of what was chosen. Says whether there is more to show without anything being touched */
    show(w: number, h: number, z: number, gone: number, now: number, fit: Fit, set = "", calm = false, /** which picture of the set, when the page itself knows it */ frame = -1): boolean {
        const r = this.roll, c = this.c; if (!r) return false; const s = r.sets[set] && (z > 0.6 || frame >= 0) ? set : "", N = r.at.length, up = gone > 0 && gone < h * 1.05, top = up || gone <= 0; let i = -1, busy = false;
        if (s !== this.set) { this.set = s; this.t0 = now; }
        if (top) {
            if (s) { const [a, n, fps] = r.sets[s], k = frame >= 0 ? Math.min(n - 1, frame) : calm ? n - 1 : Math.min(n - 1, Math.max(0, Math.floor((now - this.t0) * fps))); i = a + k; for (let q = frame < 0 ? k : Math.max(0, k - 5); q < Math.min(n, k + 6); q++) this.want(a + q); if (k < n - 1 && frame < 0) { busy = true; if (k === 0 && !this.kept.get(i)) this.t0 = now; } if (!this.kept.get(i)) i = frame >= 0 ? this.close(a, n, i) : this.shown >= 0 && this.kept.get(this.shown) ? this.shown : this.pick(this.near(Math.min(z, 1))); }
            else { this.at = this.near(Math.min(z, 1)); i = this.pick(this.at); }
        }
        const under = gone > 0 ? ((this.at = fit.below ? Math.max(0, r.at.findIndex((v) => v >= Math.min(z, r.at[N - 1]))) : this.near(z)), this.pick(this.at)) : -1; if (i < 0 && under < 0) return busy;
        const group = (q: number) => (q < N ? "" : Object.keys(r.sets).find((k) => q >= r.sets[k][0] && q < r.sets[k][0] + r.sets[k][1])!), X = Math.round(w * this.dpr), Y = Math.round(h * this.dpr);
        // something else was chosen: what stood here gives way slowly
        if (i >= 0 && this.shown >= 0 && i !== this.shown && gone <= 0 && group(i) !== group(this.shown) && !calm && this.fade > 0 && this.v.width === X && this.v.height === Y) { const o = (this.old ??= document.createElement("canvas")); o.width = X; o.height = Y; o.getContext("2d")!.drawImage(this.v, 0, 0); this.since = now; }
        if (i >= 0) this.shown = i; if (gone > 0) this.old = null; const e = this.old ? Math.min(1, (now - this.since) / this.fade) : 1; if (e >= 1) this.old = null; else busy = true;
        for (const q of Array.from(this.kept.keys())) if (this.kept.size > 20 && q !== i && q !== under && Math.abs(q - this.at) > 4 && Math.abs(q - i) > 6) { this.kept.get(q)?.close(); this.kept.delete(q); }
        const k = fit.how === "cover" ? Math.max(w / r.w, h / r.h) : Math.min(w / r.w, h / r.h), ox = (w - r.w * k) / 2 + (fit.x ?? 0), over = h - r.h * k, oy = (fit.how === "cover" ? over * (fit.top ?? 0.5) : fit.how === "low" ? over : fit.how === "high" ? 0 : over / 2) + (fit.y ?? 0), key = [i, under, up ? gone.toFixed(1) : 0, X, Y, ox.toFixed(1), oy.toFixed(1), e.toFixed(3), fit.zoom?.toFixed(3), fit.box?.map((v) => v.toFixed(3)), fit.read?.much.toFixed(3)].join(); if (key === this.was) return busy; this.was = key;
        if (this.v.width !== X || this.v.height !== Y) { this.v.width = X; this.v.height = Y; } const D = this.dpr, B = fit.box, read = fit.read && fit.read.much > 0 ? fit.read : null, put = (j: number, low: number, z = 1, main = false) => { const [x, y, pw, ph] = r.shots[j]; if (pw && main && B) { c.drawImage(this.kept.get(j)!, B[0] + x * B[2], B[1] + y * B[3] - low, pw * B[2], ph * B[3]); return; } if (pw && main && read) { page(j, low, read); return; } const K = k * z, X0 = z < 1 ? w - r.w * K + (ox + r.w * k - w) * z : ox; if (pw) c.drawImage(this.kept.get(j)!, X0 + x * K, oy + y * K - low, pw * K, ph * K); if (pw && z < 1 && X0 > 0) { const f = c.createLinearGradient(X0, 0, X0 + w * 0.09, 0); f.addColorStop(0, "rgb(13 8 6)"); f.addColorStop(1, "rgb(13 8 6 / 0)"); c.fillStyle = f; c.fillRect(0, -low, X0 + w * 0.09, h); } };
        // the text gets smaller toward its left margin; the empty edge of the paper is drawn out to fill what it leaves, and what stands above the first line stays as it is
        const page = (j: number, low: number, { from, at, much, edge }: NonNullable<Fit["read"]>) => { const m = this.kept.get(j)!, q = m.width / r.w, end = r.low?.[s] ?? r.low?.s0 ?? r.h, y0 = oy + from * k, top = y0 + (at - y0) * much, f = k * (1 + (Math.min(1, (h - top - 22) / ((end - from) * k)) - 1) * much), [e0, e1] = edge, foot = top + (r.h - from) * f, put = (a: number, b: number, x0: number, x1: number) => c.drawImage(m, a * q, from * q, (b - a) * q, m.height - from * q, x0, top - low, x1 - x0, foot - top); c.drawImage(m, 0, 0, m.width, from * q, ox, oy - low, r.w * k, top - oy + 0.5); put(e0, e1, ox + e0 * f - 1, ox + e1 * k + 1); put(0, e0, ox, ox + e0 * f); put(e1, r.w, ox + e1 * k, ox + r.w * k); if (foot < h) c.drawImage(c.canvas, 0, (foot - low - 4) * D, X, 2 * D, 0, foot - low - 1, w, h - foot + 2); };
        c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, X, Y); if (this.old) { c.globalAlpha = fit.how === "cover" ? 1 : 1 - e; c.drawImage(this.old, 0, 0); if (fit.how !== "cover") c.globalCompositeOperation = "lighter"; } c.setTransform(D, 0, 0, D, 0, 0); c.imageSmoothingQuality = "high"; if (under >= 0) put(under, fit.below ? oy - h + r.h * k : 0);
        if (i >= 0) { c.globalAlpha = e; c.save(); if (gone > 0) { c.beginPath(); c.rect(0, 0, w, h - gone); c.clip(); } put(i, gone, fit.zoom, true); c.restore(); if (fit.below && gone > 0 && gone < h - 4) { const y = h - gone, e = fit.below * k; c.drawImage(c.canvas, 0, Math.floor((y - 3) * D), X, 1, 0, y - 1, w, e + 1); const f = c.createLinearGradient(0, y + e, 0, y + e + 16); f.addColorStop(0, "rgb(8 4 3 / 0.85)"); f.addColorStop(1, "rgb(8 4 3 / 0)"); c.fillStyle = f; c.fillRect(0, y + e, w, 16); } } c.globalAlpha = 1; return busy;
    }
    private dpr = Math.min(typeof devicePixelRatio === "number" ? devicePixelRatio || 1 : 1, 1.25);
    free() { this.dead = true; this.kept.forEach((b) => b?.close()); this.kept.clear(); if (this.v.dataset.film) this.v.remove(); }
}

/** The whole scene of a page, filmed. `chosen` names what the visitor picked. Gives back what redraws it and what takes it away. */
export function stand(cv: HTMLCanvasElement, name: string, page: HTMLElement, tick: Tick, fit: (z: number) => Fit, chosen: (z: number) => string = () => "") {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; let raf = 0, dead = false, z = 0, gone = 0, w = innerWidth, h = innerHeight; const go = () => { if (!raf && !dead) raf = requestAnimationFrame(draw); }, film = new Film(cv, name, go);
    const draw = (n: number) => { raf = 0; if (film.lost) { page.classList.add("is-flat"); return; } if (film.show(w, h, z, gone, n / 1000, fit(z), chosen(z), calm)) go(); };
    const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); w = f.w; h = f.h; gone = q * travel(page); z = a + gone / h; go(); }; go();
    return { go, off: () => { dead = true; cancelAnimationFrame(raf); tick.current = was; film.free(); page.classList.remove("is-flat"); } };
}
