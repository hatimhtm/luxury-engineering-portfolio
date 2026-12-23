/** Small solid things with a real shadow, for pages that need an object to move: rounded slabs, rings, wheels, shells. WebGL 2, one light, one soft shadow map, the page itself is the floor. */
import { pacer } from "./pacer";
import { pretends, Reel } from "./reel";

export type P2 = [number, number];
export type M4 = Float32Array;
export type Solid = { g: string; m: M4; c: [number, number, number]; tex?: number; back?: number; uv?: [number, number, number, number]; gloss?: number; glow?: number; a?: number; cast?: boolean; side?: [number, number, number]; cut?: boolean; top?: number; /** its shadow as an even dusk between these two heights, instead of a drawn edge */ dusk?: [number, number] };
export type Cam = { x: number; y: number; z: number; dist: number; az: number; el: number; fov: number; ox?: number; oy?: number };

export const I4 = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
export function mul(a: M4, b: M4): M4 { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
/** move, then turn (y, x, z), then size */
export function pose(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s: number | [number, number, number] = 1): M4 {
    const [sx, sy, sz] = typeof s === "number" ? [s, s, s] : s, a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
    return new Float32Array([(c * e + d * b * f) * sx, a * f * sx, (-d * e + c * b * f) * sx, 0, (-c * f + d * b * e) * sy, a * e * sy, (d * f + c * b * e) * sy, 0, d * a * sz, -b * sz, c * a * sz, 0, x, y, z, 1]);
}
export const hex = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];

/** outline of a rounded rectangle, counter-clockwise */
export function rounded(w: number, h: number, r: number, n = 7): P2[] { const o: P2[] = []; for (const [x, y, a] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 1], [-w / 2 + r, -h / 2 + r, 2], [w / 2 - r, -h / 2 + r, 3]]) for (let i = 0; i <= n; i++) { const t = ((a + i / n) * Math.PI) / 2; o.push([x + Math.cos(t) * r, y + Math.sin(t) * r]); } return o; }
export const circle = (r: number, n = 48): P2[] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 6.28318) * r, Math.sin((i / n) * 6.28318) * r]);
/** a wheel with teeth, and the hole that goes with it point for point */
export function gear(r: number, teeth: number, deep: number, hole: number): [P2[], P2[]] { const a: P2[] = [], b: P2[] = [], k: [number, number][] = [[0, 0], [0.18, 0], [0.27, 0.42], [0.34, 0.92], [0.39, 1], [0.5, 1], [0.61, 1], [0.66, 0.92], [0.73, 0.42], [0.82, 0]]; for (let i = 0; i < teeth; i++) for (const [t, u] of k) { const q = ((i + t) / teeth) * 6.28318, R = r - deep + deep * u; a.push([Math.cos(q) * R, Math.sin(q) * R]); b.push([Math.cos(q) * hole, Math.sin(q) * hole]); } return [a, b]; }

type Buf = { p: number[] };
const norm = (x: number, y: number): P2 => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
/** an outline given a thickness along z, with a rounded edge. `hole` has as many points as `out`. Part 1 = front face, 2 = back face, 0 = sides */
export function prism(out: P2[], depth: number, bevel = 0, hole?: P2[], sharp = 0.7, open = false): number[] {
    const n = out.length, o: Buf = { p: [] }, xs = out.map((p) => p[0]), ys = out.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), W = Math.max(...xs) - x0, H = Math.max(...ys) - y0, z = depth / 2;
    const v = (x: number, y: number, k: number, nx: number, ny: number, nz: number, part: number) => o.p.push(x, y, k, nx, ny, nz, (x - x0) / W, (y - y0) / H, part);
    const side = (pts: P2[], dir: number) => {
        const e = pts.map((p, i) => { const q = pts[(i + 1) % n]; return norm((q[1] - p[1]) * dir, -(q[0] - p[0]) * dir); }), at = pts.map((_, i) => { const a = e[(i + n - 1) % n], b = e[i]; return [a, b, norm(a[0] + b[0], a[1] + b[1]), a[0] * b[0] + a[1] * b[1]] as const; });
        const nr = (i: number, own: P2): P2 => (at[i][3] > sharp ? at[i][2] : own), off = (i: number): number => bevel / Math.max(0.5, Math.sqrt((1 + at[i][3]) / 2)), S = bevel ? 3 : 0;
        for (let i = 0; i < n; i++) {
            const j = (i + 1) % n; if (open && j === 0) continue; const a = pts[i], b = pts[j], na = nr(i, e[i]), nb = nr(j, e[i]), tri = (p: number[][]) => { const t = dir > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; for (const k of t) v(p[k][0], p[k][1], p[k][2], p[k][3], p[k][4], p[k][5], 0); };
            tri([[...a, -z + bevel, ...na, 0], [...b, -z + bevel, ...nb, 0], [...b, z - bevel, ...nb, 0], [...a, z - bevel, ...na, 0]]);
            for (const s of [1, -1]) for (let q = 0; q < S; q++) { const c = (u: number, i: number, m: P2, own: P2) => { const t = (u / S) * 1.5708, d = off(i) * (1 - Math.cos(t)), g = at[i][2]; return [own[0] - g[0] * d, own[1] - g[1] * d, s * (z - bevel + bevel * Math.sin(t)), m[0] * Math.cos(t), m[1] * Math.cos(t), s * Math.sin(t)]; }; const p = [c(q, i, na, a), c(q, j, nb, b), c(q + 1, j, nb, b), c(q + 1, i, na, a)]; tri(s > 0 ? p : [p[1], p[0], p[3], p[2]]); }
        }
        return pts.map((p, i) => [p[0] - at[i][2][0] * off(i), p[1] - at[i][2][1] * off(i)] as P2);
    };
    const A = side(out, 1), B = hole ? side(hole, -1) : null; let cx = 0, cy = 0; for (const p of A) { cx += p[0] / n; cy += p[1] / n; }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (open && j === 0) continue; for (const s of [1, -1]) { const k = s * z, f = s > 0 ? 1 : 2, q = (a: P2) => v(a[0], a[1], k, 0, 0, s, f); if (B) { const t = [A[i], A[j], B[j], A[i], B[j], B[i]]; (s > 0 ? t : [t[1], t[0], t[2], t[4], t[3], t[5]]).forEach(q); } else (s > 0 ? [A[i], A[j], [cx, cy] as P2] : [A[j], A[i], [cx, cy] as P2]).forEach(q); } }
    return o.p;
}

/** a turned shape: points [radius, height] from the bottom to the top, smooth all round */
export function lathe(line: P2[], n = 40): number[] {
    const o: number[] = [], m = line.length, nr = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(m - 1, i + 1)]; return norm(b[1] - a[1], -(b[0] - a[0])); });
    for (let i = 0; i < n; i++) { const c = [i, i + 1].map((k) => { const t = (k / n) * 6.28318; return [Math.cos(t), Math.sin(t)]; }), v = (k: number, j: number) => o.push(line[j][0] * c[k][0], line[j][1], line[j][0] * c[k][1], nr[j][0] * c[k][0], nr[j][1], nr[j][0] * c[k][1], 0, 0, 0); for (let j = 0; j < m - 1; j++) { v(0, j); v(0, j + 1); v(1, j + 1); v(0, j); v(1, j + 1); v(1, j); } }
    return o;
}

/** flat shapes cut beforehand (outlines and triangles), given a thickness and a fine chamfer */
export function cutout(d: { l: number[][]; t: number[] }, depth: number, bevel = 0.007): number[] {
    const o: number[] = [], z = depth / 2, into = new Map<string, P2>(), key = (x: number, y: number) => `${x},${y}`, v = (p: P2, k: number, n: number[], part: number) => o.push(p[0], p[1], k, n[0], n[1], n[2], 0, 0, part);
    for (const l of d.l) { const p: P2[] = []; for (let i = 0; i < l.length; i += 2) p.push([l[i], l[i + 1]]); const n = p.length, e = p.map((a, i) => { const b = p[(i + 1) % n]; return norm(b[1] - a[1], -(b[0] - a[0])); }), q = p.map((a, i) => { const f = e[(i + n - 1) % n], g = e[i], m = norm(f[0] + g[0], f[1] + g[1]), k = Math.min(2.2, 1 / Math.max(0.2, m[0] * g[0] + m[1] * g[1])) * bevel, r: P2 = [a[0] - m[0] * k, a[1] - m[1] * k]; into.set(key(a[0], a[1]), r); return r; });
        for (let i = 0; i < n; i++) { const j = (i + 1) % n, N = [e[i][0], e[i][1], 0], h = z - bevel; [[p[i], -h], [p[j], -h], [p[j], h], [p[i], -h], [p[j], h], [p[i], h]].forEach(([a, k]) => v(a as P2, k as number, N, 0)); for (const s of [1, -1]) { const C = [e[i][0] * 0.7, e[i][1] * 0.7, s * 0.7], t: [P2, number][] = [[p[i], s * h], [p[j], s * h], [q[j], s * z], [p[i], s * h], [q[j], s * z], [q[i], s * z]]; (s > 0 ? t : [t[1], t[0], t[2], t[4], t[3], t[5]]).forEach(([a, k]) => v(a, k, C, 0)); } } }
    for (let i = 0; i < d.t.length; i += 6) { const t = [0, 2, 4].map((k) => into.get(key(d.t[i + k], d.t[i + k + 1])) ?? ([d.t[i + k], d.t[i + k + 1]] as P2)); for (const s of [1, -1]) (s > 0 ? t : [t[1], t[0], t[2]]).forEach((a) => v(a, s * z, [0, 0, s], s > 0 ? 1 : 2)); }
    return o;
}

const VS = `#version 300 es
in vec3 a,b;in vec3 c;uniform mat4 M,V,L;out vec3 P,N;out vec2 T;out float K;out vec4 S;void main(){vec4 w=M*vec4(a,1.);P=w.xyz;N=mat3(M)*b/vec3(1.);T=c.xy;K=c.z;S=L*w;gl_Position=V*w;}`;
const FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 P,N;in vec2 T;in float K;in vec4 S;uniform vec3 E,C,Cs,D,Gr;uniform vec4 U;uniform float al,gloss,glow,sx,back,cut,topy;uniform vec2 dusk;uniform sampler2D X,Y;uniform sampler2DShadow Z;out vec4 o;
float sh(float b){vec3 q=S.xyz/S.w*.5+.5;if(q.x<.0||q.x>1.||q.y<.0||q.y>1.||q.z>1.)return 1.;float s=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 f=(vec2(float(i),float(j))-1.5)*1.35*SOFT;s+=texture(Z,vec3(q.xy+f/2048.,q.z-b));}return s/16.;}
void main(){if(P.y>topy+sin(P.x*3.1+topy*5.)*.035)discard;vec3 n=normalize(N),v=normalize(E-P);if(dot(n,v)<0.)n=-n;float d=dot(n,D),s=d>0.?(dusk.y>0.?1.-.86*smoothstep(dusk.x,dusk.y,P.y):sh(.0014+.0022*(1.-d))):0.;vec3 c=K<.5?Cs:C;float g=0.;vec2 t=U.xy+T*U.zw;if(K>.5&&K<1.5&&sx>.5){vec4 k=texture(X,vec2(t.x,1.-t.y));if(cut>.5){if(k.a<.02)discard;o=vec4(k.rgb,k.a)*al;return;}c=mix(c,k.rgb/max(k.a,.001),k.a);g=glow;}else if(cut>.5)discard;if(K>1.5&&back>.5){vec4 k=texture(Y,vec2(1.-t.x,1.-t.y));c=mix(c,k.rgb/max(k.a,.001),k.a);}
c=pow(c,vec3(2.2));vec3 h=normalize(D+v);float sky=.5+.5*n.y,f=pow(1.-max(dot(n,v),0.),4.);vec3 r=c*(vec3(.36,.40,.48)*sky+pow(Gr,vec3(2.2))*.26*(1.-sky)+.17+vec3(1.02,.97,.90)*max(d,0.)*s*.92);float sp=pow(max(dot(n,h),0.),mix(18.,120.,gloss))*mix(.10,.62,gloss)*s;vec3 rf=reflect(-v,n);float win=smoothstep(.35,.75,rf.y)*(.05+.30*f)*gloss;r+=sp+win;r=mix(r,c,g);r=pow(clamp(r,0.,1.),vec3(1./2.2));o=vec4(r*al,al);}`;
const GF = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 P,N;in vec2 T;in float K;in vec4 S;uniform float dark,far;uniform vec3 Sh;uniform sampler2DShadow Z;out vec4 o;void main(){vec3 q=S.xyz/S.w*.5+.5;float s=0.;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&q.z<1.){for(int i=0;i<6;i++)for(int j=0;j<6;j++)s+=1.-texture(Z,vec3(q.xy+(vec2(float(i),float(j))-2.5)*1.9*SOFT/2048.,q.z-.0012));s/=36.;}float e=smoothstep(.5,.40,max(abs(q.x-.5),abs(q.y-.5)));float a=s*dark*e;o=vec4(Sh*a,a);}`;
const DV = `#version 300 es
in vec3 a;uniform mat4 M,L;void main(){gl_Position=L*M*vec4(a,1.);}`, DF = `#version 300 es
precision mediump float;out vec4 o;void main(){o=vec4(1.);}`;

type Set = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
export class Solids {
    ok = false; /** what plays when this machine cannot draw it */ reel: Reel | null = null; private mark = 0; private cam: Cam = { x: 0, y: 0, z: 0, dist: 1, az: 0, el: 0, fov: 1 }; private g: WebGL2RenderingContext | null; private geo: Record<string, { v: WebGLVertexArrayObject; n: number }> = {}; private tx: WebGLTexture[] = []; private s!: Set; private f!: Set; private d!: Set; private fb!: WebGLFramebuffer; private dt!: WebGLTexture; private V: M4 = I4(); private eye = [0, 0, 0]; private w = 1; private h = 1;
    /** film: the name of the filmed scene that stands in on a machine without 3D; wake: draw again, a picture has come */
    constructor(public v: HTMLCanvasElement, private res = 2048, soft = 1, private film = "", private wake: () => void = () => {}) {
        const g = (this.g = v.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: "high-performance" })); if (process.env.NODE_ENV === "development") (window as unknown as { __solids: Solids }).__solids = this; if (!g || (film && pretends(g))) { if (film) this.play(); return; }
        const make = (vs: string, fs: string): Set | null => { const p = g.createProgram()!; for (const [k, src] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs.replaceAll("SOFT", soft.toFixed(2))]] as const) { const x = g.createShader(k)!; g.shaderSource(x, src); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) console.warn(g.getShaderInfoLog(x)); g.attachShader(p, x); } ["a", "b", "c"].forEach((n, i) => g.bindAttribLocation(p, i, n)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return null; const u: Set["u"] = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = g.getActiveUniform(p, i)!.name; u[k] = g.getUniformLocation(p, k); } return { p, u }; };
        const a = make(VS, FS), b = make(VS, GF), c = make(DV, DF); if (!a || !b || !c) return; this.s = a; this.f = b; this.d = c;
        this.dt = g.createTexture()!; g.activeTexture(g.TEXTURE7); g.bindTexture(g.TEXTURE_2D, this.dt); g.texImage2D(g.TEXTURE_2D, 0, g.DEPTH_COMPONENT24, res, res, 0, g.DEPTH_COMPONENT, g.UNSIGNED_INT, null); for (const [k, x] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_COMPARE_FUNC, g.LEQUAL]]) g.texParameteri(g.TEXTURE_2D, k, x);
        this.fb = g.createFramebuffer()!; g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, this.dt, 0); g.bindFramebuffer(g.FRAMEBUFFER, null); g.enable(g.DEPTH_TEST); this.ok = true; const k = 60; this.add("floor", [[-k, 0, k], [k, 0, k], [k, 0, -k], [-k, 0, k], [k, 0, -k], [-k, 0, -k]].flatMap((p) => [...p, 0, 1, 0, 0, 0, 0]));
        this.tex(0, blank()); this.tex(1, blank());
    }
    add(name: string, d: number[]) { const g = this.g!; if (!this.ok) return; const v = g.createVertexArray()!; g.bindVertexArray(v); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(d), g.STATIC_DRAW); for (let i = 0; i < 3; i++) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 3, g.FLOAT, false, 36, i * 12); } g.bindVertexArray(null); this.geo[name] = { v, n: d.length / 9 }; }
    tex(i: number, src: TexImageSource) { const g = this.g; if (!g || !this.ok) return; g.activeTexture(g.TEXTURE0); const t = (this.tx[i] ??= g.createTexture()!); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); const a = g.getExtension("EXT_texture_filter_anisotropic"); if (a) g.texParameterf(g.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
    /** where a point of the scene falls on the canvas, in css pixels, and how many css pixels one unit makes there */
    at(x: number, y: number, z: number): [number, number, number] { const V = this.V, w = V[3] * x + V[7] * y + V[11] * z + V[15]; return [((V[0] * x + V[4] * y + V[8] * z + V[12]) / w * 0.5 + 0.5) * this.w, (0.5 - ((V[1] * x + V[5] * y + V[9] * z + V[13]) / w) * 0.5) * this.h, (this.h / 2) * (this.F / w)]; }
    private F = 1; private pace = pacer();
    private play() { this.reel = new Reel(this.v, `${this.film}-${innerWidth < 960 ? "ph" : "pc"}`, () => this.wake()); }
    /** where the scroll stands: which picture of the film belongs here */
    place(y: number) { this.mark = y; return this; }
    camera(w: number, h: number, c: Cam) { this.w = w; this.h = h; this.cam = c; const ce = Math.cos(c.el), se = Math.sin(c.el), ca = Math.cos(c.az), sa = Math.sin(c.az), f = [-sa * ce, -se, -ca * ce], r = [ca, 0, -sa], u = [-sa * se, ce, -ca * se], e = [c.x - f[0] * c.dist, c.y - f[1] * c.dist, c.z - f[2] * c.dist], F = (this.F = 1 / Math.tan(c.fov / 2)), A = (F * h) / w, n = Math.max(0.05, c.dist * 0.1), q = c.dist * 6, z1 = (q + n) / (n - q), z2 = (2 * q * n) / (n - q), dt = (a: number[]) => a[0] * e[0] + a[1] * e[1] + a[2] * e[2]; this.eye = e; const ox = c.ox ?? 0, oy = c.oy ?? 0;
        const row = (k: number) => [r[k] * A + f[k] * ox, u[k] * F + f[k] * oy, -f[k] * z1, f[k]], t = [-dt(r) * A - dt(f) * ox, -dt(u) * F - dt(f) * oy, dt(f) * z1 + z2, -dt(f)]; this.V = new Float32Array([...row(0), ...row(1), ...row(2), ...t]); return this; }
    /** the camera's own directions, for things that must face the visitor */
    ray(px: number, py: number, depth: number, c: Cam): [number, number, number] { const nx = (px / this.w) * 2 - 1 - (c.ox ?? 0), ny = 1 - (py / this.h) * 2 - (c.oy ?? 0), ce = Math.cos(c.el), se = Math.sin(c.el), ca = Math.cos(c.az), sa = Math.sin(c.az), X = (nx * depth * this.w) / this.h / this.F, Y = (ny * depth) / this.F, f = [-sa * ce, -se, -ca * ce], r = [ca, 0, -sa], u = [-sa * se, ce, -ca * se]; return [0, 1, 2].map((i) => this.eye[i] + f[i] * depth + r[i] * X + u[i] * Y) as [number, number, number]; }
    draw(dpr: number, list: Solid[], o: { light: [number, number, number]; mid: [number, number, number]; span: number; ground: [number, number, number]; dark?: number; shade?: [number, number, number]; floor?: number | null }) {
        if (this.reel) { const { w, h, cam: c } = this; this.reel.show(w, h, Math.min(dpr, 1.5), this.mark, { unit: h / 2 / Math.tan(c.fov / 2) / c.dist, x: (((c.ox ?? 0) + 1) / 2) * w, y: ((1 - (c.oy ?? 0)) / 2) * h }, this.idle ? performance.now() / 1000 : undefined); if (!this.ok || this.reel.shown) return; }
        const g = this.g; if (!g || !this.ok) return; dpr = this.pace(this.w, dpr); if (this.pace.lost && this.film && !this.reel) this.play(); /* a card too weak for it gets the film too */ const X = Math.round(this.w * dpr), Y = Math.round(this.h * dpr); if (this.v.width !== X || this.v.height !== Y) { this.v.width = X; this.v.height = Y; }
        const l = Math.hypot(...o.light), D = o.light.map((x) => x / l), R = norm3(cross([0, 1, 0], D)), U = cross(D, R), s = o.span, m = o.mid, dt = (a: number[]) => a[0] * m[0] + a[1] * m[1] + a[2] * m[2], k = 1 / (s * 3), L = new Float32Array([R[0] / s, U[0] / s, -D[0] * k, 0, R[1] / s, U[1] / s, -D[1] * k, 0, R[2] / s, U[2] / s, -D[2] * k, 0, -dt(R) / s, -dt(U) / s, dt(D) * k, 1]);
        g.disable(g.BLEND); g.depthMask(true); g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.viewport(0, 0, this.res, this.res); g.clear(g.DEPTH_BUFFER_BIT); g.useProgram(this.d.p); g.uniformMatrix4fv(this.d.u.L, false, L); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(1.2, 2); for (const i of list) { if (i.cast === false || (i.a ?? 1) < 0.5) continue; const q = this.geo[i.g]; g.uniformMatrix4fv(this.d.u.M, false, i.m); g.bindVertexArray(q.v); g.drawArrays(g.TRIANGLES, 0, q.n); } g.disable(g.POLYGON_OFFSET_FILL);
        g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, X, Y); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.activeTexture(g.TEXTURE7); g.bindTexture(g.TEXTURE_2D, this.dt); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
        if (o.floor !== null) { g.useProgram(this.f.p); g.depthMask(false); g.uniformMatrix4fv(this.f.u.V, false, this.V); g.uniformMatrix4fv(this.f.u.L, false, L); g.uniformMatrix4fv(this.f.u.M, false, pose(m[0], o.floor ?? 0, m[2])); g.uniform1i(this.f.u.Z, 7); g.uniform1f(this.f.u.dark, o.dark ?? 0.3); g.uniform3fv(this.f.u.Sh, o.shade ?? [0.05, 0.08, 0.2]); const q = this.geo.floor; g.bindVertexArray(q.v); g.drawArrays(g.TRIANGLES, 0, q.n); g.depthMask(true); }
        const u = this.s.u; g.useProgram(this.s.p); g.uniformMatrix4fv(u.V, false, this.V); g.uniformMatrix4fv(u.L, false, L); g.uniform3fv(u.E, this.eye); g.uniform3fv(u.D, D); g.uniform3fv(u.Gr, o.ground); g.uniform1i(u.Z, 7); g.uniform1i(u.X, 0); g.uniform1i(u.Y, 1);
        for (const i of list) { const q = this.geo[i.g]; if (!q) continue; g.uniformMatrix4fv(u.M, false, i.m); g.uniform3fv(u.C, i.c); g.uniform3fv(u.Cs, i.side ?? i.c); g.uniform4fv(u.U, i.uv ?? [0, 0, 1, 1]); g.uniform1f(u.al, i.a ?? 1); g.uniform1f(u.gloss, i.gloss ?? 0.3); g.uniform1f(u.glow, i.glow ?? 0); g.uniform1f(u.sx, i.tex === undefined ? 0 : 1); g.uniform1f(u.cut, i.cut ? 1 : 0); g.uniform1f(u.topy, i.top ?? 1e4); g.uniform2fv(u.dusk, i.dusk ?? [0, 0]); g.uniform1f(u.back, i.back === undefined ? 0 : 1); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tx[i.tex ?? 0]); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.tx[i.back ?? 0]); g.bindVertexArray(q.v); g.drawArrays(g.TRIANGLES, 0, q.n); }
    }
    /** false: nothing moves by itself (the visitor asked for calm) */ idle = true;
    free() { this.g = null; this.ok = false; this.reel?.free(); this.reel = null; }
}
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm3 = (a: number[]) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
function blank() { const c = document.createElement("canvas"); c.width = c.height = 2; return c; }
