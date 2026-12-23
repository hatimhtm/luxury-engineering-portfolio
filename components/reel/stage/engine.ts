/**
 * The FILMS stage: plaster letters and props from the films, modelled and lit in Blender.
 * The light is worked out there once and stored in pictures (public/work/stage), so a phone only has to show them:
 *   day    the studio lights on        night  the studio lights off
 *   film   what the screen alone throws on the set        lamps  the warm lamps in the vault, in the hole and over the painting
 * On the page the four are mixed: the theme picks day or night, the film layer is tinted by the frame that is playing, and each lamp
 * comes up by itself. The vault door, its handle, the slab and the ladder are lit twice, shut and open, and mixed as they move.
 * Plain WebGL 2, no library: a dozen draw calls a frame. The Blender scene and the packer are in scripts/stage.
 */
import { upload } from "@/components/world/upload";

export type StageFilm = { loop: string; poster: string };
export type StageOptions = {
    canvas: HTMLCanvasElement;
    layout: "wide" | "tall";
    videos: [HTMLVideoElement, HTMLVideoElement];
    films: StageFilm[];
    dark: boolean;
    /** follows the screen on the page: the play button */
    button: HTMLElement;
    /** follow the vault, the hole, the painting and the airliner: each one opens its own film */
    props: HTMLElement[];
    onReady: () => void;
    onFilm: (index: number) => void;
    /** the device took the graphics memory back: the still takes over again */
    onLost: () => void;
};
export type Stage = {
    setDark: (dark: boolean) => void;
    run: (on: boolean) => void;
    /** the prop under the pointer (or the finger, or the focus) answers, and the screen turns to its film; null lets go */
    touch: (prop: number | null, film?: number) => void;
    destroy: () => void;
};

type Vec = [number, number, number];
type Quad = [number, number, number, number];
/** a fixed moment, for photographs and tests: scripts/stage/stills.cjs */
type Fixed = { tan?: [number, number]; open?: number; eye?: Vec; clock?: number; dpr?: number; lamps?: Vec };
type Part = { name: string; v: number; i: number; at: number; idx: number; wide: boolean; min: Vec; size: Vec };
type Head = {
    parts: Part[];
    gain: Record<string, number>;
    glow: string[];
    cam: Vec; aim: Vec;
    /** where the camera goes while the visitor scrolls away */
    leave: { cam: Vec; aim: Vec };
    door: { at: Vec; rot: number; hub: Vec; open: number; shade: Quad };
    slab: { x0: number; y: number; z: number; edge: number; out: number; yaw: number; half: number; dy: number; shade: Quad };
    ladder: { dir: Vec; drop: number };
    hit: { vault: Vec[]; shaft: Vec[]; picture: Vec[] };
    /** which lamp lights a place: a plane that keeps the vault's side, and the x where the hole's side starts */
    vault: [number, number, number, number]; cut: number;
    /** half-width and half-height of the picture, as tangents, and how far the picture is raised (share of its height) */
    tan: [number, number]; safe: [number, number]; raise: number;
    screen: { at: Vec; rot: number; w: number; h: number };
    jet: { from: Vec; to: Vec; start: number; scale: number };
};

const SUN: Vec = [0.64, -0.52, 0.6];
const LIGHTS = ["day", "night", "film", "lamps"] as const, SETS = ["stage", "letters", "props", "picture", "movers"] as const;
const JET_BOX: Vec[] = [[1, -1, 0], [44, -1, 0], [44, 7, 0], [1, 3, 0], [28, 0, 13], [28, 0, -13]];
const TURN = 1.15; // seconds for the screen to turn to the next film
const HOLD = 9; // seconds a film stays

/* ---- small matrices, column by column */
type Mat = Float32Array;
const mul = (a: Mat, b: Mat): Mat => {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
};
const move = (x: number, y: number, z: number): Mat => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
const grow = (s: number): Mat => new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1]);
const spin = (axis: "x" | "y" | "z", a: number): Mat => {
    const c = Math.cos(a), s = Math.sin(a);
    if (axis === "x") return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
    if (axis === "y") return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
    return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
};
const unit = (a: Vec): Vec => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lookAt = (eye: Vec, to: Vec): Mat => {
    const z = unit([eye[0] - to[0], eye[1] - to[1], eye[2] - to[2]]), x = unit(cross([0, 1, 0], z)), y = cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
};
const lens = (tx: number, ty: number, raise: number): Mat => {
    const n = 1, f = 60;
    // `raise` lifts the whole picture without tilting the camera
    return new Float32Array([1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, 0, -2 * raise, -(f + n) / (f - n), -1, 0, 0, (-2 * f * n) / (f - n), 0]);
};
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const span = (t: number, from: number, length: number) => Math.min(1, Math.max(0, (t - from) / length));
const soft = (t: number) => t * t * (3 - 2 * t);
/** something heavy: slow to start, long to come to rest */
const heavy = (t: number) => { const u = 1 - Math.pow(1 - t, 1.7); return u * u * u * (u * (u * 6 - 15) + 10); };

/* ---- the opening, in seconds after the set is ready: the handle turns, the door swings, the slab slides, the ladder comes up */
const OPENING = { wheel: [0.1, 0.8], door: [0.65, 2.1], slab: [1.15, 1.5], ladder: [2.25, 1.05] } as const;

/* ---- shaders */
const TONE = `
vec3 tone(vec3 c){ vec3 k = min(c, .72); vec3 o = max(c - .72, 0.); return pow(k + .28 * (1. - exp(-o / .28)), vec3(.4545)); }
float grain(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))) - .5; }
/* the bare wall is stored in a few steps of light: read at four spots around the pixel, turned a little at each one, the steps melt away */
vec3 smoothed(sampler2D t, vec2 u, float k){
  if (k < .01) { vec3 c = texture(t, u).rgb; return c * c; }
  float a = grain(gl_FragCoord.xy) * 3.14159; vec2 d = vec2(cos(a), sin(a)) * .007 * k, e = vec2(-d.y, d.x) * .55;
  vec3 c = (texture(t, u + d).rgb + texture(t, u - d).rgb + texture(t, u + e).rgb + texture(t, u - e).rgb) * .25; return c * c;
}`;
const SET_VS = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUv;
uniform mat4 uView, uModel; uniform vec3 uMin, uSize; out vec2 vUv; out vec3 vPos;
void main(){ vPos = (uModel * vec4(uMin + aPos * uSize, 1.)).xyz; vUv = aUv; gl_Position = uView * vec4(vPos, 1.); }`;
const SET_FS = `#version 300 es
precision highp float;
uniform sampler2D uDay, uNight, uFilm, uLamps; uniform float uDark, uFloor, uPose, uCut; uniform vec3 uGlow, uLit; uniform vec4 uGain, uVault;
uniform vec4 uJet; uniform vec2 uHead;
in vec2 vUv; in vec3 vPos; out vec4 o;
${TONE}
float seg(vec2 p, vec2 a, vec2 b, float r){ vec2 d = b - a, q = p - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r; }
vec3 lit(sampler2D t){                                                    // a mover's map holds two poses side by side: shut, open
  if (uPose < 0.) {                                                       // the bare wall
    return smoothed(t, vUv, step(.5, uFloor) * smoothstep(.76, .84, vUv.y));
  }
  vec2 a = vec2(vUv.x * .5, vUv.y); vec3 c = mix(texture(t, a).rgb, texture(t, a + vec2(.5, 0.)).rgb, uPose); return c * c;
}
void main(){
  vec3 c = vec3(0.);
  if (uDark < 1.) c += lit(uDay) * uGain.x * (1. - uDark);
  if (uDark > 0.) c += lit(uNight) * uGain.y * uDark;
  c += lit(uFilm) * uGain.z * uGlow;
  float hole = smoothstep(uCut - .7, uCut + .7, vPos.x), vault = (1. - hole) * smoothstep(-.15, .15, dot(uVault, vec4(vPos, 1.)));
  c += lit(uLamps) * uGain.w * dot(uLit, vec3(vault, hole, 1. - hole - vault));
  if (uFloor > .5 && vPos.y < .02 && uDark < .99) {                       // the jet's shadow crosses the floor
    vec2 p = vPos.xz - uJet.xy; p = vec2(dot(p, uHead), dot(p, vec2(-uHead.y, uHead.x))) / uJet.z;
    if (dot(p, p) < 1.2) {
      p.y = abs(p.y);
      float s = min(seg(p, vec2(-.46, 0.), vec2(.44, 0.), .035), seg(p, vec2(-.1, 0.), vec2(.14, .35), .035));
      s = min(s, seg(p, vec2(.4, 0.), vec2(.5, .11), .025));
      c *= 1. - .42 * (1. - smoothstep(-.03, .09, s)) * (1. - uDark);
    }
  }
  o = vec4(tone(c) + grain(gl_FragCoord.xy) / 200., 1.);
}`;
/* the shadow under the slab and the door: multiplied over the floor, it goes where they go */
const SHADE_VS = `#version 300 es
layout(location=0) in vec2 aAt;
uniform mat4 uView, uModel; uniform vec4 uQuad; out vec2 vUv;
void main(){ vUv = aAt; gl_Position = uView * uModel * vec4(mix(uQuad.x, uQuad.z, aAt.x), 0., -mix(uQuad.y, uQuad.w, aAt.y), 1.); }`;
const SHADE_FS = `#version 300 es
precision highp float;
uniform sampler2D uDay; uniform float uDark, uSide; in vec2 vUv; out vec4 o;
void main(){
  vec2 p = clamp(vUv, .01, .99) * .5 + vec2(uSide * .5, 0.);
  float v = pow(mix(texture(uDay, p).r, texture(uDay, p + vec2(0., .5)).r, uDark), .4545), e = 1. - v;
  o = vec4(vec3(v + e * e * e * e * .36), 1.); // the studio's own light still reaches the darkest corner
}`;
const JET_VS = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUv; layout(location=2) in vec3 aNor;
uniform mat4 uView, uModel; uniform vec3 uMin, uSize; out vec2 vUv; out vec3 vN;
void main(){ vUv = aUv; vN = mat3(uModel) * aNor; gl_Position = uView * uModel * vec4(uMin + aPos * uSize, 1.); }`;
const JET_FS = `#version 300 es
precision highp float;
uniform sampler2D uDay; uniform float uDark, uGainJ; uniform vec3 uGlow; in vec2 vUv; in vec3 vN; out vec4 o;
${TONE}
void main(){
  vec3 b = texture(uDay, vUv).rgb; b = b * b * uGainJ; vec3 n = normalize(vN);
  float sun = max(dot(n, normalize(vec3(-.64, .52, -.6))), 0.), up = n.y * .5 + .5;
  vec3 day = b * (mix(vec3(.50, .47, .43), vec3(.62, .64, .68), up) + sun * vec3(1.15, 1.05, .92));
  vec3 night = b * (vec3(.030, .036, .055) + pow(up, 3.) * vec3(.10, .13, .20) + uGlow * .10);
  o = vec4(tone(mix(day, night, uDark)), 1.);
}`;
const BOX_VS = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUv; layout(location=2) in vec3 aNor;
uniform mat4 uView, uModel; out vec2 vUv; out vec3 vN;
void main(){ vUv = aUv; vN = mat3(uModel) * aNor; gl_Position = uView * uModel * vec4(aPos, 1.); }`;
const BOX_FS = `#version 300 es
precision highp float;
uniform sampler2D uDay; uniform float uDark, uPic, uWait; in vec2 vUv; in vec3 vN; out vec4 o;
void main(){
  vec3 n = normalize(vN);
  if (uPic > .5) { vec3 c = texture(uDay, vUv).rgb; float turn = clamp(n.z * 1.6, 0., 1.); o = vec4(c * mix(.45, 1., turn) * uWait, 1.); }
  else { float e = max(dot(n, vec3(-.55, .62, .56)), 0.); o = vec4(mix(vec3(.10, .10, .105) + e * .13, vec3(.035, .036, .042) + e * .03, uDark), 1.); }
}`;

export function createStage(opt: StageOptions): Stage | null {
    const { canvas, layout, videos, films, button } = opt;
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: false });
    if (!gl) return null;
    let dead = false, on = true, ready = false, raf = 0;
    const base = "/work/stage/";
    const fixed = () => (window as unknown as { __stageFrame?: Fixed }).__stageFrame;
    const touch = window.matchMedia("(hover: none)").matches;

    const program = (vs: string, fs: string) => {
        const p = gl.createProgram()!;
        for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
            const s = gl.createShader(t)!;
            gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
        }
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`stage: ${gl.getProgramInfoLog(p)}`);
        const seen = new Map<string, WebGLUniformLocation | null>();
        return { p, u: (n: string) => { if (!seen.has(n)) seen.set(n, gl.getUniformLocation(p, n)); return seen.get(n)!; } };
    };
    const SET = program(SET_VS, SET_FS), SHADE = program(SHADE_VS, SHADE_FS), JET = program(JET_VS, JET_FS), BOX = program(BOX_VS, BOX_FS);

    const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    const blank = () => {
        const t = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0]));
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        return t;
    };
    const maps = new Map<string, WebGLTexture>();
    const loadMap = async (name: string, mips = true) => {
        const t = blank();
        if (!await upload(gl, t, `${base}${name}.webp`, { alive: () => !dead, after: () => {
            if (!mips) return;
            gl.generateMipmap(gl.TEXTURE_2D);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
            gl.texParameterf(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 2);
            if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        } })) return;
        maps.set(name, t);
    };

    /* ---- meshes: positions in 16 bits inside their own box, uvs in 16 bits, the jet also has normals */
    type Mesh = { vao: WebGLVertexArrayObject; n: number; type: number; min: Vec; size: Vec };
    const meshes = new Map<string, Mesh>();
    const loadPack = async (file: string) => {
        const buf = await (await fetch(`${base}${file}.bin`)).arrayBuffer();
        const len = new DataView(buf).getUint32(0, true);
        const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))) as Head;
        const start = 4 + len;
        for (const p of head.parts) {
            const nor = p.name === "jet", stride = nor ? 16 : 12;
            const vao = gl.createVertexArray()!;
            gl.bindVertexArray(vao);
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
            gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(buf, start + p.at, p.v * stride), gl.STATIC_DRAW);
            gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, stride, 0);
            gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.UNSIGNED_SHORT, true, stride, 8);
            if (nor) { gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.BYTE, true, stride, 12); }
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(buf, start + p.idx, p.i * (p.wide ? 4 : 2)), gl.STATIC_DRAW);
            meshes.set(p.name, { vao, n: p.i, type: p.wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, min: p.min, size: p.size });
        }
        gl.bindVertexArray(null);
        return head;
    };
    /** the screen: a thin slab with a picture on each side */
    const slab = (w: number, h: number) => {
        const v: number[] = [], i: number[] = [];
        const face = (a: Vec, b: Vec, c: Vec, d: Vec, n: Vec) => {
            const k = v.length / 8;
            [a, b, c, d].forEach((p, j) => v.push(...p, j === 1 || j === 2 ? 1 : 0, j > 1 ? 0 : 1, ...n));
            i.push(k, k + 1, k + 2, k, k + 2, k + 3);
        };
        const X = w / 2 + 0.05, Y = h + 0.1, Z = 0.09, x = w / 2, y0 = 0.05, y1 = 0.05 + h, z = 0.092;
        face([-x, y0, z], [x, y0, z], [x, y1, z], [-x, y1, z], [0, 0, 1]);
        face([x, y0, -z], [-x, y0, -z], [-x, y1, -z], [x, y1, -z], [0, 0, -1]);
        face([-X, 0, Z], [X, 0, Z], [X, Y, Z], [-X, Y, Z], [0, 0, 1]);
        face([X, 0, -Z], [-X, 0, -Z], [-X, Y, -Z], [X, Y, -Z], [0, 0, -1]);
        face([X, 0, Z], [X, 0, -Z], [X, Y, -Z], [X, Y, Z], [1, 0, 0]);
        face([-X, 0, -Z], [-X, 0, Z], [-X, Y, Z], [-X, Y, -Z], [-1, 0, 0]);
        face([-X, Y, Z], [X, Y, Z], [X, Y, -Z], [-X, Y, -Z], [0, 1, 0]);
        const vao = gl.createVertexArray()!;
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
        gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 32, 12);
        gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 32, 20);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(i), gl.STATIC_DRAW);
        gl.bindVertexArray(null);
        return vao;
    };

    /** one flat square, for the shadows that travel */
    const square = () => {
        const vao = gl.createVertexArray()!;
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.bindVertexArray(null);
        return vao;
    };

    /* ---- the two sides of the screen */
    let front = 0;
    const sides = [0, 1].map((k) => ({ video: videos[k], tex: blank(), film: -1, fresh: false, has: false }));
    const watch = (k: number) => {
        const s = sides[k], v = s.video;
        const tick = () => { s.fresh = true; if (!dead && "requestVideoFrameCallback" in v) v.requestVideoFrameCallback(tick); };
        if ("requestVideoFrameCallback" in v) v.requestVideoFrameCallback(tick);
    };
    const put = (k: number, film: number) => {
        const s = sides[k];
        s.film = film; s.has = false;
        return new Promise<void>((done) => {
            upload(gl, s.tex, films[film].poster, { alive: () => !dead && s.film === film }).then((ok) => { if (ok) s.has = true; done(); }).catch(() => done());
            s.video.src = films[film].loop;
            s.video.load();
        });
    };

    /** the theatre starts from the side the visitor sees */
    const live = () => sides.forEach((s, k) => s.video.toggleAttribute("data-live", k === front));

    let H!: Head, screen!: WebGLVertexArrayObject, flat!: WebGLVertexArrayObject, glows: Uint8Array[] = [];
    let W = 1, HH = 1, dpr = 1, angle = 0, turnAt = -1, held = 0, dark = opt.dark ? 1 : 0, wantDark = dark;
    const need = { x: 0, y: 0 }, eye = { x: 0, y: 0, s: 0 };
    let clock = 0, last = 0, slow = 0, beat = 0, raise = 0, tan: [number, number] = [1, 1];
    /** the prop being touched, and how far each one has answered (0 to 1) */
    let hot = -1, wish = -1, hits = 0;
    const answer = [0, 0, 0, 0], placed = new Map<HTMLElement, number[]>();
    const ID = move(0, 0, 0);

    const size = () => {
        const r = canvas.getBoundingClientRect();
        if (!r.width || !r.height) return;
        W = r.width; HH = r.height;
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(HH * dpr);
        if (!H) return;
        const still = fixed()?.tan, a = W / HH, hand = layout === "tall" && W < 600; // in a hand the words below need more of a short screen (.stage-still does the same)
        const tx = Math.max(H.tan[0] * H.safe[0], H.tan[1] * (hand ? 1.021 : H.safe[1]) * a);
        tan = still ?? [tx, tx / a];
        raise = still || !H.raise ? 0 : hand ? 0.095 : Math.min(H.raise, Math.max(0.055, H.raise - (a - 0.46) * 0.3)); // less on a tablet, whose set is taller (.stage-still does the same)
    };
    const tint = (film: number, t: number): Vec => {
        const g = glows[film];
        if (!g || !g.length) return [0, 0, 0];
        const n = g.length / 3, x = (Math.max(0, t) * 8) % n, i = Math.floor(x), j = (i + 1) % n, k = x - i;
        return [0, 1, 2].map((c) => Math.pow((g[i * 3 + c] * (1 - k) + g[j * 3 + c] * k) / 255, 2.2)) as Vec;
    };

    const next = async (film = (sides[front].film + 1) % films.length) => {
        const k = 1 - front;
        turnAt = Infinity; // taken: wait for the picture before turning
        await put(k, film);
        if (dead) return;
        sides[k].video.play().catch(() => {});
        turnAt = clock;
        opt.onFilm(film);
    };

    /** lays a page element over a box of the set; `least` keeps it big enough for a finger */
    const lay = (el: HTMLElement, box: number[], least = 0) => {
        const w = Math.max(box[2] - box[0], least), h = Math.max(box[3] - box[1], least), x = (box[0] + box[2] - w) / 2, y = (box[1] + box[3] - h) / 2;
        const was = placed.get(el), now = [x, y, w, h];
        if (was && now.every((v, i) => Math.abs(v - was[i]) < 0.2)) return;
        placed.set(el, now);
        el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
        el.style.width = `${w.toFixed(1)}px`; el.style.height = `${h.toFixed(1)}px`;
    };

    const draw = (now: number) => {
        raf = requestAnimationFrame(draw);
        const gap = (now - last) / 1000 || 0, F = fixed();
        last = now;
        const dt = Math.min(gap, 1 / 20);
        clock += dt; if (hot < 0) held += dt; // the film under a pointer stays
        if (F) { clock = F.clock ?? 0; held = 0; }
        const near = (k: number) => 1 - Math.exp(-k * dt);

        // a device that can't keep up gets fewer pixels, never fewer frames
        if (gap < 0.25 && !F) {
            slow = slow * 0.95 + gap * 0.05;
            if (++beat > 26 && slow > 0.021 && dpr > 1) { dpr = Math.max(1, dpr * Math.min(0.85, Math.max(0.5, Math.sqrt(0.0167 / slow)))); beat = 0; size(); }
            else if (beat > 44 && slow > 0.045) { stop(); dead = true; opt.onLost(); return; } // too weak even so: the still picture is the better page
        }

        const drift = touch ? Math.sin(clock * 0.42) * 0.62 : 0;
        const scroll = Math.min(1, Math.max(0, window.scrollY / HH));
        eye.x += (need.x + drift - eye.x) * near(3.2); eye.y += (need.y - eye.y) * near(3.2); eye.s += (scroll - eye.s) * near(11);
        if (F) [eye.x, eye.y, eye.s] = F.eye ?? [0, 0, 0];
        const L = H.leave, go = eye.s * (1 - eye.s * 0.25);
        const cam: Vec = [H.cam[0] + eye.x * 0.85 + L.cam[0] * go, H.cam[1] - eye.y * 0.35 + L.cam[1] * go, H.cam[2] + L.cam[2] * go];
        const view = mul(lens(tan[0], tan[1], raise), lookAt(cam, [H.aim[0] + L.aim[0] * go, H.aim[1] + L.aim[1] * go, H.aim[2]]));

        dark += (wantDark - dark) * near(wantDark ? 5 : 4);
        if (Math.abs(dark - wantDark) < 0.002) dark = wantDark;

        // what the opening and the pointer do to the set
        const O = OPENING, at = F ? (F.open ?? 0) : -1, played = (k: keyof typeof O) => span(clock, O[k][0], O[k][1]);
        for (let i = 0; i < 4; i++) { answer[i] += ((hot === i ? 1 : 0) - answer[i]) * near(hot === i ? 6 : 3.5); if (answer[i] < 0.001) answer[i] = 0; }
        const swing = at >= 0 ? at : heavy(played("door")), slid = at >= 0 ? at : ease(played("slab")), rung = at >= 0 ? at : soft(1 - Math.pow(1 - played("ladder"), 1.6));
        const turned = at >= 0 ? at : ease(played("wheel"));
        const D = H.door, B = H.slab;
        const doorAt = mul(mul(move(...D.at), spin("y", (D.rot * Math.PI) / 180)), spin("y", (-(0.02 + 0.98 * swing + answer[0] * 0.13) * D.open * Math.PI) / 180));
        const wheelAt = mul(doorAt, mul(move(...D.hub), mul(spin("z", (-turned * 1.5 - answer[0] * 0.5) * Math.PI / 2), move(-D.hub[0], -D.hub[1], -D.hub[2]))));
        // the slab slides, turns a little, and tips off the lip once its middle is past the edge (films_set.py has the same few lines)
        const sx = B.x0 + (B.edge - B.out - B.x0) * slid, yaw = ((B.yaw * Math.PI) / 180) * slid * slid, sy = B.y + B.dy * slid, over = B.edge - sx;
        const tip = over > 0 ? Math.asin(Math.min(1, B.z / (over + B.half * (Math.cos(yaw) + Math.sin(yaw))))) * soft(Math.min(1, over / 0.16)) : 0;
        const slabAt = mul(mul(move(B.edge, B.z, -sy), spin("z", tip)), mul(move(sx - B.edge, 0, 0), spin("y", yaw)));
        const lift = (rung - 1) * H.ladder.drop + answer[1] * 0.07, G = H.ladder.dir;
        const ladderAt = move(G[0] * lift, G[1] * lift, G[2] * lift);
        const lamps: Vec = F?.lamps ?? [soft(Math.min(1, 0.06 + swing * 1.25)) * (0.85 + answer[0] * 0.5), soft(Math.min(1, slid * 1.15)) * (0.85 + answer[1] * 0.5), Math.min(1.25, dark * dark + answer[2] * 0.9)];

        // the screen
        if (wish >= 0 && turnAt === -1) { const f = wish; wish = -1; if (sides[front].film !== f) next(f); }
        else if (held > HOLD && turnAt === -1 && films.length > 1) next();
        let a = angle;
        if (turnAt !== -1 && turnAt !== Infinity) {
            const t = (clock - turnAt) / TURN;
            if (t >= 1) { angle += Math.PI; a = angle; sides[front].video.pause(); front = 1 - front; turnAt = -1; held = 0; live(); }
            else a = angle + Math.PI * ease(t);
        }
        for (const s of sides) {
            const v = s.video;
            if (s.has && v.readyState >= 2 && !v.paused && (s.fresh || !("requestVideoFrameCallback" in v))) {
                gl.bindTexture(gl.TEXTURE_2D, s.tex);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v);
                s.fresh = false;
            }
        }
        const face = Math.cos(a - angle), show = face >= 0 ? front : 1 - front;
        const g = tint(sides[show].film, sides[show].video.currentTime);
        const power = Math.abs(face) * (0.45 + 0.75 * dark);
        const glow: Vec = [g[0] * power, g[1] * power, g[2] * power];

        // the jet crosses behind the screen, out one side and in at the other; it dips a wing when it is touched
        const J = H.jet, way = Math.hypot(J.to[0] - J.from[0], J.to[2] - J.from[2]);
        const u = (J.start + (clock * 0.85) / way) % 1;
        const jp: Vec = [J.from[0] + (J.to[0] - J.from[0]) * u, J.from[1] + (J.to[1] - J.from[1]) * u + Math.sin(clock * 0.7) * 0.07, J.from[2] + (J.to[2] - J.from[2]) * u];
        const yawJ = 0.2, jm = mul(mul(move(...jp), mul(spin("y", yawJ), mul(spin("z", 0.08 + Math.cos(clock * 0.7) * 0.02), spin("x", -0.26 + Math.sin(clock * 0.5) * 0.06 - answer[3] * 0.42)))), mul(grow(J.scale), move(-22, 0, 0)));
        const fall = jp[1] / -SUN[1];

        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.enable(gl.DEPTH_TEST);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        gl.useProgram(SET.p);
        gl.uniformMatrix4fv(SET.u("uView"), false, view);
        ["uDay", "uNight", "uFilm", "uLamps"].forEach((n, k) => gl.uniform1i(SET.u(n), k));
        gl.uniform1f(SET.u("uDark"), dark);
        gl.uniform3f(SET.u("uGlow"), ...glow);
        gl.uniform3f(SET.u("uLit"), ...lamps);
        gl.uniform4f(SET.u("uVault"), ...H.vault); gl.uniform1f(SET.u("uCut"), H.cut);
        gl.uniform4f(SET.u("uJet"), jp[0] + SUN[0] * fall, jp[2] + SUN[2] * fall, J.scale * 46, 0);
        gl.uniform2f(SET.u("uHead"), Math.cos(yawJ), -Math.sin(yawJ));
        const light = (set: string) => {
            LIGHTS.forEach((l, k) => {
                gl.activeTexture(gl.TEXTURE0 + k);
                gl.bindTexture(gl.TEXTURE_2D, maps.get(`${layout}-${set}-${l}`) ?? maps.get(`${layout}-${set}-${l === "day" ? "night" : "day"}`) ?? null);
            });
            gl.uniform4f(SET.u("uGain"), H.gain[`${set}-day`], H.gain[`${set}-night`], H.gain[`${set}-film`], H.gain[`${set}-lamps`]);
        };
        const put3 = (part: string, model: Mat, pose = -1) => {
            const m = meshes.get(part)!;
            gl.uniformMatrix4fv(SET.u("uModel"), false, model);
            gl.uniform1f(SET.u("uPose"), pose); gl.uniform1f(SET.u("uFloor"), part === "stage" ? 1 : 0);
            gl.uniform3f(SET.u("uMin"), ...m.min); gl.uniform3f(SET.u("uSize"), ...m.size);
            gl.bindVertexArray(m.vao);
            gl.drawElements(gl.TRIANGLES, m.n, m.type, 0);
        };
        for (const part of ["stage", "letters", "props", "picture"]) { light(part); put3(part, ID); }
        light("movers");
        put3("door", doorAt, swing); put3("wheel", wheelAt, swing); put3("slab", slabAt, slid); put3("ladder", ladderAt, rung);

        // their shadows on the floor
        gl.useProgram(SHADE.p);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, maps.get(`${layout}-shade`)!);
        gl.uniformMatrix4fv(SHADE.u("uView"), false, view);
        gl.uniform1f(SHADE.u("uDark"), dark);
        gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO); gl.depthMask(false);
        gl.bindVertexArray(flat);
        ([[0, mul(move(sx, 0.004, -sy), spin("y", yaw - (B.yaw * Math.PI) / 180)), B.shade], [1, mul(doorAt, move(0, 0.004, 0)), D.shade]] as [number, Mat, Quad][]).forEach(([side, model, quad]) => {
            gl.uniformMatrix4fv(SHADE.u("uModel"), false, model); gl.uniform4f(SHADE.u("uQuad"), ...quad); gl.uniform1f(SHADE.u("uSide"), side);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        });
        gl.disable(gl.BLEND); gl.depthMask(true);

        const jet = meshes.get("jet")!;
        gl.useProgram(JET.p);
        gl.uniformMatrix4fv(JET.u("uView"), false, view); gl.uniformMatrix4fv(JET.u("uModel"), false, jm);
        gl.uniform1f(JET.u("uDark"), dark); gl.uniform1f(JET.u("uGainJ"), H.gain.jet); gl.uniform3f(JET.u("uGlow"), ...glow);
        gl.uniform3f(JET.u("uMin"), ...jet.min); gl.uniform3f(JET.u("uSize"), ...jet.size);
        gl.bindTexture(gl.TEXTURE_2D, maps.get("jet")!);
        gl.bindVertexArray(jet.vao);
        gl.drawElements(gl.TRIANGLES, jet.n, jet.type, 0);

        const S = H.screen, sm = mul(move(...S.at), spin("y", (S.rot * Math.PI) / 180 + a));
        gl.useProgram(BOX.p);
        gl.uniformMatrix4fv(BOX.u("uView"), false, view); gl.uniformMatrix4fv(BOX.u("uModel"), false, sm);
        gl.uniform1f(BOX.u("uDark"), dark);
        gl.bindVertexArray(screen);
        gl.uniform1f(BOX.u("uPic"), 0);
        gl.drawElements(gl.TRIANGLES, 30, gl.UNSIGNED_SHORT, 24);
        gl.uniform1f(BOX.u("uPic"), 1);
        sides.forEach((s, k) => {
            gl.bindTexture(gl.TEXTURE_2D, s.tex);
            gl.uniform1f(BOX.u("uWait"), s.has ? 1 : 0.05);
            gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, k * 12);
        });
        gl.bindVertexArray(null);

        // the buttons sit on the screen and on the props as they stand on the page
        const seen = (p: number[], m = view) => {
            const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
            return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * 0.5 + 0.5) * W, (0.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * 0.5) * HH];
        };
        const round = (ps: number[][], m = view) => ps.map((p) => seen(p, m)).reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [1e9, 1e9, -1e9, -1e9]);
        const r = (S.rot * Math.PI) / 180, on = (x: number, y: number) => seen([S.at[0] + Math.cos(r) * x, S.at[1] + y, S.at[2] - Math.sin(r) * x]);
        lay(button, [...on(-S.w / 2, S.h + 0.05), ...on(S.w / 2, 0.05)]);
        const all = hits++ % 6 === 0; // the props' buttons need no more; the one being touched carries its name, so it follows every frame
        ([H.hit.vault, H.hit.shaft, H.hit.picture] as Vec[][]).forEach((ps, i) => { if (all || hot === i) lay(opt.props[i], round(ps), 44); });
        if (all || hot === 3) lay(opt.props[3], round(JET_BOX, mul(view, jm)), 44);

        if (!ready) { ready = true; clock = 0; opt.onReady(); }
    };

    const layer = (l: string) => Promise.all(SETS.map((p) => loadMap(`${layout}-${p}-${l}`)));
    const start = () => { if (!raf && on && H && !dead) { last = performance.now(); raf = requestAnimationFrame(draw); sides[front].video.play().catch(() => {}); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; sides.forEach((s) => s.video.pause()); };

    const point = (e: PointerEvent) => { if (e.pointerType === "mouse") { need.x = (e.clientX / window.innerWidth - 0.5) * 2; need.y = (e.clientY / window.innerHeight - 0.5) * 2; } };
    const sized = new ResizeObserver(size);
    const lost = () => { if (!dead) { stop(); dead = true; opt.onLost(); } };
    canvas.addEventListener("webglcontextlost", lost);
    (async () => {
        try {
            // a phone holds more pixels than it needs here; the light maps are soft
            // and a plain computer screen gets a few more than it shows, for clean edges
            dpr = fixed()?.dpr ?? (layout === "tall" ? Math.min(window.devicePixelRatio || 1, 2) : Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 1.75));
            const own = opt.dark ? "night" : "day";
            const [head] = await Promise.all([loadPack(layout), loadPack("jet"), loadMap("jet"), layer(own), layer("film"), layer("lamps"), loadMap(`${layout}-shade`, false), put(0, 0)]);
            if (dead) return;
            H = head;
            glows = H.glow.map((h) => Uint8Array.from(h.match(/../g)!.map((x) => parseInt(x, 16))));
            screen = slab(H.screen.w, H.screen.h); flat = square();
            size(); watch(0); watch(1); live();
            sized.observe(canvas);
            window.addEventListener("pointermove", point, { passive: true });
            start();
        } catch {
            stop(); opt.onLost(); // the still stays: nothing on the page depends on the stage
        }
    })();

    return {
        setDark: (d) => {
            const go = () => { wantDark = d ? 1 : 0; };
            const l = d ? "night" : "day";
            if (maps.has(`${layout}-picture-${l}`)) go();
            else layer(l).then(go).catch(() => {});
        },
        run: (x) => { on = x; if (x) start(); else stop(); },
        touch: (prop, film) => { hot = prop ?? -1; if (prop !== null && film !== undefined) wish = film; else wish = -1; held = 0; },
        destroy: () => {
            dead = true; stop(); sized.disconnect(); window.removeEventListener("pointermove", point); canvas.removeEventListener("webglcontextlost", lost);
            sides.forEach((s) => { s.video.removeAttribute("src"); s.video.load(); });
            gl.getExtension("WEBGL_lose_context")?.loseContext();
        },
    };
}
