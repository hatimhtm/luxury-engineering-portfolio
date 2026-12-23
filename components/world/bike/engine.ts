/** Draws the scooter live: one mesh, nine moving groups, its shadow. It knows nothing of the page: it is told where the scooter stands and where the eye is. */
import { pretends } from "../reel";
import { BIKE_F, BIKE_V, FLOOR_F, FLOOR_V } from "./shaders";

type V3 = [number, number, number];
type Mat = Float32Array;
export type Eye = { at: V3; yaw: number; pitch: number; /** focal length, in window heights */ lens: number; /** where the middle of the lens falls in the window, 0..1 */ cx: number; cy: number };
export type Pose = { x: number; y: number; heading: number; lean: number; steer: number; pitch: number; sink: number; roll: number; stand: number; lamp: number; shade: number };
export type Bike = { resize: (w: number, h: number, dpr: number) => void; draw: (p: Pose, e: Eye) => void; clear: () => void; destroy: () => void };

const mul = (a: Mat, b: Mat): Mat => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const move = (x: number, y: number, z: number): Mat => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
/** turned by `a` about a line through `p` along `u` */
function spin(p: V3, u: V3, a: number): Mat {
    const c = Math.cos(a), s = Math.sin(a), t = 1 - c, [x, y, z] = u;
    const r = new Float32Array([t * x * x + c, t * x * y + s * z, t * x * z - s * y, 0, t * x * y - s * z, t * y * y + c, t * y * z + s * x, 0, t * x * z + s * y, t * y * z - s * x, t * z * z + c, 0, 0, 0, 0, 1]);
    for (let i = 0; i < 3; i++) r[12 + i] = p[i] - (r[i] * p[0] + r[4 + i] * p[1] + r[8 + i] * p[2]);
    return r;
}
export const WB = 1.158, WHEEL = 0.2; // metres: between the axles, and a wheel's radius
const RAKE = (25 * Math.PI) / 180, AX: V3 = [-Math.sin(RAKE), 0, Math.cos(RAKE)], HEAD: V3 = [WB - 0.03, 0, WHEEL];

/** the eye's axes: yaw 0 looks along +y (away from us), pitch down is negative */
export const axes = (e: Eye) => { const cy = Math.cos(e.yaw), sy = Math.sin(e.yaw), cp = Math.cos(e.pitch), sp = Math.sin(e.pitch); const f: V3 = [sy * cp, cy * cp, sp], r: V3 = [cy, -sy, 0], u: V3 = [-sy * sp, -cy * sp, cp]; return { f, r, u }; };
/** where a point of the world falls in the window (0..1), and how far it is */
export function look(e: Eye, w: number, h: number, p: V3) { const { f, r, u } = axes(e), d = [p[0] - e.at[0], p[1] - e.at[1], p[2] - e.at[2]], z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2], x = d[0] * r[0] + d[1] * r[1] + d[2] * r[2], y = d[0] * u[0] + d[1] * u[1] + d[2] * u[2]; return { x: e.cx * w + (e.lens * h * x) / z, y: e.cy * h - (e.lens * h * y) / z, z }; }
function lensMat(e: Eye, w: number, h: number): Mat {
    const { f, r, u } = axes(e), n = 0.05, far = 60, a = (2 * e.lens * h) / w, b = 2 * e.lens, sx = 1 - 2 * e.cx, sy = 2 * e.cy - 1;
    const view = new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, 0, 0, 0, 1]); for (let i = 0; i < 3; i++) view[12 + i] = -(view[i] * e.at[0] + view[4 + i] * e.at[1] + view[8 + i] * e.at[2]);
    return mul(new Float32Array([a, 0, 0, 0, 0, b, 0, 0, sx, sy, -(far + n) / (far - n), -1, 0, 0, (-2 * far * n) / (far - n), 0]), view);
}

/* colour (as seen), metal | rough, clear coat, gloss, two-sided */
const M: [string, number, number, number, number][] = [
    ["#eddccc", 0, 0.42, 1, 1], ["#9f9082", 0, 0.40, 0.45, 1], ["#9c8c80", 0, 0.52, 0, 0.9], ["#1b1b1d", 0, 0.42, 0.12, 1], ["#0b0b0d", 0, 0.12, 0.9, 1], ["#e9e7e3", 1, 0.07, 0, 1], ["#c9c6c0", 1, 0.30, 0, 1], ["#242425", 0, 0.70, 0, 0.7],
    ["#b9b7b3", 1, 0.30, 0, 1], ["#f8e8dc", 0, 0.40, 1, 1], ["#ffffff", 0, 0.02, 0, 1], ["#ffffff", 0, 0.02, 0, 1], ["#fff6e4", 0, 0.3, 0, 1], ["#8e1016", 0, 0.12, 1, 1], ["#d9770e", 0, 0.14, 1, 1], ["#1a1a1c", 0, 0.66, 0, 0.8], ["#dfe6ea", 1, 0.02, 0, 1], ["#cdbdae", 0, 0.40, 0.85, 1], ["#a9a49a", 1, 0.14, 0, 1], ["#a00a28", 0, 0.4, 1, 1], ["#a39c93", 1, 0.24, 0, 1],
];
const linear = (hex: string) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

/** lets the page draw a frame before the next piece of work: the scooter is made ready while the reader is still scrolling */
const breath = () => new Promise<void>((r) => setTimeout(r, 0));

async function unpack(url: string) {
    const res = await fetch(url); if (!res.ok || !res.body) throw new Error(`mesh ${res.status}`);
    const buf = await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); await breath(); const dv = new DataView(buf), n = dv.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as { v: number; i: number; runs: [number, number][]; c: V3; s: number };
    let at = 4 + n;
    const words = (count: number) => { const lo = new Uint8Array(buf, at, count), hi = new Uint8Array(buf, at + count, count), o = new Int16Array(count); for (let i = 0; i < count; i++) o[i] = lo[i] | (hi[i] << 8); at += count * 2; return o; };
    const bytes = (count: number) => { const o = new Int8Array(buf, at, count); at += count; return o; };
    const back = <T extends Int16Array<ArrayBuffer> | Int8Array<ArrayBuffer> | Uint8Array<ArrayBuffer>>(d: Int16Array | Int8Array, k: number, o: T) => { const N = d.length / k; for (let c = 0; c < k; c++) { let s = 0; for (let i = 0; i < N; i++) { s += d[c * N + i]; o[i * k + c] = s; } } return o; };
    const pad = new Int16Array(head.v * 4), w3 = words(head.v * 3); await breath(); const p3 = back(w3, 3, new Int16Array(head.v * 3)); await breath(); for (let i = 0; i < head.v; i++) { pad[i * 4] = p3[i * 3]; pad[i * 4 + 1] = p3[i * 3 + 1]; pad[i * 4 + 2] = p3[i * 3 + 2]; }
    await breath(); const nor = back(words(head.v * 2), 2, new Int16Array(head.v * 2)); await breath(); const di = words(head.i); await breath(); const idx = new Uint16Array(head.i); let s = 0; for (let i = 0; i < head.i; i++) { s += di[i]; idx[i] = s; }
    await breath(); const bent = back(bytes(head.v * 2), 2, new Int8Array(head.v * 2)); await breath(); const ao = back(bytes(head.v), 1, new Uint8Array(head.v)), mat = new Uint8Array(buf, at, head.v);
    return { head, pad, nor, idx, bent, ao, mat };
}

export async function createBike(cv: HTMLCanvasElement, files: { mesh: string; ground: string }): Promise<Bike | null> {
    const gl = cv.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, depth: true, powerPreference: "high-performance" }); if (!gl || pretends(gl)) return null;
    const [mesh, pic] = await Promise.all([unpack(files.mesh), fetch(files.ground).then((r) => r.blob()).then((b) => createImageBitmap(b))]);
    if (gl.isContextLost()) return null;
    const make = (v: string, f: string) => { const p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const h = gl.createShader(t)!; gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); } gl.linkProgram(p); return p; };
    const bike = make(BIKE_V, BIKE_F), floor = make(FLOOR_V, FLOOR_F), wait = gl.getExtension("KHR_parallel_shader_compile");
    if (wait) for (let i = 0; i < 200 && !(gl.getProgramParameter(bike, wait.COMPLETION_STATUS_KHR) && gl.getProgramParameter(floor, wait.COMPLETION_STATUS_KHR)); i++) await new Promise((r) => setTimeout(r, 16));
    for (const p of [bike, floor]) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || gl.getAttachedShaders(p)!.map((s) => gl.getShaderInfoLog(s)).join("\n") || "link");
    const U = (p: WebGLProgram) => { const c = new Map<string, WebGLUniformLocation | null>(); return (n: string) => { if (!c.has(n)) c.set(n, gl.getUniformLocation(p, n)); return c.get(n)!; }; }, ub = U(bike), uf = U(floor);

    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const put = (loc: number, data: BufferSource, size: number, type: number, norm: boolean, stride = 0) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, type, norm, stride, 0); };
    put(0, mesh.pad, 3, gl.SHORT, true, 8); await breath(); put(1, mesh.nor, 2, gl.SHORT, true); await breath(); put(2, mesh.bent, 2, gl.BYTE, true); put(3, mesh.ao, 1, gl.UNSIGNED_BYTE, true); put(4, mesh.mat, 1, gl.UNSIGNED_BYTE, false);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW); await breath();
    const quad = gl.createVertexArray(); gl.bindVertexArray(quad); put(0, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2, gl.FLOAT, false); gl.bindVertexArray(null);
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, pic); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.useProgram(bike); gl.uniform4fv(ub("uCol"), M.flatMap(([c, m]) => [...linear(c), m])); gl.uniform4fv(ub("uFin"), M.flatMap(([, , r, k, s]) => [r, k, s, 1])); gl.uniform4f(ub("uBox"), ...mesh.head.c, mesh.head.s); gl.uniform2f(ub("uAxle"), WB, 0);
    gl.useProgram(floor); gl.uniform4f(uf("uRect"), -0.75, -0.95, 1.95, 0.95); gl.uniform3f(uf("uInk"), 0.165, 0.095, 0.055); gl.uniform1i(uf("uTex"), 0);
    gl.enable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 0);
    let W = 1, H = 1, drawn = false;

    return {
        resize(w, h, dpr) { W = w; H = h; const a = Math.round(w * dpr), b = Math.round(h * dpr); if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; } },
        clear() { if (!drawn) return; drawn = false; gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); },
        draw(p, e) {
            drawn = true; const eye = lensMat(e, W, H), stand = mul(move(p.x, p.y, Math.abs(Math.sin(p.lean)) * 0.012), spin([0, 0, 0], [0, 0, 1], p.heading)), flat = mul(move(p.x, p.y, 0), spin([0, 0, 0], [0, 0, 1], p.heading)), world = mul(stand, spin([0, 0, 0], [1, 0, 0], -p.lean));
            const body = mul(mul(world, move(0, 0, -p.sink)), spin([0.35, 0, 0.3], [0, 1, 0], p.pitch)), turn = spin(HEAD, AX, p.steer), fork = mul(world, turn), arm = mul(world, spin([0.4, 0, 0.27], [0, 1, 0], -p.sink * 0.5));
            const parts = [body, mul(body, turn), fork, mul(fork, spin([WB, 0, WHEEL], [0, 1, 0], p.roll)), mul(world, spin([0, 0, WHEEL], [0, 1, 0], p.roll)), arm, mul(body, spin([0.405, 0.115, 0.19], [0, 1, 0], (1 - p.stand) * 1.28)), body, mul(body, turn)];
            gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
            // the shadow first: everything else stands on it
            gl.useProgram(floor); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(quad); gl.uniformMatrix4fv(uf("uEye"), false, eye); gl.uniformMatrix4fv(uf("uPart"), false, flat);
            const side = Math.atan2(-0.58, -0.5) - p.heading; gl.uniform1f(uf("uTurn"), ((side / (2 * Math.PI)) % 1 + 1) * 16); gl.uniform1f(uf("uDark"), p.shade); gl.uniform2f(uf("uSlide"), 0, Math.sin(p.lean) * -0.10); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            gl.enable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.useProgram(bike); gl.bindVertexArray(vao); gl.uniformMatrix4fv(ub("uEye"), false, eye); gl.uniform3f(ub("uCam"), ...e.at); gl.uniformMatrix3fv(ub("uRoom"), false, [1, 0, 0, 0, 1, 0, 0, 0, 1]); gl.uniform1f(ub("uLamp"), p.lamp);
            const one = (g: number) => { const [from, count] = mesh.head.runs[g]; if (!count) return; gl.uniformMatrix4fv(ub("uPart"), false, parts[g]); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, from * 2); };
            for (const g of [0, 1, 2, 5, 3, 4, 6]) one(g);
            gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); one(7); one(8); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
        },
        destroy() { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
    };
}
