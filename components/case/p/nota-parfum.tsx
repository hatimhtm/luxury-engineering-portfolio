"use client";
import { pacer } from "@/components/world/pacer";
import { useEffect, useRef } from "react";
import { clamp } from "@/components/world/story";
import type { Life, Set, Tick } from "../kit";
import { sized, travel } from "../kit";
import { plain as noGl, sharp } from "../film";
import { Bottle } from "./nota-flat";

/** at: how long it has been on the skin, 0 (now) to 1 (tomorrow). puffs: how often the bottle was pressed */
type S = { at: number; puffs: number; mine: boolean };
const step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const TIMES = [{ when: "First minutes", what: "Mandarin and lemon", say: "Bright, and quickly gone." }, { when: "The hours after", what: "Jasmine and violet", say: "The heart of it." }, { when: "Tomorrow, on a scarf", what: "Vanilla and amber", say: "What stays." }];
const near = (at: number) => (at < 0.3 ? 0 : at < 0.72 ? 1 : 2);
/** the air of the page and the colour in the bottle, for each part of the scent */
const AIR = [[[0.995, 0.93, 0.5], [0.99, 0.78, 0.42]], [[0.985, 0.88, 0.87], [0.93, 0.80, 0.95]], [[0.97, 0.76, 0.48], [0.83, 0.47, 0.24]]], JUICE = [[1, 0.74, 0.14], [0.97, 0.62, 0.56], [0.86, 0.33, 0.05]];
/** everything that floats. n: which note (0 lemon, 1 mandarin, 2 jasmine, 3 violet, 4 vanilla, 5 amber). x, y: parts of the window from its middle, for computer and phone. z: below 0 stands behind the glass */
const BITS = [
    { n: 0, x: -0.36, y: -0.2, px: -0.36, py: 0.05, z: -0.5, s: 0.2 }, { n: 1, x: 0.37, y: -0.24, px: 0.37, py: -0.02, z: -0.35, s: 0.24 }, { n: 1, x: -0.13, y: 0.2, px: -0.26, py: 0.25, z: -0.25, s: 0.19 }, { n: 0, x: 0.15, y: 0.02, px: 0.24, py: 0.19, z: -0.3, s: 0.17 }, { n: 0, x: 0.42, y: 0.32, px: 0.42, py: 0.35, z: 0.8, s: 0.3 }, { n: 1, x: -0.46, y: 0.12, px: -0.45, py: 0.36, z: 0.7, s: 0.27 },
    { n: 2, x: -0.35, y: -0.23, px: -0.35, py: 0.04, z: -0.4, s: 0.23 }, { n: 3, x: 0.34, y: -0.27, px: 0.35, py: -0.03, z: -0.45, s: 0.19 }, { n: 2, x: 0.14, y: 0.06, px: 0.25, py: 0.2, z: -0.25, s: 0.19 }, { n: 3, x: -0.13, y: 0.19, px: -0.27, py: 0.24, z: -0.3, s: 0.16 }, { n: 2, x: 0.43, y: 0.28, px: 0.41, py: 0.36, z: 0.8, s: 0.32 }, { n: 3, x: -0.45, y: 0.16, px: -0.44, py: 0.35, z: 0.65, s: 0.24 }, { n: 2, x: -0.1, y: 0.36, px: 0.06, py: 0.455, z: 0.4, s: 0.15 },
    { n: 4, x: -0.35, y: -0.2, px: -0.34, py: 0.05, z: -0.4, s: 0.28 }, { n: 5, x: 0.35, y: -0.24, px: 0.36, py: -0.01, z: -0.45, s: 0.2 }, { n: 5, x: -0.13, y: 0.18, px: -0.26, py: 0.24, z: -0.3, s: 0.16 }, { n: 4, x: 0.15, y: 0.05, px: 0.24, py: 0.18, z: -0.3, s: 0.22 }, { n: 4, x: 0.44, y: 0.26, px: 0.42, py: 0.36, z: 0.8, s: 0.36 }, { n: 5, x: -0.45, y: 0.18, px: -0.43, py: 0.35, z: 0.7, s: 0.24 },
];
const H = "#version 300 es\nprecision highp float;\n", QV = `${H}in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
const AIR_F = `${H}out vec4 o; uniform vec2 uRes; uniform vec3 uA,uB; uniform vec2 uSun; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ vec2 u=gl_FragCoord.xy/uRes; u.y=1.-u.y; vec2 d=(u-uSun)*vec2(uRes.x/uRes.y,1.); vec3 c=mix(uA,uB,smoothstep(.0,1.,u.y*.8+u.x*.25)); c+=(1.-c)*.62*exp(-dot(d,d)*3.2); o=vec4(c+(h(gl_FragCoord.xy)-.5)/200.,1.); }`;
const SP_V = `${H}in vec2 p; uniform vec2 uRes; uniform vec4 uAt, uUv; uniform vec2 uSpin; out vec2 vP, vU; void main(){ vP=p; vU=mix(uUv.xy,uUv.zw,p*vec2(.5,.5)+.5); vec2 q=vec2(p.x*uSpin.x-p.y*uSpin.y,p.x*uSpin.y+p.y*uSpin.x); vec2 a=uAt.xy+q*uAt.zw; gl_Position=vec4(a.x/uRes.x*2.-1.,1.-a.y/uRes.y*2.,0.,1.); }`;
const SP_F = `${H}in vec2 vP, vU; out vec4 o; uniform sampler2D uT; uniform float uFade, uSoft, uKind; uniform vec3 uInk;
void main(){ if(uKind>1.5){ float r=length(vP); o=vec4(uInk,1.)*(1.-smoothstep(0.,1.,r))*(1.-r*.5)*uFade; return; } vec4 c=uSoft>.01?(textureLod(uT,vU,uSoft)*.4+textureLod(uT,vU+vec2(.004,.003),uSoft)*.3+textureLod(uT,vU-vec2(.004,.003),uSoft)*.3):texture(uT,vU,-.4); o=uKind>.5?vec4(uInk,1.)*c.a*uFade:c*uFade; }`;
const GL_F = `${H}in vec2 vP, vU; out vec4 o; uniform sampler2D uBack, uBend, uLight, uJuice; uniform vec2 uRes, uBox; uniform vec3 uCol; uniform float uLiq, uFade, uWide; uniform vec4 uAt;
vec3 L(vec3 c){ return pow(max(c,0.),vec3(2.2)); }
vec3 seen(vec2 u, vec2 p){ vec4 m=textureLod(uBend,u,0.); vec2 d=m.xy; float j=uLiq>.5?texture(uJuice,u).r:0.; vec2 a=uAt.xy+p*uAt.zw, q=a+d*uBox, k=d*uBox*.012, f=vec2(1,-1), z=vec2(0,1);
  vec3 b=vec3(L(textureLod(uBack,(q-k)/uRes*f+z,0.).rgb).r,L(textureLod(uBack,q/uRes*f+z,0.).rgb).g,L(textureLod(uBack,(q+k)/uRes*f+z,0.).rgb).b);
  return pow(b*m.z*mix(vec3(1.),uCol,j*.94)+L(textureLod(uLight,u,0.).rgb)*1.12,vec3(1./2.2)); }
/* cut glass turns from one picture to another inside a single pixel: each pixel looks through it several times */
void main(){ vec2 ux=dFdx(vU), uy=dFdy(vU), px=dFdx(vP), py=dFdy(vP); vec3 c=vec3(0); const vec2 T[8]=vec2[8](vec2(.13,-.62),vec2(-.62,-.38),vec2(.70,-.13),vec2(-.20,.20),vec2(.38,.45),vec2(-.70,.38),vec2(-.13,-.20),vec2(.05,.78)); for(int i=0;i<8;i++){ vec2 t=T[i]*uWide; c+=min(seen(vU+ux*t.x+uy*t.y,vP+px*t.x+py*t.y),1.); } o=vec4(c/8.,1.)*uFade; }`;

function World({ s, tick }: { s: S; tick: Tick }) {
    const room = useRef<HTMLDivElement>(null), now = useRef(s), wake = useRef(() => {}); now.current = s;
    useEffect(() => { wake.current(); }, [s]);
    useEffect(() => {
        const el = room.current!, page = el.closest<HTMLElement>(".case")!, stage = page.querySelector<HTMLElement>(".case-stage")!, lead = page.querySelector<HTMLElement>(".case-lead")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, tall = matchMedia("(max-width: 959.98px)").matches, cv = document.createElement("canvas"); cv.className = "np-air"; el.appendChild(cv);
        const G = cv.getContext("webgl2", { antialias: false, alpha: true }); const pl = noGl(cv, G), flat = pl && new Bottle(), gl = pl ? pl.gl : G!; if (pl && flat) flat.c = pl.c;
        const prog = (v: string, f: string) => { const p = gl.createProgram()!; for (const [k, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const x = gl.createShader(k)!; gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); const u: Record<string, WebGLUniformLocation> = {}; for (let i = 0; i < (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0); i++) { const n = gl.getActiveUniform(p, i)!.name; u[n] = gl.getUniformLocation(p, n)!; } return { p, u }; };
        const Air = prog(QV, AIR_F), Sp = prog(SP_V, SP_F), Gl = prog(SP_V, GL_F); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        const tex = (mips: boolean) => { const x = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, x); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); return x; };
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        const T = { notes: tex(true), body: tex(false), bodyL: tex(true), juice: tex(false), cap: tex(false), capL: tex(true), name: tex(true), back: tex(false) }, fb = gl.createFramebuffer(); let ready = 0, dead = false, seen = true, raf = 0, last = 0, t = 0, inn = 0, at = 0, lift = 0, spray = 9, puffs = now.current.puffs, W = 0, Hh = 0, nameW = 1, nameKey = ""; const Fr = { a: 0, q: 0, w: 1, h: 1 };
        const puff = Array.from({ length: 118 }, (_, i) => { const r = (n: number) => { const x = Math.sin(i * 91.7 + n * 37.3) * 43758.5; return x - Math.floor(x); }; return { a: (r(1) + r(5) - 1) * 0.62 - 0.1, v: 0.08 + r(2) * 1.05, d: r(3) * 0.34, s: 0.4 + r(4), wet: i > 57 }; });
        /** the bend is kept in 8 bits: smooth the small stairs out again, but never across the edge of a facet */
        const bend = (img: HTMLImageElement, x: WebGLTexture) => { if (flat) return; const w = img.naturalWidth, h = img.naturalHeight, c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, w, h).data, o = new Float32Array(w * h * 4); for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const k = (y * w + i) * 4; for (let ch = 0; ch < 2; ch++) { const v = d[k + ch]; let m = 0, n = 0; if (v !== 128 && v !== 127) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const X = Math.min(w - 1, Math.max(0, i + a)), Y = Math.min(h - 1, Math.max(0, y + b)), q = d[(Y * w + X) * 4 + ch]; if (Math.abs(q - v) < 3.5) { m += q; n++; } } o[k + ch] = n ? (m / n / 255 - 0.5) * 1.2 : 0; } o[k + 2] = d[k + 2] / 255; o[k + 3] = 1; } gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, o); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); };
        const load = (f: string, x: WebGLTexture, how: (i: HTMLImageElement, x: WebGLTexture) => void) => { const m = new Image(); m.decoding = "async"; m.onload = () => { if (dead) return; flat?.put(f, m); how(m, x); ready++; go(); }; m.src = `/world/case/np-${f}.webp`; }, plain = (mips: boolean) => (i: HTMLImageElement, x: WebGLTexture) => { gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); if (mips) gl.generateMipmap(gl.TEXTURE_2D); };
        load("notes", T.notes, plain(true)); load("body-bend", T.body, bend); load("body-light", T.bodyL, plain(true)); load("juice", T.juice, plain(false)); load("cap-bend", T.cap, bend); load("cap-light", T.capL, plain(true)); const NEED = 7;
        const face = `${getComputedStyle(page).getPropertyValue("--font-clash").trim() || "sans-serif"}, sans-serif`; document.fonts.load(`700 40px ${face}`, "Nota").then(() => { ready++; go(); }, () => { ready++; go(); });
        const title = (px: number) => { const c = document.createElement("canvas"), g = c.getContext("2d")!, s = Math.min(720, px); g.font = `700 ${s}px ${face}`; const w = g.measureText("Nota").width; c.width = Math.ceil(w * 1.02 + s * 0.1); c.height = Math.ceil(s * 0.98); const k = c.getContext("2d")!; k.font = `700 ${s}px ${face}`; k.fillStyle = "#fff"; (k as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${-s * 0.025}px`; k.textBaseline = "alphabetic"; k.fillText("Nota", s * 0.06, s * 0.82); nameW = c.width / c.height; flat?.word(c); gl.bindTexture(gl.TEXTURE_2D, T.name); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); };
        const unit = (i: number, x: WebGLTexture) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); };
        const sprite = (x: number, y: number, w: number, h: number, spin: number, uv: number[], kind: number, fade: number, softy = 0, ink = [0, 0, 0]) => { if (flat) { flat.sprite(x, y, w, h, spin, uv, kind, fade, softy, ink); return; } const u = Sp.u; gl.uniform4f(u.uAt, x, y, w / 2, h / 2); gl.uniform4f(u.uUv, uv[0], uv[1], uv[2], uv[3]); gl.uniform2f(u.uSpin, Math.cos(spin), Math.sin(spin)); gl.uniform1f(u.uKind, kind); gl.uniform1f(u.uFade, fade); gl.uniform1f(u.uSoft, softy); gl.uniform3f(u.uInk, ink[0], ink[1], ink[2]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
        const pace = pacer(); const draw = (n: number) => {
            raf = 0; const dt = last ? Math.min(0.05, (n - last) / 1000) : 1 / 60; last = n; if (!calm) t += dt; const st = now.current, { a, q, w, h } = Fr, all = ready >= NEED; if (all) inn = calm ? 1 : Math.min(1, inn + dt / 1.5);
            if (st.puffs !== puffs) { puffs = st.puffs; spray = calm ? 9 : 0; } spray += dt; const gone = q * travel(page), story = step(h * 0.1, h * 0.85, gone), k = step(0.08, 0.72, a), want = mix(st.at, q, story); at += (want - at) * (calm ? 1 : 1 - Math.exp(-4.2 * dt)); const off = st.puffs > 0 ? 1 : 0; lift += (off - lift) * (calm ? 1 : 1 - Math.exp(-3.4 * dt));
            const dpr = pl ? sharp(w, h, 1.2e6) : pace(w, Math.min(window.devicePixelRatio || 1, tall ? 1.75 : 1.5)), PW = Math.round(w * dpr), PH = Math.round(h * dpr); if (PW !== W || PH !== Hh) { W = cv.width = PW; Hh = cv.height = PH; gl.bindTexture(gl.TEXTURE_2D, T.back); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, Hh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.back, 0); gl.viewport(0, 0, W, Hh); }
            const fs = tall ? w * 0.4 : Math.min(w * 0.35, h * 0.58), nk = `${Math.round(fs * dpr)}`; if (all && nk !== nameKey) { nameKey = nk; title(fs * dpr); }
            // which part of the scent is out, and how much
            const P = [1 - step(0.2, 0.42, at), step(0.2, 0.42, at) * (1 - step(0.62, 0.86, at)), step(0.62, 0.86, at)], mixed = (L: number[][]) => [0, 1, 2].map((c) => L[0][c] * P[0] + L[1][c] * P[1] + L[2][c] * P[2]);
            const A = mixed(AIR.map((x) => x[0])), B = mixed(AIR.map((x) => x[1])), C = mixed(JUICE); page.style.setProperty("--juice", `rgb(${C.map((v) => Math.round(v * 255)).join()})`);
            if (pl && flat) { pl.size(w, h, dpr); flat.air(w, h, A, B, tall ? 0.5 : mix(0.5, 0.7, k), tall ? 0.36 : 0.4); }
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.disable(gl.BLEND); gl.useProgram(Air.p); gl.uniform2f(Air.u.uRes, W, Hh); gl.uniform3fv(Air.u.uA, A); gl.uniform3fv(Air.u.uB, B); gl.uniform2f(Air.u.uSun, tall ? 0.5 : mix(0.5, 0.7, k), tall ? 0.36 : 0.4); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
            // the bottle: its height, and where its middle stands
            const bh = tall ? mix(h * 0.53, h * 0.43, k) : mix(Math.min(h * 0.6, w * 0.42), Math.min(h * 0.72, w * 0.46), k), bw = (bh * 1080) / 1500, sway = calm ? 0 : Math.sin(t * 0.7) * 0.004 * h, rise = -((1 - inn) ** 3), bx = tall ? w * (0.5 - 0.075 * lift * k) : mix(w * 0.5, w * 0.715, k), by = (tall ? mix(h * 0.645, h * 0.385, k) : mix(h * 0.7, h * 0.60, k)) - rise * h * 0.22 + sway - gone * 1.02;
            const show = all ? step(0, 0.7, inn) : 0; { const z = page.style, px = (v: number) => `${v.toFixed(1)}px`; z.setProperty("--bx", px(bx - bw * 0.36)); z.setProperty("--by", px(by + gone * 1.02 - sway - bh * 0.56)); z.setProperty("--bw", px(bw * 0.72)); z.setProperty("--bh", px(bh * 1.02)); }
            gl.useProgram(Sp.p); gl.uniform2f(Sp.u.uRes, w, h); gl.uniform1i(Sp.u.uT, 0); unit(0, T.name);
            if (all) { const nw = fs * 0.98 * nameW, y0 = h * (h < 760 ? 0.345 : 0.318), /* on a short phone the name starts under the intro line */ ny = (tall ? Math.max(y0, sized(lead).top + sized(lead).high + 12 + fs * 0.345) : h * 0.385) - k * h * (tall ? 0.16 : 0.1), out = 1 - step(0.3, 0.6, a); if (out > 0) sprite(w / 2 + (tall ? 0 : k * w * 0.05), ny, nw, fs * 0.98, 0, [0, 0, 1, 1], 1, show * out, 0, [0.16, 0.075, 0.03]); }
            unit(0, T.notes); const bit = (b: (typeof BITS)[number], i: number) => {
                const part = b.n >> 1, p = P[part], burst = step(0.05, 1.5, spray + (puffs ? 0 : 9)); if (p < 0.01) return; const front = b.z > 0, X = tall ? b.px : b.x, Y = tall ? b.py : b.y; let cx = w * (0.5 + X), cy = h * (0.5 + Y);
                if (!tall) { if (X < -0.2) { cx = mix(cx, w * 0.5, k); cy = mix(cy, -h * 0.22, k); } else cx += k * w * (X > 0.3 ? 0.03 : 0.215); } else cy -= k * h * (front ? 0.325 : 0.27); if (front && X > 0.3) cy -= lift * k * h * (tall ? 0.2 : 0.33); /* room for the cap, once it is off */
                if (story > 0) { const sx = i % 2 ? 1.0 : -0.045, drift = ((i * 0.37 + q * (front ? 2.6 : 1.7)) % 1.0); const swap = step(0.46, 0.54, story); cx = mix(cx, w * (tall ? (i % 2 ? 1.06 : -0.06) : sx), swap); cy = mix(cy - gone, h * (1.12 - drift * 1.24), swap); } else cy -= gone;
                const from = [bx, by - bh * 0.3], out = burst * step(0, 0.55, p); cx = mix(from[0], cx, 1 - (1 - out) ** 2); cy = mix(from[1], cy, 1 - (1 - out) ** 2) + (calm ? 0 : Math.sin(t * 0.55 + i * 1.9) * h * 0.012) - (front ? 1.35 : 0.75) * a * h * 0.05;
                const size = b.s * (tall ? h * 0.62 : Math.min(h, w * 0.62)) * (0.35 + 0.65 * out) * (front ? (tall ? mix(1.12, 0.72, k) : 1.12) : 0.92) * (story > 0 && tall ? mix(1, 0.6, story) : mix(1, 0.85, story)), c = b.n * 2 + (i % 2), u = (c % 4) / 4, v = Math.floor(c / 4) / 3; sprite(cx, cy, size, size, (i * 1.7) % 6.28 + (calm ? 0 : t * (i % 2 ? 0.05 : -0.065)) + q * 3 * (i % 2 ? 1 : -1), [u, v, u + 0.25, v + 1 / 3], 0, show * p * (tall ? mix(1, 0.8, story) : 1) * step(0.25, 0.5, Math.abs(story - 0.5)), front ? 2.1 + b.z : Math.max(0, -b.z * 3.2 - 1) * 1.1);
            };
            if (all) BITS.forEach((b, i) => { if (b.z < 0) bit(b, i); });
            // a soft shadow under the bottle, with the light that went through it
            if (all && story < 1) { sprite(bx, by + bh * 0.435, bw * 1.35, bh * 0.085, 0, [0, 0, 1, 1], 2, 0.42 * show, 0, B.map((v, i) => v * [0.45, 0.32, 0.28][i])); sprite(bx + bw * 0.12, by + bh * 0.445, bw * 0.8, bh * 0.04, 0, [0, 0, 1, 1], 2, 0.8 * show, 0, C); }
            gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null); gl.blitFramebuffer(0, 0, W, Hh, 0, 0, W, Hh, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            if (all && by - bh * 0.6 < h && by + bh * 0.6 > 0) {
                const glass = (x: number, y: number, gw: number, gh: number, spin: number, m: WebGLTexture, l: WebGLTexture, liq: number) => { if (flat) { flat.glass(liq ? "body" : "cap", x, y, gw, gh, C, show); return; } const u = Gl.u; gl.useProgram(Gl.p); gl.uniform2f(u.uRes, w, h); gl.uniform1i(u.uBack, 0); gl.uniform1i(u.uBend, 1); gl.uniform1i(u.uLight, 2); gl.uniform1i(u.uJuice, 3); unit(0, T.back); unit(1, m); unit(2, l); unit(3, T.juice); gl.uniform4f(u.uAt, x, y, gw / 2, gh / 2); gl.uniform4f(u.uUv, 0, 0, 1, 1); gl.uniform2f(u.uSpin, Math.cos(spin), Math.sin(spin)); gl.uniform2f(u.uBox, gw, gh); gl.uniform3fv(u.uCol, C); gl.uniform1f(u.uLiq, liq); gl.uniform1f(u.uFade, show); gl.uniform1f(u.uWide, 1.2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
                glass(bx, by, bw, bh, 0, T.body, T.bodyL, 1);
                const ch = (bh * 0.8) / 1.86, e = lift, seat = by + bh * ((1.73 - 1.385 - 0.255) / 1.86 - 0.5), cx = bx + e * bw * (tall ? 0.6 : 0.72), cy = seat - Math.sin(Math.min(1, e) * Math.PI) * bh * 0.2 + e * (by + bh * 0.43 - ch * 0.38 - seat); 
                gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); unit(0, T.back); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, W, Hh); glass(cx, cy, ch, ch, 0, T.cap, T.capL, 0);
            }
            flat?.front(); gl.useProgram(Sp.p); gl.uniform1i(Sp.u.uT, 0); unit(0, T.notes);
            if (spray < 3.2 && all) { const X = bx, Y = by + bh * ((1.73 - 1.555) / 1.86 - 0.5); for (const p of puff) { const e = spray - p.d; if (e <= 0) continue; const far = 1 - Math.exp(-e * (3.4 - p.v)), L = bh * 0.86 * p.v * far, ang = p.a * (0.35 + 0.65 * p.v), px = X - Math.cos(ang) * L * (tall ? 0.62 : 1), py = Y + Math.sin(ang) * L * 0.8 + bh * 0.05 * e * (p.wet ? 1.2 : -0.4) * p.v; if (p.wet) { const r = h * 0.0016 * (0.7 + p.s); sprite(px, py, r * 2, r * 2, 0, [0, 0, 1, 1], 2, 1.5 * (1 - step(0.35, 1.5, e)), 0, [1, 0.99, 0.96]); } else { const r = bh * (0.012 + 0.13 * p.s * p.v * far + 0.03 * e * p.v); sprite(px, py, r * 2.4, r * 2, -ang, [0, 0, 1, 1], 2, 0.2 * (1 - step(0.25, 2.6, e)), 0, [1, 0.985, 0.95]); } } }
            if (all) BITS.forEach((b, i) => { if (b.z > 0) bit(b, i); });
            if (!calm || inn < 1) go();
        };
        const go = () => { if (!raf && seen && !dead) raf = requestAnimationFrame(draw); }; wake.current = go;
        const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = 0; go(); } else { cancelAnimationFrame(raf); raf = 0; } }); io.observe(el);
        const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); Object.assign(Fr, { a, q, w: f.w, h: f.h }); go(); };
        return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); tick.current = was; wake.current = () => {}; gl.getExtension("WEBGL_lose_context")?.loseContext?.(); pl?.off(); cv.remove(); };
    }, [tick]);
    return <div ref={room} className="np-room" />;
}

const clock = { id: 0 };
/** one press: the mist, and then a day goes by in nine seconds */
function spray(set: Set<S>) { cancelAnimationFrame(clock.id); set((o) => ({ at: 0, puffs: o.puffs + 1, mine: false })); if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; const t0 = performance.now(), go = (n: number) => { const e = (n - t0) / 1000 - 2.6; if (e > 0) set((o) => ({ ...o, at: Math.min(1, e / 9) })); if (e < 9) clock.id = requestAnimationFrame(go); }; clock.id = requestAnimationFrame(go); }
const Open = ({ set }: { set: Set<S> }) => <button type="button" className="np-press" onClick={() => spray(set)} aria-label="Press the bottle" />;

function Try({ s, set }: { s: S; set: Set<S> }) {
    const i = near(s.at), T = TIMES[i];
    useEffect(() => () => cancelAnimationFrame(clock.id), []);
    const press = () => spray(set);
    return (
        <div className="np-play">
            <button type="button" className="np-go" onClick={press}>{s.puffs ? "Once more" : "Press"}</button>
            <div className="np-now" aria-live="polite"><p key={i}><small>{T.when}</small><b className="display">{T.what}</b><span>{T.say}</span></p></div>
            <label className="np-time"><span>Time on the skin</span><input type="range" min={0} max={1} step={0.001} value={s.at} aria-valuetext={T.when} onChange={(e) => { cancelAnimationFrame(clock.id); const v = +e.target.value; set((o) => ({ at: v, puffs: Math.max(1, o.puffs), mine: true })); }} style={{ backgroundSize: `${s.at * 100}% 100%` }} /><i aria-hidden><em>Now</em><em>Hours</em><em>Tomorrow</em></i></label>
        </div>
    );
}
const life: Life<S> = { first: { at: 0, puffs: 0, mine: false }, World, Try, Open, shots: [{ src: "/world/case/np-home.webp", say: "Their words, set like a great perfume house." }, { src: "/world/case/np-trio.webp", say: "Three steps, and the order lands in their WhatsApp." }, { src: "/world/case/np-fes.webp", say: "Orange blossom from Fès, their city." }] };
export default life;
