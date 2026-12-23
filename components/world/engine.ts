/** Draws the phone and what comes out of it. One canvas, one frame at a time; everything it needs to know comes from ./story. */
import { pretends } from "./reel";
import { PHONE, phoneMesh } from "./body";
import * as S from "./shaders";
import { type Grid, COLS, pageOf, pagesOf, perPage, placeOf, PT } from "./home";
import type { State, Word } from "./story";

type V3 = [number, number, number];
type Mat = Float32Array;
const mul = (a: Mat, b: Mat): Mat => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const R = Math.PI / 180;
/** turned about its own height first, then nodding, then rolling in front of us */
function turn(yaw: number, pitch: number, roll: number): Mat {
    const [a, b, c] = [yaw * R, pitch * R, roll * R], cy = Math.cos(a), sy = Math.sin(a), cx = Math.cos(b), sx = Math.sin(b), cz = Math.cos(c), sz = Math.sin(c);
    const Y = new Float32Array([cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1]), X = new Float32Array([1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1]), Z = new Float32Array([cz, sz, 0, 0, -sz, cz, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    return mul(Z, mul(X, Y));
}
const place = (at: V3, rot: Mat, k: number): Mat => { const m = new Float32Array(rot); for (let i = 0; i < 12; i++) if (i % 4 !== 3) m[i] *= k; m[12] = at[0]; m[13] = at[1]; m[14] = at[2]; return m; };
const three = (m: Mat) => new Float32Array([m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]]);

/** how tall the window is in the world, and how far away the camera stands: a long lens, so nothing bulges */
const VIEW = 3, FAR = VIEW / 2 / Math.tan(11 * R);
/** the constellation: places in the window, and which star is joined to which, in the order it is drawn */
const SKY = {
    wide: [[0.715, 0.50], [0.572, 0.27], [0.500, 0.300], [0.425, 0.205], [0.325, 0.265], [0.235, 0.165], [0.105, 0.255], [0.905, 0.27], [0.475, 0.125], [0.545, 0.64], [0.335, 0.135], [0.035, 0.155]],
    tall: [[0.50, 0.55], [0.74, 0.335], [0.91, 0.262], [0.67, 0.240], [0.47, 0.300], [0.28, 0.246], [0.10, 0.318], [0.92, 0.440], [0.79, 0.165], [0.955, 0.36], [0.17, 0.140], [0.075, 0.49]],
    join: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [1, 7], [3, 8], [2, 9], [5, 10], [6, 11]], big: [1.1, 1, 1.25, 1, 1.3, 0.95, 1.1, 0.6, 0.6, 0.6, 0.6, 0.6],
};
export type Tone = { page: V3; tint: V3; dark: number };
export type Rect = { x: number; y: number; w: number; h: number };
/** The home screens as they are now: their grid, which page is on show, what the pointer or the finger is on (0 to 1), and the number of the open app. */
export type Desk = { grid: Grid; count: number; page: number; hot: number; hotK: number; press: number; open: number };
export type Guest = { kind: "phone" | "window"; k: number; w: number; h: number; to: { x: number; y: number; w: number } };
export type More = { t: number; intro: number; lean: [number, number]; guest?: Guest | null };
export type World = {
    draw(s: State, tone: Tone, desk: Desk, more: More): { screen: Rect; at: (u: number, v: number) => [number, number] };
    resize(w: number, h: number, dpr: number): void;
    film(src: string, poster: string): void;
    /** the picture of an app that is not part of the story, fetched when a hand comes near its icon */
    picture(id: string): void;
    destroy(): void;
};

/** the letters of a large name, drawn once from the site's own font, and where each of them stands */
type Letters = { tex: WebGLTexture | null; px: number; em: number; at: { x: number; u0: number; u1: number; w: number }[]; v: [number, number] };
export type Face = { family: string; weight: string; tight: number };
const ruler = () => document.createElement("canvas").getContext("2d")!;
export function widthIn(face: Face) { const c = ruler(), seen = new Map<string, number>(); return (text: string) => { let v = seen.get(text); if (v === undefined) { c.font = `${face.weight} 200px ${face.family}`; v = c.measureText(text).width / 200 + face.tight * (text.length - 1); seen.set(text, v); } return v; }; }

export async function createWorld(canvas: HTMLCanvasElement, small: boolean, face: Face): Promise<World | null> {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: false });
    if (!gl || pretends(gl)) return null; // without a graphics card the still pictures are better than four moving ones a second
    let gone = false, W = 1, H = 1, dpr = 1;
    const build = (v: string, f: string) => {
        const p = gl.createProgram()!;
        for (const [k, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const s = gl.createShader(k)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? "shader"); gl.attachShader(p, s); }
        gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? "program");
        const at: Record<string, WebGLUniformLocation | null> = {}, u = (n: string) => (n in at ? at[n] : (at[n] = gl.getUniformLocation(p, n)));
        return { p, u, a: (n: string) => gl.getAttribLocation(p, n), set: (n: string, ...v: number[]) => { const l = u(n); if (!l) return; if (v.length === 1) gl.uniform1f(l, v[0]); else if (v.length === 2) gl.uniform2f(l, v[0], v[1]); else if (v.length === 3) gl.uniform3f(l, v[0], v[1], v[2]); else gl.uniform4f(l, v[0], v[1], v[2], v[3]); } };
    };
    type Prog = ReturnType<typeof build>;
    const back = build(S.QUAD_V, S.BACK_F), word = build(S.WORD_V, S.WORD_F), shade = build(S.SHADE_V, S.SHADE_F), body = build(S.BODY_V, S.BODY_F), card = build(S.CARD_V, S.CARD_F), dot = build(S.DOT_V, S.DOT_F), join = build(S.LINE_V, S.LINE_F);
    let wet: Prog | null = null; // the water is asked for later, so its program is made a little later too

    const buffer = (d: Float32Array | number, use: number) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); if (typeof d === "number") gl.bufferData(gl.ARRAY_BUFFER, d, use); else gl.bufferData(gl.ARRAY_BUFFER, d, use); return b; };
    const shape = (prog: Prog, b: WebGLBuffer | null, parts: [string, number][], stride: number) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); let o = 0; for (const [n, k] of parts) { const l = prog.a(n); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, stride * 4, o * 4); } o += k; } gl.bindVertexArray(null); return v; };
    const square = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW), mesh = phoneMesh(!small), phoneB = buffer(mesh, gl.STATIC_DRAW), count = mesh.length / 7;
    const quad = (g: Prog) => shape(g, square, [["aP", 2]], 2), vBack = quad(back), vWord = quad(word), vShade = quad(shade), vCard = quad(card), vBody = shape(body, phoneB, [["aP", 3], ["aN", 3], ["aK", 1]], 7); let vWet: WebGLVertexArrayObject | null = null;
    const DOTS = 220, dots = new Float32Array(DOTS * 7), dotB = buffer(dots.byteLength, gl.DYNAMIC_DRAW), vDot = shape(dot, dotB, [["aD", 4], ["aC", 3]], 7);
    const lines = new Float32Array(SKY.join.length * 6 * 7), lineB = buffer(lines.byteLength, gl.DYNAMIC_DRAW), vLine = shape(join, lineB, [["aS", 4], ["aE", 3]], 7);

    const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    const tex = (wrap: number, mip: boolean, first = [10, 11, 16, 255]) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(first)); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); return t; };
    const fill = (t: WebGLTexture | null, src: TexImageSource, mip: boolean) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mip) { gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); } };
    const load = async (url: string, wrap = gl.CLAMP_TO_EDGE as number) => { const i = new Image(); i.decoding = "async"; i.src = url; await i.decode(); const b = await createImageBitmap(i); if (gone) return null; const t = tex(wrap, true); fill(t, b, true); b.close(); return t; };
    const T: Record<string, WebGLTexture | null> = {}, since: Record<string, number> = {};
    const want: [string, string, number?][] = [["icons", "/world/icons.webp"], ["labels", "/world/labels.webp"], ["status", "/world/status.webp"]];
    const later: [string, string, number?][] = [["go1", "/world/go-1.webp"], ["leaves", "/world/leaves.webp", gl.REPEAT], ["go2", "/world/go-2.webp"], ["cards", "/world/cards.webp"], ["estelle", "/world/estelle.webp"], ["ui", "/world/tubig-ui.webp"], ["num", "/world/tubig-amounts.webp"]];
    const none = tex(gl.REPEAT, false), clear = tex(gl.CLAMP_TO_EDGE, false, [255, 255, 255, 0]); // stand in while a picture is on its way
    const vid = tex(gl.CLAMP_TO_EDGE, false); let vidSize: [number, number] = [16, 9], video: HTMLVideoElement | null = null, shown = -1;
    await Promise.all(want.map(async ([k, u, w]) => { T[k] = await load(u, w); }));
    if (gone) return null;
    void (async () => { for (const [k, u, w] of later) { try { T[k] = await load(u, w); } catch { /* the stand-in stays */ } if (gone) return; } wet = build(S.QUAD_V, S.WET_F); vWet = quad(wet); })();

    const bind = (g: Prog, n: string, unit: number, t: WebGLTexture | null | undefined) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t ?? none); gl.uniform1i(g.u(n), unit); };
    // far stars and bubbles keep their places from frame to frame
    const seed = Array.from({ length: DOTS }, (_, i) => { const f = (k: number) => { const s = Math.sin((i + 1) * k) * 43758.5453; return s - Math.floor(s); }; return [f(12.9898), f(78.233), f(37.719), f(4.581)]; });

    // the large names
    const names = new Map<string, Letters>();
    const lettersOf = (text: string, size: number): Letters => {
        const need = Math.min(small ? 300 : 560, Math.ceil(size * dpr)), had = names.get(text); if (had && had.px >= need * 0.86) return had;
        const c = ruler(), px = need, pad = 0.14, font = `${face.weight} ${px}px ${face.family}`; c.font = font; const each = Array.from(text), before = each.map((_, i) => c.measureText(text.slice(0, i)).width / px + face.tight * i), wide = each.map((l) => c.measureText(l).width / px);
        const starts: number[] = []; let x = pad; for (const w of wide) { starts.push(x); x += w + pad * 2; } const v = c.canvas; v.width = Math.ceil(x * px); v.height = Math.ceil(px * 1.3); c.font = font; c.fillStyle = "#fff"; c.textBaseline = "alphabetic"; each.forEach((l, i) => c.fillText(l, starts[i] * px, px * 0.95));
        const t = had?.tex ?? tex(gl.CLAMP_TO_EDGE, true, [255, 255, 255, 0]); fill(t, v, true); const full = v.width / px;
        const l: Letters = { tex: t, px, em: before[before.length - 1] + wide[wide.length - 1], v: [0.95, 0.35], at: each.map((_, i) => ({ x: before[i], w: wide[i], u0: (starts[i] - pad) / full, u1: (starts[i] + wide[i] + pad) / full })) }; names.set(text, l); return l;
    };

    // the page as a picture, for the water to look through
    let pool: { fb: WebGLFramebuffer | null; out: WebGLFramebuffer | null; col: WebGLRenderbuffer | null; dep: WebGLRenderbuffer | null; t: WebGLTexture | null; w: number; h: number } | null = null;
    const drain = () => { if (!pool) return; gl.deleteFramebuffer(pool.fb); gl.deleteFramebuffer(pool.out); gl.deleteRenderbuffer(pool.col); gl.deleteRenderbuffer(pool.dep); gl.deleteTexture(pool.t); pool = null; };
    const dip = () => {
        const w = canvas.width, h = canvas.height; if (pool && pool.w === w && pool.h === h) return pool; drain();
        const many = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number), col = gl.createRenderbuffer(), dep = gl.createRenderbuffer(), fb = gl.createFramebuffer(), out = gl.createFramebuffer(), t = tex(gl.CLAMP_TO_EDGE, false);
        gl.bindRenderbuffer(gl.RENDERBUFFER, col); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, gl.RGBA8, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, dep); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, gl.DEPTH_COMPONENT24, w, h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, col); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dep);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, out); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        return (pool = { fb, out, col, dep, t, w, h });
    };

    const world: World = {
        resize(w, h, d) { W = w; H = h; dpr = d; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); },
        film(src, poster) {
            if (video) return;
            const i = new Image(); i.src = poster; i.decode().then(() => { if (!gone && shown < 0) { fill(vid, i, false); vidSize = [i.naturalWidth, i.naturalHeight]; } }).catch(() => {});
            video = document.createElement("video"); Object.assign(video, { muted: true, loop: true, playsInline: true, preload: "auto", src }); video.setAttribute("muted", ""); video.setAttribute("playsinline", ""); void video.play().catch(() => {});
        },
        picture(id) { if (`open-${id}` in T) return; T[`open-${id}`] = null; load(`/world/open/${id}.webp`).then((t) => { T[`open-${id}`] = t; since[id] = performance.now(); }).catch(() => { delete T[`open-${id}`]; }); },
        draw(s, tone, desk, { t, intro, lean, guest }) {
            const tall = W < H * 0.8, unit = VIEW / H, k = Math.min(3, s.wave * (tall ? 7 : 10)), wave = k * 1.05 + 0.001;
            const vp = new Float32Array(16); { const f = FAR / (VIEW / 2), n = 0.5, z = 30; vp[0] = f * (H / W); vp[5] = f; vp[10] = (z + n) / (n - z); vp[11] = -1; vp[14] = (2 * z * n) / (n - z); }
            const VP = mul(vp, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -FAR, 1]));
            // where the phone is now: the story, a slow drift, the pointer, and its entrance
            const q = s.phone, still = s.float, bob = Math.sin(t * 0.9) * 0.006 * still, i1 = 1 - (1 - intro) ** 3, late = tall ? 0 : 1 - i1, sway = s.lean;
            const rock = s.beads > 0 ? Math.sin(t * 1.15 + 1) * 2.6 * s.beads * still : 0, scale = (q.size * VIEW) / PHONE.h;
            const yaw = q.yaw + Math.sin(t * 0.55) * 1.6 * still * sway + lean[0] * 7 * sway - late * 62, pitch = q.pitch + Math.sin(t * 0.7 + 1) * 0.9 * still * sway + lean[1] * 5 * sway, roll = q.roll + rock - late * 8;
            const at: V3 = [q.x * W * unit, (q.y + bob - late * 0.5) * VIEW, 0], rot = turn(yaw, pitch, roll), M = place(at, rot, scale), R3 = three(rot);
            const to = (m: Mat, x: number, y: number, z: number): V3 => [0, 1, 2].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]) as V3;
            const see = (x: number, y: number, z: number, m = M): [number, number] => { const w = to(m, x, y, z), d = FAR / (FAR - w[2]); return [W / 2 + (w[0] * d) / unit, H / 2 - (w[1] * d) / unit]; };
            const sw = PHONE.screen.w / 2, sh = PHONE.screen.h / 2, zf = PHONE.d / 2, c0 = see(0, 0, zf), ex = see(sw, 0, zf), ey = see(0, sh, zf), bw = Math.hypot(ex[0] - c0[0], ex[1] - c0[1]), bh = Math.hypot(ey[0] - c0[0], ey[1] - c0[1]), side = Math.abs(Math.sin(roll * R));
            const screen: Rect = { x: c0[0], y: c0[1], w: Math.abs(ex[0] - c0[0]) * 2, h: Math.abs(c0[1] - ey[1]) * 2 }, around = [c0[0], c0[1], bw + (bh - bw) * side, bh + (bw - bh) * side];
            const page = (g: Prog) => { gl.useProgram(g.p); g.set("uRes", W, H); g.set("uDpr", dpr); g.set("uT", t); g.set("uWave", wave); g.set("uSea", s.sea, s.swellAt[0], s.swellAt[1], s.swellAt[2]); g.set("uPhone", around[0], around[1], around[2], around[3]); g.set("uDusk", s.dusk, s.dawn); g.set("uDay", s.day); };
            const seaAt = (x: number) => { const g = (x - s.swellAt[0]) / Math.max(s.swellAt[2], 1); return s.sea + waveAt(x, t, wave) - s.swellAt[1] * Math.exp(-g * g); };

            const deepIn = wet && (s.flood || s.swell > 0) && s.deep < 0.96 ? dip() : null; if (!deepIn && pool && s.deep >= 1) drain();
            gl.bindFramebuffer(gl.FRAMEBUFFER, deepIn ? deepIn.fb : null);
            gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT);
            if (s.zoom < 0.995 || s.app !== "films") {
                page(back); bind(back, "uLeaves", 0, T.leaves); back.set("uPage", ...tone.page); back.set("uTint", ...tone.tint); back.set("uMorning", 1, 1, 1);
                back.set("uTinted", s.tint); back.set("uWhite", s.white); back.set("uFlood", s.flood); back.set("uDeep", s.deep); back.set("uSpot", tone.dark ? 0.045 : 0.03); back.set("uGlow", 0.62, 0.56, 0.46, s.glow);
                gl.bindVertexArray(vBack); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            }

            gl.enable(gl.BLEND);
            const points = (n: number, fade: number, c: V3) => { if (!n) return; page(dot); dot.set("uFade", fade); dot.set("uTone", ...c); gl.bindVertexArray(vDot); gl.bindBuffer(gl.ARRAY_BUFFER, dotB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dots.subarray(0, n * 7)); gl.drawArrays(gl.POINTS, 0, n); };
            const put = (i: number, x: number, y: number, d: number, a: number, kind: number) => { dots.set([x, y, d, 0, a, kind, 0], i * 7); };
            const soft = (v: number) => { const x = Math.min(1, Math.max(0, v)); return x * x * (3 - 2 * x); };
            // Estelle: the far stars leave the glass one after the other and find their places
            if (s.dusk > 0.05) {
                gl.blendFunc(gl.ONE, gl.ONE); const n = small ? 130 : 200; let c = 0;
                for (let i = 0; i < n; i++) { const [a, b, d, e] = seed[i], far = 0.35 + d * 0.65, out = 1 - (1 - soft(s.dusk * 1.75 - 0.25 - e * 0.5)) ** 2; if (out <= 0) continue; const x = c0[0] + (a * W * 1.1 - W * 0.05 - c0[0]) * out + Math.sin(t * 0.06 + e * 6) * 7 * far, y = c0[1] + (b * H * 1.1 - H * 0.05 - c0[1]) * out - (s.stars - 0.5) * 60 * far; put(c++, x, y, 2.6 + d * d * 6.5, (0.35 + 0.65 * d) * (0.72 + 0.28 * Math.sin(t * (0.8 + e * 1.6) + e * 40)) * Math.min(1, out * 3), 0); }
                points(c, 1, [0.93, 0.92, 1]);
            }
            if (s.flood && s.deep < 0.98) { // bubbles, as in the app
                gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); let c = 0; const n = small ? 22 : 38;
                for (let i = 0; i < n; i++) { const [a, b, d, e] = seed[i], span = H * 1.1, y = H * 1.05 - ((b * span + t * (14 + d * 26)) % span), x = a * W + Math.sin(t * 0.7 + e * 9) * 9, room = Math.min(1, Math.max(0, (y - seaAt(x) - 30) / 60)); if (room > 0) put(c++, x, y, 7 + d * d * 22, room * 0.6 * (1 - Math.max(0, s.deep - 0.55) * 2.2), 1); }
                points(c, 1, [0.52, 0.83, 1]);
            }

            // the large name, letter by letter: up from behind a line; in Tubig's scene the letters float
            const write = (w: Word) => {
                const l = lettersOf(w.text, w.size), n = l.at.length; page(word); bind(word, "uWord", 0, l.tex); bind(word, "uLeaves", 1, T.leaves); word.set("uFlood", s.flood); word.set("uLine", W < H * 0.8 ? w.base + w.size * 0.26 : w.base + w.size * 0.25);
                gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(vWord);
                l.at.forEach((g, i) => {
                    const lag = 0.45 * (i / Math.max(1, n - 1)), a = Math.min(1, Math.max(0, w.rise * 1.45 - lag)), b = Math.min(1, Math.max(0, w.gone * 1.45 - 0.45 * (1 - i / Math.max(1, n - 1)))), e = 1 - (1 - a) ** 3; if (a <= 0 || b >= 1) return;
                    const gw = g.w + 0.28, cx = w.x + (g.x + g.w / 2) * w.size, line2 = seaAt(cx) + w.size * 0.07, up = s.flood ? Math.max(0, w.base - line2) : 0, held = Math.min(1, up / 24), tilt = held * (Math.atan((seaAt(cx + 40) - seaAt(cx - 40)) / 80) * 0.9 + Math.sin(t * 0.9 + i * 1.7) * 0.035), y = w.base - up + ((1 - e) * 1.02 + b * b * 1.08) * w.size, mid = (l.v[0] - 0.65) * w.size;
                    word.set("uAt", cx + Math.sin(tilt) * mid, y - mid * Math.cos(tilt), (gw * w.size) / 2, 0.65 * w.size); word.set("uSpin", Math.cos(tilt), Math.sin(tilt)); word.set("uCut", g.u0, 0, g.u1, 1); word.set("uInk", w.ink[0], w.ink[1], w.ink[2], 1); if (up > 0) word.set("uLine", H * 2);
                    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                });
            };
            if (s.word) write(s.word);

            // the constellation: a star leaves the phone, finds its place, and is joined to the one before it
            if (s.stars > 0 && s.dusk > 0) {
                gl.blendFunc(gl.ONE, gl.ONE); const pts = (tall ? SKY.tall : SKY.wide).map(([a, b], i) => [a * W, b * H + Math.sin(t * 0.5 + i) * 2.5]); pts[0] = [c0[0], c0[1] - bh * 0.12];
                const m = SKY.join.length, step = s.stars * (m + 1.6); let l = 0, c = 0; const live: [number, number, number, number][] = [];
                SKY.join.forEach(([a, b], i) => {
                    const fly = soft((step - i * 0.92) / 1.15), g = Math.min(1, Math.max(0, step - i * 0.92 - 0.85)), e = 1 - (1 - g) ** 2, A = pts[a], B = pts[b];
                    if (fly > 0) { const x = pts[0][0] + (B[0] - pts[0][0]) * fly, y = pts[0][1] + (B[1] - pts[0][1]) * fly - Math.sin(Math.PI * fly) * H * 0.05; live.push([x, y, SKY.big[b] * (0.45 + 0.55 * fly + Math.sin(Math.PI * Math.min(1, g * 1.4)) * 0.35), Math.min(1, fly * 4)]); }
                    if (g > 0) { const X = A[0] + (B[0] - A[0]) * e, Y = A[1] + (B[1] - A[1]) * e; for (const [u, v] of [[0, -1], [1, -1], [0, 1], [0, 1], [1, -1], [1, 1]]) lines.set([A[0], A[1], X, Y, u, v, 0.9], l++ * 7); }
                });
                if (l) { page(join); join.set("uFade", 1); gl.bindVertexArray(vLine); gl.bindBuffer(gl.ARRAY_BUFFER, lineB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, lines.subarray(0, l * 7)); gl.drawArrays(gl.TRIANGLES, 0, l); }
                for (const [x, y, d, a] of live) put(c++, x, y, (small ? 78 : 118) * d, a, 2); points(c, 1, [1, 0.93, 0.70]);
            }

            // shadows on the wall
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); const PR = 13.2 * scale, pw = (PHONE.w / 2) * scale, ph = (PHONE.h / 2) * scale;
            const cast = (c: V3, r: Mat, w: number, h: number, corner: number, blur: number, a: number, tint: V3) => { if (a <= 0.004) return; gl.useProgram(shade.p); gl.uniformMatrix4fv(shade.u("uVP"), false, VP); shade.set("uAt", c[0] + 0.2, c[1] - 0.3, -0.62, Math.max(w, h) * 1.5 + blur * 2); gl.uniformMatrix3fv(shade.u("uTurn"), false, three(r)); shade.set("uC", ...c); shade.set("uL", -0.34, 0.52, 0.78); shade.set("uH", w, h); shade.set("uR", corner); shade.set("uBlur", blur); shade.set("uA", a); shade.set("uTint", ...tint); gl.bindVertexArray(vShade); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
            const inside = (1 - s.dark) * s.shade * (tone.dark && !s.white && s.day < 0.5 ? 1.35 : 1), warm: V3 = s.day > 0.3 ? [0.24, 0.20, 0.10] : tone.dark && !s.white ? [0, 0, 0] : s.tint > 0.5 ? [tone.tint[0] * 0.2, tone.tint[1] * 0.2, tone.tint[2] * 0.22] : [0.16, 0.17, 0.24];
            cast(at, rot, pw, ph, PR, 0.20, 0.30 * inside, warm); cast([at[0], at[1], at[2] - 0.35], rot, pw, ph, PR, 0.055, 0.16 * inside, warm);
            const cards = s.cards.map((c, i) => { const r = turn(c.turn + Math.sin(t * 0.8 + i * 1.7) * 2 * c.k, c.lean + Math.cos(t * 0.7 + i) * 1.4 * c.k, c.roll), h = (c.size * VIEW) / 2, w = (h * 640) / 464, p: V3 = [c.x * W * unit, (c.y + Math.sin(t * 0.9 + i * 2.1) * 0.006 * c.k) * VIEW, c.z]; return { i, c, r, w, h, p }; }).sort((a, b) => a.c.z - b.c.z);
            for (const { c, r, w, h, p } of cards) cast(p, r, w, h, w * 0.15, 0.13 + c.z * 0.10, 0.26 * Math.max(0, c.k * 1.4 - 0.4) * s.day, [0.24, 0.20, 0.10]);

            // the phone
            const g = desk.grid, [ix, iy] = placeOf(g, Math.max(0, desk.open)), onPage = pageOf(g, desk.open), ox = onPage < 0 ? 0 : (onPage - desk.page) * PT.w, own = g.dock === 0, kind = s.app === "tubig" ? 1 : s.app === "films" ? 2 : 0;
            gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); page(body); const d = s.dark, day = s.day, night = tone.dark && !s.white && day < 0.5 ? 1 : 0;
            const lum = (a: V3, b: V3, k2: number): V3 => [a[0] + (b[0] - a[0]) * k2, a[1] + (b[1] - a[1]) * k2, a[2] + (b[2] - a[2]) * k2], base: V3 = night ? [0.17, 0.175, 0.20] : [0.66, 0.665, 0.68], water = s.flood ? s.beads * (1 - s.deep) : 0;
            const key = lum(lum(night ? [0.85, 0.87, 0.95] : [1.05, 1.04, 1.02], [1.12, 1.06, 0.92], day), s.app === "films" ? [0.42, 0.40, 0.38] : [0.95, 0.86, 0.74], d), sky3 = lum(lum(lum(base, [0.90, 0.88, 0.80], day), [0.85, 0.93, 1], water), [0.05, 0.045, 0.085], d), gr = lum(lum(lum(night ? [0.04, 0.04, 0.048] : [0.27, 0.27, 0.285], [0.46, 0.43, 0.35], day), [0.10, 0.42, 0.75], water), [0.014, 0.012, 0.026], d);
            gl.uniformMatrix4fv(body.u("uVP"), false, VP); gl.uniformMatrix4fv(body.u("uM"), false, M); gl.uniformMatrix3fv(body.u("uTurn"), false, R3); body.set("uCam", 0, 0, FAR); body.set("uKey", ...key); body.set("uSky", ...sky3); body.set("uGround", ...gr); body.set("uMetal", 0.098, 0.099, 0.105); body.set("uRim", ...([0.30, 0.31, 0.36].map((v) => v * (0.35 + 0.65 * Math.max(s.dark, s.film))) as [number, number, number])); body.set("uLit", 1);
            body.set("uGrid", g.x0, g.y0, g.px, g.py); body.set("uSet", g.size, g.rows, desk.count - g.dock, g.dock); body.set("uPages", desk.page, pagesOf(g, desk.count), g.dots, desk.open); body.set("uHot", desk.hot, desk.hotK, desk.press, 0); body.set("uIcon", ix + ox, iy, g.size, g.size); body.set("uNightly", tone.dark); body.set("uPaper", ...tone.tint); body.set("uDim", own && guest?.kind === "window" ? Math.min(1, guest.k * 1.3) : 0);
            body.set("uKind", kind); body.set("uOpen", kind === 2 && s.film > 0 ? s.film : s.open); body.set("uLift", s.app && (s.open > 0 || (guest?.kind === "window" && guest.k > 0)) ? 1 : 0); body.set("uPush", s.app === "gopilates" ? s.push : 0); body.set("uAmount", s.amount); body.set("uTap", s.tap); body.set("uZoom", s.zoom); body.set("uSlot", s.slot); body.set("uSide", tall ? 0 : 1); body.set("uSeaIn", s.levelIn); body.set("uWaveIn", wave);
            if (video && s.app === "films" && video.readyState >= 2 && video.currentTime !== shown) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, vid); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video); vidSize = [video.videoWidth, video.videoHeight]; shown = video.currentTime; }
            if (video) { const on = s.app === "films" && s.film > 0; if (on && video.paused) void video.play().catch(() => {}); else if (!on && !video.paused) video.pause(); }
            body.set("uVidSize", vidSize[0], vidSize[1]);
            const its = `open-${s.app}`, away = its in T ? (T[its] ? Math.min(1, (performance.now() - (since[s.app] ?? 0)) / 240) : 0) : 1; body.set("uReady", away); const main = s.app === "estelle" ? T.estelle : s.app === "gopilates" ? T.go1 : T[its]; bind(body, "uIcons", 0, T.icons); bind(body, "uLabels", 1, T.labels ?? clear); bind(body, "uStatus", 2, T.status ?? clear); bind(body, "uA", 3, main); bind(body, "uB", 4, T.go2); bind(body, "uUi", 5, T.ui); bind(body, "uNum", 6, T.num); bind(body, "uVid", 7, vid);
            gl.bindVertexArray(vBody); gl.drawArrays(gl.TRIANGLES, 0, count);

            const sheet = (m: Mat, w: number, h: number, corner: number, pic: WebGLTexture | null, cut: [number, number, number, number], a: number, faceOn: number, lit: number) => { gl.uniformMatrix4fv(card.u("uM"), false, m); bind(card, "uCards", 0, pic); card.set("uH", w, h); card.set("uRound", corner); card.set("uCut", ...cut); card.set("uA", a); card.set("uFace", faceOn); card.set("uIn", lit); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
            if (cards.length) { gl.enable(gl.BLEND); page(card); gl.uniformMatrix4fv(card.u("uVP"), false, VP); bind(card, "uLeaves", 1, T.leaves); card.set("uFrom", 1, 1, 1); gl.bindVertexArray(vCard); for (const { i, c, r, w, h, p } of cards) sheet(place(p, r, 1), w, h, w * 0.12, T.cards, [(i % 2) * 0.5, Math.floor(i / 2) / 3, 0.5, 1 / 3], Math.min(1, c.k * 7), 1 - Math.abs(Math.sin((c.turn - 10) * R)) * 0.10, 1); }
            // a window that has left its icon and comes to the front
            if (guest && guest.kind === "window" && guest.k > 0) {
                const e = guest.k, u0 = (ix + ox + g.size / 2) / PT.w, v0 = (iy + g.size / 2) / PT.h, from = own ? null : to(M, (u0 - 0.5) * PHONE.screen.w, (0.5 - v0) * PHONE.screen.h, zf + 1), z = 0.55 * Math.sin((Math.PI / 2) * e) + 0.02, near = (FAR - z) / FAR;
                const A: V3 = from ?? [((u0 * W) - W / 2) * unit, (H / 2 - v0 * (W / PT.w) * PT.h) * unit, 0], B: V3 = [(guest.to.x - W / 2) * unit * near, (H / 2 - guest.to.y) * unit * near, z], s0 = own ? ((g.size / PT.w) * W * unit) / 2 : ((g.size / PT.w) * PHONE.screen.w * scale) / 2, w = s0 + ((guest.to.w * unit * near) / 2 - s0) * e, h = s0 + (((guest.to.w * unit * near) / 2) * (guest.h / guest.w) - s0) * e, arc = Math.sin(Math.PI * e) * 0.10, p: V3 = [A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e + arc, A[2] + (B[2] - A[2]) * e], r = turn(tall ? 0 : yaw * (1 - e) - 9 * e + Math.sin(t * 0.6) * 0.8 * e + lean[0] * 3 * e, tall ? 0 : pitch * (1 - e) + 2 * e + lean[1] * 2 * e, tall ? 0 : roll * (1 - e) + 0.6 * e), id = desk.open, rowsOf = Math.ceil(desk.count / 8), pic = T[`open-${s.app}`], ready = pic ? Math.min(1, (performance.now() - (since[s.app] ?? 0)) / 260) : 0;
                gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); cast([p[0], p[1], tall ? -0.54 : -0.34], r, w, h, w * 0.05, 0.16, 0.42 * e, [tone.tint[0] * 0.14, tone.tint[1] * 0.14, tone.tint[2] * 0.16]);
                page(card); card.set("uDay", 0); gl.uniformMatrix4fv(card.u("uVP"), false, VP); bind(card, "uLeaves", 1, T.leaves); card.set("uFrom", 1, 1, 1); gl.bindVertexArray(vCard); const corner = s0 * 0.74 * (1 - e) + 0.034 * e, m = place(p, r, 1), show = Math.min(1, Math.max(0, (e - 0.12) / 0.4)) * ready;
                sheet(m, w, h, corner, T.icons, [((id % 8) + 0.01) / 8, (Math.floor(id / 8) + 0.01) / rowsOf, 0.98 / 8, 0.98 / rowsOf], 1, 1, 1); if (show > 0) sheet(m, w, h, corner, pic, [0, 0, 1, 1], show, 1, 1);
            }
            gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
            if (deepIn && wet) {
                gl.bindFramebuffer(gl.READ_FRAMEBUFFER, deepIn.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, deepIn.out); gl.blitFramebuffer(0, 0, deepIn.w, deepIn.h, 0, 0, deepIn.w, deepIn.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
                const a = Math.atan2(ex[1] - c0[1], ex[0] - c0[0]); page(wet); bind(wet, "uScene", 0, deepIn.t); wet.set("uGlassAt", c0[0], c0[1], bw, bh); wet.set("uTilt", Math.cos(a), Math.sin(a)); wet.set("uRun", s.heads, s.tails, bw * 0.135, bw * 0.15); wet.set("uDeep", s.deep); wet.set("uSwell", s.swell); wet.set("uLevelIn", s.levelIn); wet.set("uBeads", s.beads); wet.set("uSmall", bw / 160);
                gl.bindVertexArray(vWet); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            }
            gl.bindVertexArray(null);
            return { screen, at: (u, v) => see((u - 0.5) * PHONE.screen.w, (0.5 - v) * PHONE.screen.h, zf) };
        },
        destroy() { gone = true; if (video) { video.pause(); video.removeAttribute("src"); video.load(); video = null; } gl.getExtension("WEBGL_lose_context")?.loseContext(); },
    };
    return world;
}
/** the same waves as in the shaders, for what floats on them */
export const waveAt = (x: number, t: number, size: number, k = 0) => size * (Math.sin(((x * 0.0115) / size) * 8 + t * 1.15 + k * 2.1) * 0.62 + Math.sin(((x * 0.0061) / size) * 8 - t * 0.8 + k) * 0.55);
