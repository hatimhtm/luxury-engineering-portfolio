"use client";

import { useEffect, useRef } from "react";
import { clamp } from "@/components/world/story";
import type { Life, Set, Tick } from "../kit";
import { sized, travel } from "../kit";
import { Cloth, type Fabric, type Rail } from "./lorani-cloth";

type S = { i: number };
const mix = (a: number, b: number, t: number) => a + (b - a) * t, step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rgb = (h: string) => [1, 3, 5].map((k) => (parseInt(h.slice(k, k + 2), 16) / 255) ** 2.2);
/** four cloths of the house's own collection. sheen: how the light runs along it. thin: how much of the wall comes through. ground: the wall behind it */
const CLOTHS: { name: string; of: string; say: string; dye: string; ink: string; sheen: number; thin: number; weave: number; ground: [string, string]; f: Fabric }[] = [
    { name: "Marrakech Rose", of: "Silk", say: "Heavy and quick. The light runs down it.", dye: "#a2324e", ink: "#ffe9dc", sheen: 1, thin: 0, weave: 0.12, ground: ["#f7e6dd", "#e6c0b4"], f: { pull: 7.5, air: 1.5, stiff: 0.02, wind: 1.5, fold: 0.19 } },
    { name: "Atlas Sand", of: "Modal", say: "Soft and calm. It falls straight, and stays.", dye: "#c08d5f", ink: "#3a2111", sheen: 0.14, thin: 0, weave: 0.35, ground: ["#f3ecdf", "#dccab2"], f: { pull: 8, air: 4.2, stiff: 0.05, wind: 0.9, fold: 0.24 } },
    { name: "Atlas Twilight", of: "Silk-chiffon", say: "Almost nothing. A breath moves it.", dye: "#3a4390", ink: "#141736", sheen: 0.22, thin: 0.72, weave: 0.5, ground: ["#eef0f8", "#bcc6e4"], f: { pull: 3.6, air: 3, stiff: 0.01, wind: 2.3, fold: 0.15 } },
    { name: "Tangier Ivory", of: "Cotton", say: "Dry and crisp. It keeps its folds.", dye: "#f1e8d6", ink: "#6d3d22", sheen: 0.03, thin: 0.06, weave: 1, ground: ["#dba27d", "#b87451"], f: { pull: 6, air: 3.4, stiff: 0.42, wind: 0.8, fold: 0.33 } },
];
const LOOK = CLOTHS.map((c) => ({ dye: rgb(c.dye), ink: rgb(c.ink), g: c.ground.map(rgb) }));
const H = "#version 300 es\nprecision highp float;\n";
/* the net is coarse; here every square of it is drawn as many small ones along a smooth curve through its threads */
const CL_V = `${H}precision highp sampler2D; in vec2 p; uniform sampler2D uNet; uniform vec2 uN; uniform float uAsp, uOff; uniform vec2 uShift; out vec3 vN, vT; out vec2 vU; out float vFold, vZ, vSlip;
vec4 w(float f){ float g=1.-f; return vec4(g*g*g, 3.*f*f*f-6.*f*f+4., -3.*f*f*f+3.*f*f+3.*f+1., f*f*f)/6.; } vec4 dw(float f){ return vec4(-.5*(1.-f)*(1.-f), 1.5*f*f-2.*f, -1.5*f*f+f+.5, .5*f*f); } vec4 cw(float f){ return vec4(1.-f, 3.*f-2., 1.-3.*f, f); }
void main(){ vec2 g=p*(uN-1.), i=min(floor(g),uN-2.), f=g-i; vec4 a=w(f.x), b=w(f.y), da=dw(f.x), db=dw(f.y), ca=cw(f.x); vec3 P=vec3(0),U=vec3(0),V=vec3(0),C=vec3(0); float S=0.; ivec2 m=ivec2(uN)-1;
 for(int y=0;y<4;y++) for(int x=0;x<4;x++){ vec4 qq=texelFetch(uNet, clamp(ivec2(i)+ivec2(x-1,y-1), ivec2(0), m), 0); vec3 q=qq.xyz; S+=qq.w*a[x]*b[y]; P+=q*a[x]*b[y]; U+=q*da[x]*b[y]; V+=q*a[x]*db[y]; C+=q*ca[x]*b[y]; }
 vN=normalize(cross(U,V)); vT=normalize(U); vU=p; vSlip=S; vFold=C.z/max(dot(U,U),1e-7); vZ=P.z; float s=2.4/(2.4-P.z); vec2 c=vec2(uAsp*.5,.42); vec2 q=(P.xy-c)*s+c+uShift; gl_Position=vec4(q.x*2./uAsp-1., 1.-q.y*2., .5-P.z*.9, 1.); }`;
const CL_F = `${H}in vec3 vN, vT; in vec2 vU; in float vFold, vZ, vSlip; out vec4 o; uniform vec3 uDye, uInk; uniform float uSheen, uThin, uWeave, uShow, uFade; uniform vec2 uSize; uniform vec4 uPrint; uniform sampler2D uName;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
void main(){ vec3 N=normalize(vN); if(N.z<0.) N=-N; vec3 T=normalize(vT); vec2 m=vU*uSize; 
 vec2 th=m*430.; float far=smoothstep(.9,.35,max(fwidth(th.x),fwidth(th.y))); vec2 wv=sin(th*6.2832*.5); float slub=ns(vec2(m.x*30.,m.y*900.))*.5+ns(vec2(m.x*900.,m.y*30.))*.5; float grain=(wv.x*wv.y*.5*far+(slub-.5)*1.1)*uWeave;
 vec3 L=normalize(vec3(-.62,-.42,.66)), F=normalize(vec3(.75,.1,.5)), Hv=normalize(L+vec3(0,0,1)); float nl=dot(N,L), d=clamp(nl*.72+.28,0.,1.), fl=clamp(dot(N,F),0.,1.); float dent=clamp(vFold*.055,-1.,1.); float ao=1.-.42*smoothstep(0.,.9,dent)+.1*smoothstep(0.,.8,-dent); ao*=mix(.74,1.,smoothstep(-.09,.05,vZ));
 vec2 nu=(vU+vec2(vSlip*.8,0.)-uPrint.xy)/uPrint.zw+.5; vec4 pr=texture(uName,nu); vec3 dye=mix(uDye,uInk,pr.a*.96); 
 vec2 e=min(m,uSize-m); float hem=1.-smoothstep(.0045,.0062,min(e.x,uSize.y-m.y)); float rim=smoothstep(.0085,.0062,min(e.x,uSize.y-m.y))*(1.-hem);
 vec3 deep=dye*dye*.55+dye*.1; vec3 c=mix(deep,dye*1.12,d*ao); c+=dye*fl*.16*ao; c*=1.+grain*.16; c*=1.-rim*.3; c*=1.+hem*.05;
 float st=dot(T,Hv), along=pow(max(0.,1.-st*st),9.), sp=pow(max(dot(N,Hv),0.),26.), wide=pow(max(dot(N,Hv),0.),5.); c+=(mix(dye,vec3(1),.42)*(along*sp*1.05+wide*.15)+mix(dye,vec3(1),.18)*pow(max(dot(N,normalize(F+vec3(0,0,1))),0.),14.)*.34)*uSheen*ao;
 float al=1.; if(uThin>0.){ float face=max(abs(N.z),.16); al=1.-pow(uThin,1./face); al=mix(al,min(1.,al*1.5),hem); al=mix(al,min(1.,al+.55),pr.a); c+=dye*(1.-face)*.4*uThin; }
 c=c/(1.+max(max(c.r,c.g),c.b)*.12); c=pow(c,vec3(1./2.2)); al*=uShow; if(uFade>0.) al*=smoothstep(uFade,uFade*1.45,gl_FragCoord.y); o=vec4(c*al,al); }`;
const SH_F = `${H}in vec2 vU; out vec4 o; uniform float uA; void main(){ o=vec4(uA); }`;
const Q_V = `${H}in vec2 p; out vec2 vP; void main(){ vP=p; gl_Position=vec4(p*2.-1.,.99,1.); }`;
/* the wall: its colour, the window's light, and the soft shadow of the cloth */
const WALL_F = `${H}in vec2 vP; out vec4 o; uniform sampler2D uS; uniform vec3 uA,uB; uniform vec2 uPx; uniform float uAsp, uDark; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ vec2 u=vec2(vP.x,1.-vP.y); vec3 c=mix(uA,uB,smoothstep(.0,1.,u.y*.75+u.x*.35)); vec2 s=vP+vec2(-.022/uAsp,.03); float a=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) a+=textureLod(uS,s+vec2(x,y)*uPx*7.,2.6).r*(x==0?2.:1.)*(y==0?2.:1.); a/=16.; c*=mix(vec3(1),uB*vec3(.62,.56,.6)+.1,a*uDark); c=pow(c,vec3(1./2.2)); o=vec4(c+(h(gl_FragCoord.xy)-.5)/190.,1.); }`;

function World({ s, tick }: { s: S; tick: Tick }) {
    const room = useRef<HTMLDivElement>(null), sew = useRef<HTMLCanvasElement>(null), now = useRef(s), wake = useRef(() => {}); now.current = s;
    useEffect(() => { wake.current(); }, [s]);
    useEffect(() => {
        const el = room.current!, page = el.closest<HTMLElement>(".case")!, stage = page.querySelector<HTMLElement>(".case-stage")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, tall = matchMedia("(max-width: 959.98px)").matches, cv = document.createElement("canvas"); cv.className = "lo-air"; el.prepend(cv);
        const G = cv.getContext("webgl2", { antialias: true, alpha: false }); if (!G) { page.classList.add("is-flat"); return () => cv.remove(); } const gl = G;
        const prog = (v: string, f: string) => { const p = gl.createProgram()!; for (const [k, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const x = gl.createShader(k)!; gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); const u: Record<string, WebGLUniformLocation> = {}; for (let i = 0; i < (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0); i++) { const n = gl.getActiveUniform(p, i)!.name; u[n] = gl.getUniformLocation(p, n)!; } return { p, u }; };
        const Cl = prog(CL_V, CL_F), Sh = prog(CL_V, SH_F), Wa = prog(Q_V, WALL_F), Fr = { a: 0, q: 0, w: innerWidth, h: innerHeight };
        // the net: how many threads are followed, and how finely each square is drawn
        const NX = tall ? 46 : 92, NY = tall ? 40 : 34, FX = tall ? 3 : 3, GX = (NX - 1) * FX + 1, GY = (NY - 1) * FX + 1, grid = new Float32Array(GX * GY * 2), idx = new Uint32Array((GX - 1) * (GY - 1) * 6); for (let y = 0, k = 0; y < GY; y++) for (let x = 0; x < GX; x++) { grid[k++] = x / (GX - 1); grid[k++] = y / (GY - 1); } for (let y = 0, k = 0; y < GY - 1; y++) for (let x = 0; x < GX - 1; x++) { const a = y * GX + x; idx.set([a, a + 1, a + GX, a + 1, a + GX + 1, a + GX], k); k += 6; }
        const mesh = gl.createVertexArray(); gl.bindVertexArray(mesh); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, grid, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
        const quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        const tex = (min: number, mag: number) => { const x = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, x); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); return x; };
        const nets = [0, 1].map(() => { const x = tex(gl.NEAREST, gl.NEAREST); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, NX, NY); return x; }), name = tex(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); const dim = tex(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR), fb = gl.createFramebuffer(); let SW = 0, SH = 0;
        let kk = -1, cloth: Cloth | null = null, old: Cloth | null = null, was0 = 0, on = now.current.i, drop = 0, come = 0, seen = true, dead = false, raf = 0, last = 0, bank = 0, W = 0, HH = 0, nameW = 3, wall = [...LOOK[on].g[0], ...LOOK[on].g[1]], lastY = scrollY, asp = 0, still = 0; const hand = { x: -9, y: -9, lx: -9, ly: -9, down: false };
        const face = `${getComputedStyle(page).getPropertyValue("--font-clash").trim() || "sans-serif"}, sans-serif`;
        document.fonts.load(`700 40px ${face}`, "Lorani").catch(() => []).then(() => { if (dead) return; const c = document.createElement("canvas"), px = tall ? 340 : 640, g = c.getContext("2d")!; g.font = `700 ${px}px ${face}`; const w = g.measureText("Lorani").width; c.width = Math.ceil(w + px * 0.24); c.height = Math.ceil(px * 1.2); const k = c.getContext("2d")! as CanvasRenderingContext2D & { letterSpacing: string }; k.font = `700 ${px}px ${face}`; k.letterSpacing = `${-px * 0.02}px`; k.fillStyle = "#fff"; k.fillText("Lorani", px * 0.12, px * 0.94); nameW = c.width / c.height; gl.bindTexture(gl.TEXTURE_2D, name); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); go(); });
        // open, it covers the window; drawn aside, it hangs in folds beside the words (on a phone it is pulled up above them)
        const long = tall ? 0.775 : 0.86, size = () => (tall ? asp * 1.42 : asp * 1.2), rail = (k: number, c: number): Rail => tall ? { from: mix(-asp * 0.06, asp * 0.13, k), to: mix(asp * 1.06, asp * 0.87, k), y: mix(-0.05, Fr.h < 760 ? -0.29 : -0.215, k) - (1 - c) * 1.05 } : { from: mix(-asp * 0.03, asp * 0.6, k), to: mix(asp * 1.03, asp * 0.95, k), y: mix(Fr.h < 760 ? -0.12 : -0.09, -0.06, k) - (1 - c) * 1.15 };
        const stitch = sew.current!.getContext("2d")!; let road: { x: number; y: number }[] = [], roadH = 0;
        /** the way of the needle: down the free side of every paragraph, across in the gaps, through the pictures */
        let stop = 1e9; /* on a wide page the needle rests above the last question instead of sewing through it */
        const plan = () => { const y0 = page.getBoundingClientRect().top + scrollY, call = page.querySelector(".case-call"); stop = tall || !call ? 1e9 : call.getBoundingClientRect().top + scrollY - y0 - 118; const w = Fr.w, h = Fr.h, rows = Array.from(page.querySelectorAll<HTMLElement>(tall ? ".case-story > *, .case-call" : ".case-story > *")).map((e) => { const r = e.getBoundingClientRect(); return { top: r.top + scrollY - y0, foot: r.bottom + scrollY - y0, shots: e.classList.contains("case-shots"), right: r.left > w * 0.12 }; }), edge = tall ? 7 : Math.max(26, w * 0.05); road = tall ? [{ x: w * 0.79, y: sized(stage).high - h * 0.45 }, { x: w - edge, y: sized(stage).high - h * 0.37 }, { x: w - edge, y: sized(stage).high - h * 0.1 }] : [{ x: w * 0.62, y: sized(stage).high - h * 0.42 }]; rows.forEach((r, i) => { const x = r.shots ? (tall ? w - edge : w * 0.5) : tall ? (i % 2 ? edge : w - edge) : r.right ? edge * 1.6 : w - edge * 1.6; if (r.shots) { road.push({ x: -40, y: r.top + (r.foot - r.top) * 0.3 }, { x: w * 0.5, y: r.top + (r.foot - r.top) * 0.42 }, { x: w + 40, y: r.top + (r.foot - r.top) * 0.36 }, { x: w * 0.86, y: r.foot + h * 0.05 }); } else road.push({ x, y: r.top - h * 0.02 }, { x, y: r.foot + h * 0.02 }); }); road.push({ x: w * 0.6, y: sized(page).high - h * 0.55 }, { x: w * 0.72, y: sized(page).high + h * 0.4 }); roadH = sized(page).high; };
        const at = (y: number) => { let i = 0; while (i < road.length - 2 && road[i + 1].y < y) i++; const a = road[i], b = road[i + 1], t = clamp((y - a.y) / Math.max(1, b.y - a.y)), e = t * t * (3 - 2 * t); return a.x + (b.x - a.x) * e; };
        const thread = (gone: number) => { const c = sew.current!, d = Math.min(devicePixelRatio || 1, 2), { w, h } = Fr, pw = Math.round(w * d), ph = Math.round(h * d); if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; } stitch.setTransform(d, 0, 0, d, 0, 0); stitch.clearRect(0, 0, w, h); if (gone < h * 0.04) return; if (roadH !== sized(page).high) plan();
            const y0 = sized(stage).high - h + gone, tip = Math.min(y0 + h * 0.62, stop), from = Math.max(road[0].y, y0 - 20); if (tip <= from) return; const L = LOOK[on], hue = `rgb(${L.dye.map((v) => Math.round(Math.pow(v, 1 / 2.2) * 255 * (CLOTHS[on].of === "Cotton" ? 1 : 0.9))).join()})`, sway = (y: number) => at(y) + Math.sin(y * 0.011) * (tall ? 1.6 : 7);
            stitch.lineWidth = tall ? 2 : 2.6; stitch.lineCap = "round"; stitch.lineJoin = "round"; stitch.strokeStyle = "rgb(60 20 10 / 0.13)"; for (const [ox, oy] of [[3, 5], [0, 0]]) { if (!oy) stitch.strokeStyle = hue; stitch.beginPath(); for (let y = from; y < tip; y += 7) stitch.lineTo(sway(y) + ox, y - y0 + oy); stitch.lineTo(sway(tip) + ox, tip - y0 + oy); stitch.stroke(); }
            const x = sway(tip), ang = Math.atan2(sway(tip + 14) - sway(tip - 14), 28), n = tall ? 40 : 74; stitch.save(); stitch.translate(x, tip - y0); stitch.rotate(-ang); stitch.shadowColor = "rgb(50 20 10 / 0.3)"; stitch.shadowBlur = 5; stitch.shadowOffsetX = 4 * d; stitch.shadowOffsetY = 6 * d; const s = stitch.createLinearGradient(-3, 0, 3, 0); s.addColorStop(0, "#fffdf8"); s.addColorStop(0.45, "#c9ccd2"); s.addColorStop(1, "#6b7078"); stitch.fillStyle = s; const b = tall ? 1.6 : 2.7; stitch.beginPath(); stitch.moveTo(-b * 0.7, -4); stitch.quadraticCurveTo(0, -8, b * 0.7, -4); stitch.lineTo(b, n * 0.3); stitch.lineTo(0, n); stitch.lineTo(-b, n * 0.3); stitch.closePath(); stitch.fill(); stitch.shadowColor = "transparent"; stitch.fillStyle = hue; stitch.fillRect(-0.9, -2, 1.8, b * 3.4); stitch.restore(); };
        const draw = (n: number) => {
            raf = 0; const dt = last ? Math.min(0.05, (n - last) / 1000) : 1 / 60; last = n; const { a, q, w, h } = Fr, gone = q * travel(page), up = gone / h; if (!h) return; thread(gone);
            const wide = w / h; if (Math.abs(wide - asp) > 0.004) { asp = wide; cloth = old = null; roadH = 0; }
            // another cloth is chosen: this one lets go of the rail, and the next one is already on its way down behind it
            if (now.current.i !== on) { if (cloth && !calm) { cloth.loose = true; cloth.drop(); hand.down = false; old = cloth; was0 = on; drop = 0; } on = now.current.i; cloth = null; }
            const F = CLOTHS[on], want = step(0.04, 0.8, a); if (kk < 0 || calm) kk = want; const k = kk;
            if (!cloth) { cloth = new Cloth(NX, NY, size(), long, F.f); come = calm ? 1 : old ? -0.22 : 0; cloth.hang(rail(k, come)); if (calm) for (let i = 0; i < 90; i++) cloth.step(1 / 60, rail(k, 1), hand, 8); }
            const G2 = LOOK[on].g; const e = calm ? 1 : 1 - Math.exp(-3.2 * dt); wall = wall.map((v, i) => v + (G2[i < 3 ? 0 : 1][i % 3] - v) * e);
            const rate = up > 1.25 ? 0 : 1;
            if (rate) {
                bank = Math.min(bank + dt, 2.2 / 60); const vy = (scrollY - lastY) / h; lastY = scrollY;
                while (bank >= 1 / 60) { bank -= 1 / 60; kk += clamp((want - kk) * (1 - Math.exp(-7 / 60)), -0.03, 0.03); come += (1 - come) * (1 - Math.exp(-4.6 / 60)); if (hand.x > -5 && !hand.down) { const vx = hand.x - hand.lx, vyy = hand.y - hand.ly; if (hand.lx > -5 && (vx || vyy)) cloth.brush(hand.x, hand.y, clamp(vx, -0.06, 0.06), clamp(vyy, -0.06, 0.06), tall ? 0.1 : 0.17); } hand.lx = hand.x; hand.ly = hand.y; if (!calm || cloth.isHeld) cloth.step(1 / 60, rail(kk, come), hand, tall ? 8 : 9, clamp(vy * 26, -9, 9)); if (old) { old.step(1 / 60, rail(kk, 1), hand, tall ? 4 : 6); drop += 1 / 60; } }
                if (old && (drop > (tall ? 0.8 : 1.3) || old.lowest > 1.25)) old = null;
            }
            const dpr = Math.min(devicePixelRatio || 1, tall ? 1.75 : 1.5), PW = Math.round(w * dpr), PH = Math.round(h * dpr); if (PW !== W || PH !== HH) { W = cv.width = PW; HH = cv.height = PH; SW = Math.round(W / 5); SH = Math.round(HH / 5); gl.bindTexture(gl.TEXTURE_2D, dim); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, SW, SH, 0, gl.RED, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, dim, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
            const show = cloth && up < 1.25; gl.activeTexture(gl.TEXTURE0); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
            const hung = (show ? [old, cloth] : []).map((c, i) => { if (!c) return null; const across = c.print(); gl.bindTexture(gl.TEXTURE_2D, nets[i]); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NX, NY, gl.RGBA, gl.FLOAT, c.p); return { c, i, across, C: CLOTHS[i ? on : was0], L: LOOK[i ? on : was0] }; }).filter((x) => x !== null);
            const body = (P: { p: WebGLProgram; u: Record<string, WebGLUniformLocation> }, i: number) => { gl.useProgram(P.p); gl.bindVertexArray(mesh); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, nets[i]); gl.uniform1i(P.u.uNet, 0); gl.uniform2f(P.u.uN, NX, NY); gl.uniform1f(P.u.uAsp, asp); gl.uniform2f(P.u.uShift, 0, -up); };
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SW, SH); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); for (const x of hung) if (x.i || !tall) { body(Sh, x.i); gl.uniform1f(Sh.u.uA, 1); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, dim); gl.generateMipmap(gl.TEXTURE_2D);
            gl.viewport(0, 0, W, HH); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(Wa.p); gl.bindVertexArray(quad); gl.uniform1i(Wa.u.uS, 0); gl.uniform3f(Wa.u.uA, wall[0], wall[1], wall[2]); gl.uniform3f(Wa.u.uB, wall[3], wall[4], wall[5]); gl.uniform2f(Wa.u.uPx, 1 / SW, 1 / SH); gl.uniform1f(Wa.u.uAsp, asp); gl.uniform1f(Wa.u.uDark, CLOTHS[on].thin > 0.3 ? 0.4 : 0.85); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            for (const { i, across, C, L } of hung) { body(Cl, i); const u = Cl.u, sheer = C.thin > 0.3; gl.clear(gl.DEPTH_BUFFER_BIT); /* on a phone the falling cloth is gone before it reaches the words */ gl.uniform1f(u.uFade, tall && !i ? HH * 0.44 : 0); if (sheer || (tall && !i)) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } if (!sheer) { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); } gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, name); gl.uniform1i(u.uName, 1); gl.uniform3fv(u.uDye, L.dye); gl.uniform3fv(u.uInk, L.ink); gl.uniform1f(u.uSheen, C.sheen); gl.uniform1f(u.uThin, C.thin); gl.uniform1f(u.uWeave, C.weave); gl.uniform1f(u.uShow, 1); gl.uniform2f(u.uSize, size(), long);
                const nw = tall ? 0.84 : 0.83, tight = clamp(1.25 - across / size()), nh = (nw * across * (1 + 0.32 * tight)) / nameW / long; gl.uniform4f(u.uPrint, 0.5, tall ? 0.6 : 0.55, nw, nh); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); }
            still = wall.some((v, i) => Math.abs(v - G2[i < 3 ? 0 : 1][i % 3]) > 0.002) ? 0 : still + 1;
            if ((rate && !calm) || cloth?.isHeld || still < 3) go();
        };
        const go = () => { if (!raf && seen && !dead) raf = requestAnimationFrame(draw); }; wake.current = () => { still = 0; go(); };
        const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = 0; go(); } else { cancelAnimationFrame(raf); raf = 0; } }); io.observe(el);
        // the hand: passing over ruffles it, holding takes it along, letting go lets it fall back
        const spot = (e: PointerEvent) => { hand.x = e.clientX / Fr.h; hand.y = e.clientY / Fr.h; };
        const move = (e: PointerEvent) => { spot(e); go(); }, down = (e: PointerEvent) => { if (e.button || (e.target as HTMLElement).closest("a,button,input")) return; spot(e); hand.lx = hand.x; hand.ly = hand.y; if (cloth && !cloth.loose && cloth.grab(hand.x, hand.y, tall ? 0.075 : 0.085)) { hand.down = true; page.classList.add("is-held"); if (e.pointerType === "mouse") { e.preventDefault(); stage.setPointerCapture(e.pointerId); } } go(); };
        const up = (e: PointerEvent) => { hand.down = false; cloth?.drop(); page.classList.remove("is-held"); if (e.pointerType !== "mouse") hand.x = hand.lx = -9; go(); }, out = () => { if (!hand.down) hand.x = hand.lx = -9; };
        stage.addEventListener("pointermove", move); stage.addEventListener("pointerdown", down); stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up); stage.addEventListener("pointerleave", out);
        const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); Object.assign(Fr, { a, q, w: f.w, h: f.h }); go(); };
        return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); tick.current = was; wake.current = () => {}; stage.removeEventListener("pointermove", move); stage.removeEventListener("pointerdown", down); stage.removeEventListener("pointerup", up); stage.removeEventListener("pointercancel", up); stage.removeEventListener("pointerleave", out); gl.getExtension("WEBGL_lose_context")?.loseContext(); cv.remove(); };
    }, [tick]);
    return <div ref={room} className="lo-room"><canvas ref={sew} className="lo-air" /></div>;
}

function Try({ s, set }: { s: S; set: Set<S> }) {
    const c = CLOTHS[s.i];
    return (
        <div className="lo-play">
            <div className="lo-cloths" role="radiogroup" aria-label="The cloth">{CLOTHS.map((x, i) => <button key={x.name} type="button" role="radio" aria-checked={i === s.i} aria-label={`${x.of}, ${x.name}`} onClick={() => set(() => ({ i }))} style={{ "--dye": x.dye } as React.CSSProperties}><i className={`is-${i}`} /></button>)}</div>
            <div className="lo-now" aria-live="polite"><p key={s.i}><b className="display">{c.of}</b><span>{c.name}. {c.say}</span></p></div>
        </div>
    );
}
const Open = () => null;
const life: Life<S> = { first: { i: 0 }, World, Try, Open, shots: [{ src: "/world/case/lo-coll.webp", say: "The collection, turned by hand like pages." }, { src: "/world/case/lo-riad.webp", say: "The house, before anything to buy." }, { src: "/world/case/lo-ar.webp", say: "In Arabic the whole page turns round." }] };
export default life;
