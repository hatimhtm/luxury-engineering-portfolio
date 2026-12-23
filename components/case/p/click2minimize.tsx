"use client";

import { pacer } from "@/components/world/pacer";
import { useEffect, useRef, type CSSProperties, type PointerEvent as RP } from "react";
import { clamp } from "@/components/world/story";
import { iconAt } from "@/components/work4/Fleet";
import type { Life, Set, Tick } from "../kit";
import { travel } from "../kit";
import { plain, sharp } from "../film";
import { Desk } from "./click-flat";

const mix = (a: number, b: number, t: number) => a + (b - a) * t, step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** three of my own Mac apps, in their real windows. The fourth window is the name of this page */
const APPS = [{ id: "practicesync", name: "Hope", r: 1440 / 1205 }, { id: "eli", name: "Eli", r: 1440 / 900 }, { id: "relay", name: "Relay", r: 1440 / 952 }], OWN = 3;
/** front: the order they lie in, the last one is in front. page: this page itself is folded away */
type S = { on: boolean; open: boolean[]; front: number[]; page: boolean; say: string };
const FIRST: S = { on: true, open: [true, true, true, false], front: [3, 0, 1, 2], page: false, say: "Relay is in front. Press its icon." };
/** exactly what the app does: the icon of the window in front puts it away; any other icon does what a Mac always did */
const press = (i: number) => (s: S): S => {
    const top = [...s.front].reverse().find((k) => s.open[k]), raise = [...s.front.filter((k) => k !== i), i], n = i === OWN ? "This page" : APPS[i].name;
    if (!s.open[i]) return { ...s, open: s.open.map((o, k) => o || k === i), front: raise, say: `${n} is back, where it was.` };
    if (top !== i) return { ...s, front: raise, say: `${n} comes to the front. Press it again.` };
    if (!s.on) return { ...s, say: "Nothing. That is a Mac without it." };
    return { ...s, open: s.open.map((o, k) => o && k !== i), say: `${n} is in the Dock. Press again.` };
};

const H = "#version 300 es\nprecision highp float;\n";
/* a window is a net: its sides bend towards the icon, then it slides down between them */
const W_V = `${H}in vec2 p; uniform vec2 uR,uTo; uniform vec4 uAt; uniform float uGo,uTw,uM; out vec2 vP; void main(){ vec2 m=vec2(uM)/uAt.zw, u=p*(1.+2.*m)-m; vP=u; float y0=uAt.y, len=max(1.,uTo.y-y0); float a=clamp(uGo/.42,0.,1.); a=a*a*(3.-2.*a); float b=clamp((uGo-.2)/.8,0.,1.); b=b*b*(1.6-.6*b);
 float y=uAt.y+u.y*uAt.w; y=min(uTo.y+u.y*4., y+b*(len+uAt.w*.04)); float d=clamp((y-y0)/len,0.,1.), s=d*d*(3.-2.*d); float l=mix(uAt.x,uTo.x-uTw*.5,s*a), r=mix(uAt.x+uAt.z,uTo.x+uTw*.5,s*a); gl_Position=vec4(mix(l,r,u.x)/uR.x*2.-1.,1.-y/uR.y*2.,0.,1.); }`;
const W_F = `${H}in vec2 vP; out vec4 o; uniform sampler2D uT; uniform vec4 uAt; uniform float uGo,uDim,uOn,uPlain; float box(vec2 q,vec2 b,float r){ vec2 d=abs(q)-b+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
void main(){ vec2 q=(vP-.5)*uAt.zw; float d=box(q,uAt.zw*.5,14.), w=max(fwidth(d),.7), in1=clamp(.5-d/w,0.,1.); float sh=.44*exp(-max(box(q-vec2(0.,24.),uAt.zw*.5-14.,20.),0.)*.034)*(1.-smoothstep(.0,.5,uGo)); vec3 c=texture(uT,clamp(vP,0.,1.)).rgb; c*=1.-uDim*.13; float line=smoothstep(-1.8,-.6,d)*in1; c=mix(c,vec3(uPlain>.5?1.:.5),line*.35); float a=max(in1,sh*(1.-in1)); o=vec4(c*in1,a)*uOn; }`;
/* the wallpaper: long soft folds of light */
const B_V = `${H}in vec2 p; out vec2 vP; void main(){ vP=vec2(p.x,1.-p.y); gl_Position=vec4(p*2.-1.,0.,1.); }`;
const B_F = `${H}in vec2 vP; out vec4 o; uniform vec2 uR; uniform float uT,uQ; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ float asp=uR.x/uR.y; vec2 u=vec2((vP.x-.5)*asp,vP.y); vec3 c=mix(vec3(.075,.085,.26),vec3(.15,.17,.47),smoothstep(0.,.5,u.y+u.x*.14)); vec3 K[6]; K[0]=vec3(.135,.155,.47); K[1]=vec3(.20,.19,.60); K[2]=vec3(.32,.21,.64); K[3]=vec3(.42,.18,.56); K[4]=vec3(.58,.19,.46); K[5]=vec3(.88,.38,.40);
 for(int i=0;i<6;i++){ float f=float(i); float y=.17+f*.128+(i==5?.075:0.)+uQ*.03*(f-2.)+.085*sin(u.x*(1.15+f*.13)+f*1.9+uT*.05*(1.+f*.2))+.045*sin(u.x*(2.3-f*.17)-f*2.7-uT*.04)+u.x*(.16-f*.045); float d=u.y-y; float in1=smoothstep(-.0014,.0014,d); float sh=exp(-max(-d,0.)*15.)*.26*(1.-in1); c*=1.-sh*vec3(.55,.8,.6); vec3 k=K[i]; k=mix(k*1.26+.05,k*.86,smoothstep(0.,.3,d)); k+=.13*exp(-d*46.)*vec3(1.,.8,.95); c=mix(c,k,in1); }
 if(asp>1.) c*=mix(vec3(.46,.42,.55),vec3(1.),smoothstep(.12,.62,length((vP-vec2(.04,.98))*vec2(1.1,1.3)))); o=vec4(c+(h(gl_FragCoord.xy)-.5)/170.,1.); }`;

const spots: { x: number; y: number; w: number }[] = [];
function World({ s, tick }: { s: S; tick: Tick }) {
    const room = useRef<HTMLDivElement>(null), now = useRef(s), wake = useRef(() => {}); now.current = s;
    useEffect(() => { wake.current(); }, [s]);
    useEffect(() => {
        const el = room.current!, page = el.closest<HTMLElement>(".case")!, stage = page.querySelector<HTMLElement>(".case-stage")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, tall = matchMedia("(max-width: 959.98px)").matches, cv = document.createElement("canvas"); cv.className = "cm-air"; el.appendChild(cv);
        const G = cv.getContext("webgl2", { antialias: true, alpha: false }); const pl = plain(cv, G), flat = pl && new Desk(), gl = pl ? pl.gl : G!;
        const prog = (v: string, f: string) => { const p = gl.createProgram()!; for (const [k, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const x = gl.createShader(k)!; gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); const u: Record<string, WebGLUniformLocation> = {}; for (let i = 0; i < (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0); i++) { const n = gl.getActiveUniform(p, i)!.name; u[n] = gl.getUniformLocation(p, n)!; } return { p, u }; }, Wi = prog(W_V, W_F), Ba = prog(B_V, B_F);
        const NX = 12, NY = 64, g: number[] = [], ix: number[] = []; for (let y = 0; y <= NY; y++) for (let x = 0; x <= NX; x++) g.push(x / NX, y / NY); for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const a = y * (NX + 1) + x; ix.push(a, a + 1, a + NX + 1, a + 1, a + NX + 2, a + NX + 1); } const n0 = g.length / 2; g.push(0, 0, 1, 0, 0, 1, 1, 1);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        const tex = () => { const x = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, x); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([240, 240, 240, 255])); return x; }, T = APPS.map(tex), own = tex(), any = gl.getExtension("EXT_texture_filter_anisotropic");
        const put = (x: WebGLTexture, i: TexImageSource) => { gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); if (any) gl.texParameterf(gl.TEXTURE_2D, any.TEXTURE_MAX_ANISOTROPY_EXT, 8); gl.generateMipmap(gl.TEXTURE_2D); };
        let have = 0, ready = 0, dead = false, seen = true, raf = 0, last = 0, t = 0, inn = 0, W = 0, HH = 0, ownKey = "", drag = -1; const Fr = { a: 0, q: 0, w: innerWidth, h: innerHeight }, go1 = APPS.map(() => 1), lift = APPS.map(() => 0), off = [0, 1, 2, 3].map(() => ({ x: 0, y: 0 })), at: number[][] = off.map(() => [0, 0, 1, 1]); go1.push(1); lift.push(0);
        APPS.forEach((x, i) => { const m = new Image(); m.decoding = "async"; m.onload = () => { if (!dead) { flat?.put(i, m); have++; put(T[i], m); go(); } }; m.src = `/world/case/cm-${x.id}.webp`; });
        const face = `${getComputedStyle(page).getPropertyValue("--font-clash").trim() || "sans-serif"}, sans-serif`; document.fonts.load(`700 40px ${face}`, "Click2Minimize").catch(() => []).then(() => { ready = 1; go(); });
        /** the window with the name of the page in it */
        const title = (w: number, h: number, d: number) => { const c = document.createElement("canvas"); c.width = Math.round(w * d); c.height = Math.round(h * d); const k = c.getContext("2d")! as CanvasRenderingContext2D & { letterSpacing: string }; k.scale(d, d); k.fillStyle = "#fbfaf7"; k.fillRect(0, 0, w, h); const r = tall ? 6 : 7.5, by = tall ? 21 : 26; ["#ff5f57", "#febc2e", "#28c840"].forEach((x, i) => { k.fillStyle = x; k.beginPath(); k.arc(by + i * r * 3.1, by, r, 0, 7); k.fill(); }); const L = tall ? ["Click2", "Minimize"] : ["Click2", "Minimize"]; let s = 100; k.letterSpacing = "0px"; k.font = `700 ${s}px ${face}`; const wide = Math.max(...L.map((x) => k.measureText(x).width)); s = Math.min((s * (w - by * 2.2)) / wide, ((h - by * 2.9) / L.length) * 1.12); k.font = `700 ${s}px ${face}`; k.letterSpacing = `${-s * 0.022}px`; k.fillStyle = "#14151a"; L.forEach((x, i) => k.fillText(x, by - s * 0.05, h - by * 1.15 - (L.length - 1 - i) * s * 0.86)); flat?.put(OWN, c); put(own, c); };
        const pace = pacer(); const draw = (n: number) => {
            raf = 0; const dt = last ? Math.min(0.05, (n - last) / 1000) : 1 / 60; last = n; const { a, q, w, h } = Fr, st = now.current; if (!h || !ready || spots.length < 4) { if (ready && h) go(); return; } if (!calm) t += dt; inn = calm ? 1 : Math.min(1, inn + dt / 0.95);
            const dpr = pl ? sharp(w, h, 1.3e6) : pace(w, Math.min(devicePixelRatio || 1, tall ? 2 : 1.75)), PW = Math.round(w * dpr), PH = Math.round(h * dpr); if (PW !== W || PH !== HH) { W = cv.width = PW; HH = cv.height = PH; gl.viewport(0, 0, W, HH); }
            const gone = q * travel(page), dock = spots[0].y, ow = tall ? w - 32 : Math.min(w * 0.74, 1180), oh = tall ? w * 0.72 : Math.min(ow * 0.46, h * 0.56), key = `${ow | 0}${oh | 0}${dpr}`; if (key !== ownKey) { ownKey = key; title(ow, oh, dpr); }
            // the places: the name in the middle, then three windows lying over each other
            const B = tall ? [Math.max(h * 0.385, 318), dock - 26, 14, w - 14] : [104, dock - 44, Math.max(w * 0.45, w / 2 - 60), Math.min(w - 40, w / 2 + 700)], bw = B[3] - B[2], bh = B[1] - B[0]; const P = tall ? [[0.0, 0.0, 0.8], [0.2, 0.17, 0.8], [0.03, 0.44, 0.84]] : [[0.0, 0.02, 0.62], [0.32, 0.17, 0.68], [0.1, 0.4, 0.66]];
            P.forEach(([x, y, z], i) => { let ww = bw * z, wh = ww / APPS[i].r; const most = bh * (1 - y); if (wh > most) { wh = most; ww = wh * APPS[i].r; } at[i] = [B[2] + bw * x + off[i].x, B[0] + bh * y + off[i].y, ww, wh]; }); { const ww = bw * (tall ? 0.86 : 0.74), wh = (ww * oh) / ow; at[OWN] = [B[2] + (bw - ww) * 0.55 + off[OWN].x, B[0] + (bh - wh) * 0.42 + off[OWN].y, ww, wh]; }
            if (pl && flat) { pl.size(w, h, dpr); flat.paper(pl.c, w, h, t, q + a * 0.2, calm); }
            if (pl && flat) { const top1 = [...st.front].reverse().find((k) => st.open[k]), quiet = inn >= 1 && drag < 0 && go1.every((g, i) => g === (st.open[i] ? 0 : 1) || a <= 0.4) && lift.every((l, i) => Math.abs(l - (i === top1 ? 1 : 0)) < 0.004); if (flat.same(`${quiet ? "" : n}${a}|${gone}|${w}|${h}|${st.front}|${st.open}|${have}`)) { if (!calm && seen && !tall) go(); return; } flat.hang(pl.c, w, h); }
            gl.disable(gl.BLEND); gl.useProgram(Ba.p); gl.uniform2f(Ba.u.uR, w, h); gl.uniform1f(Ba.u.uT, t); gl.uniform1f(Ba.u.uQ, q + a * 0.2); gl.drawArrays(gl.TRIANGLE_STRIP, n0, 4); gl.enable(gl.BLEND); gl.useProgram(Wi.p); const u = Wi.u; gl.uniform2f(u.uR, w, h); gl.uniform1i(u.uT, 0); let moving = inn < 1;
            const win = (k: number, r: number[], g: number, to: { x: number; y: number; w: number }, dim: number, on: number, white: number) => { if (g > 0.995 || on < 0.01) return; if (pl && flat) { flat.window(pl.c, k, r, g, { x: to.x, y: to.y - gone, w: to.w }, dim, white > 0); return; } gl.bindTexture(gl.TEXTURE_2D, k === OWN ? own : T[k]); gl.uniform4f(u.uAt, r[0], r[1], r[2], r[3]); gl.uniform1f(u.uGo, g); gl.uniform2f(u.uTo, to.x, to.y - gone); gl.uniform1f(u.uTw, to.w * 0.7); gl.uniform1f(u.uM, 90); gl.uniform1f(u.uDim, dim); gl.uniform1f(u.uOn, on); gl.uniform1f(u.uPlain, white); gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0); };
            const top = [...st.front].reverse().find((k) => st.open[k]);
            if (gone < h) for (const i of st.front) { const come = i === OWN ? 1 : step(0.34 + i * 0.1, 0.74 + i * 0.1, a), want = st.open[i] ? 0 : 1; if (go1[i] !== want && a > 0.4) { const v = calm ? 1 : dt / 0.52; go1[i] = want > go1[i] ? Math.min(want, go1[i] + v) : Math.max(want, go1[i] - v); moving = moving || go1[i] !== want; } else if (a <= 0.4) go1[i] = want; const e = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2), l = i === top ? 1 : 0; lift[i] += (l - lift[i]) * (1 - Math.exp(-12 * dt)); if (Math.abs(l - lift[i]) > 0.01) moving = true; const r = at[i], z = 1 + 0.018 * lift[i]; win(i, [r[0] - (r[2] * (z - 1)) / 2, r[1] - (r[3] * (z - 1)) / 2 - gone, r[2] * z, r[3] * z], Math.max(1 - come, e(go1[i])), spots[i === OWN ? 0 : i + 1], 1 - lift[i], 1, i === OWN ? 1 : 0); }
            { const ox = (w - ow) / 2, oy = tall ? h * 0.27 : Math.max(96, (dock - 40 - oh) / 2 + 30), up = 1 - (1 - inn) ** 2.2, g = Math.max(1 - up, step(0.05, 0.5, a)); if (a < 0.6) win(OWN, [ox, oy - gone, ow, oh], g, spots[0], 0, 1, 1); }
            if (moving || (!calm && seen && !tall) || drag >= 0) go();
        };
        const go = () => { if (!raf && seen && !dead) raf = requestAnimationFrame(draw); }; wake.current = go; const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = 0; go(); } }); io.observe(el);
        // with a mouse the windows can be moved about, as on any desk
        const hold = { x: 0, y: 0, ox: 0, oy: 0 }, down = (e: PointerEvent) => { if (e.pointerType !== "mouse" || e.button || Fr.a < 0.8 || Fr.q > 0.02 || (e.target as HTMLElement).closest("a,button,input,label")) return; const i = [...now.current.front].reverse().find((k) => { const r = at[k]; return now.current.open[k] && e.clientX > r[0] && e.clientX < r[0] + r[2] && e.clientY > r[1] && e.clientY < r[1] + r[3]; }); if (i === undefined) return; e.preventDefault(); drag = i; Object.assign(hold, { x: e.clientX, y: e.clientY, ox: off[i].x, oy: off[i].y }); stage.setPointerCapture(e.pointerId); page.dispatchEvent(new CustomEvent("cm-front", { detail: i })); go(); }, move = (e: PointerEvent) => { if (drag < 0) return; off[drag].x = clamp(hold.ox + e.clientX - hold.x, -Fr.w * 0.3, Fr.w * 0.2); off[drag].y = clamp(hold.oy + e.clientY - hold.y, -Fr.h * 0.25, Fr.h * 0.3); go(); }, up = () => { drag = -1; };
        stage.addEventListener("pointerdown", down); stage.addEventListener("pointermove", move); stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
        const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); Object.assign(Fr, { a, q, w: f.w, h: f.h }); go(); };
        return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); tick.current = was; wake.current = () => {}; stage.removeEventListener("pointerdown", down); stage.removeEventListener("pointermove", move); stage.removeEventListener("pointerup", up); stage.removeEventListener("pointercancel", up); gl.getExtension("WEBGL_lose_context")?.loseContext?.(); pl?.off(); cv.remove(); };
    }, [tick]);
    return <div ref={room} className="cm-room" />;
}

/** the Dock. It stays at the foot of the window to the end; in the story only this page's own icon is left in it */
function Front({ s, set, tick }: { s: S; set: Set<S>; tick: Tick }) {
    const dock = useRef<HTMLDivElement>(null), page = useRef<HTMLElement | null>(null), come = useRef(0);
    useEffect(() => {
        const d = dock.current!, root = (page.current = d.closest<HTMLElement>(".case")!), stage = root.querySelector<HTMLElement>(".case-stage")!; let few = false;
        const find = () => { const box = d.parentElement!.getBoundingClientRect(); if (d.classList.contains("is-out")) return; d.querySelectorAll<HTMLElement>("button").forEach((b, i) => { const r = b.getBoundingClientRect(); spots[i] = { x: r.left - box.left + r.width / 2, y: r.top - box.top + 8, w: r.width }; }); };
        const settle = () => { if (!few) find(); }; settle(); const ro = new ResizeObserver(settle); ro.observe(d.parentElement!); document.fonts?.ready.then(settle);
        const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); come.current = a; const gone = q * travel(root), n = gone > f.h * 0.45; if (n !== few) { few = n; d.classList.toggle("is-few", n); if (!n) { set((o) => (o.page ? { ...o, page: false } : o)); setTimeout(settle, 600); } } const out = travel(root) - gone < f.h * 0.42; d.classList.toggle("is-out", out); if (out) set((o) => (o.page ? { ...o, page: false } : o)); /* the Dock leaves here, so a page still folded comes back first */ };
        /* like the real one, it makes room for a window that reaches the foot of the screen */ const low = new Map<Element, boolean>(), io = new IntersectionObserver((es) => { for (const e of es) low.set(e.target, e.isIntersecting); d.classList.toggle("is-under", Array.from(low.values()).some(Boolean)); }, { rootMargin: "-86% 0px 0px 0px" }); root.querySelectorAll(".case-shots figure").forEach((x) => io.observe(x));
        const front = (e: Event) => { const i = (e as CustomEvent<number>).detail; set((o) => (o.front[OWN] === i ? o : { ...o, front: [...o.front.filter((k) => k !== i), i], say: `${i === OWN ? "This page" : APPS[i].name} is in front. Press its icon.` })); }; root.addEventListener("cm-front", front);
        return () => { tick.current = was; ro.disconnect(); io.disconnect(); root.removeEventListener("cm-front", front); spots.length = 0; };
    }, [set, tick]);
    // the page folds into its own icon: everything runs to one point
    useEffect(() => { const root = page.current; if (!root) return; const b = dock.current!.querySelector("button")!.getBoundingClientRect(); if (s.page) root.querySelectorAll<HTMLElement>(".case-story, .case-call").forEach((st) => { const r = st.getBoundingClientRect(); st.style.transformOrigin = `${b.left + b.width / 2 - r.left}px ${b.top + b.height / 2 - r.top}px`; }); root.classList.toggle("is-folded", s.page); }, [s.page]);
    const near = (e: RP) => { if (e.pointerType !== "mouse") return; dock.current!.querySelectorAll<HTMLElement>("button").forEach((b, i) => { const d = Math.abs(e.clientX - (spots[i]?.x ?? 0)), k = clamp(1 - d / 150); b.style.setProperty("--z", (1 + 0.42 * k * k * (3 - 2 * k)).toFixed(3)); }); }, leave = () => dock.current!.querySelectorAll<HTMLElement>("button").forEach((b) => b.style.removeProperty("--z"));
    /** pressed while the name still fills the desk: the page moves on to the windows first */
    const first = () => { if (come.current > 0.7) return false; window.scrollTo({ top: page.current!.offsetTop + innerHeight * 1.02, behavior: "smooth" }); return true; };
    const own = () => { const root = page.current!; if (dock.current!.classList.contains("is-few")) set((o) => ({ ...o, page: !o.page })); else if (!first()) set(press(OWN)); };
    return <div ref={dock} className="cm-dock" onPointerMove={near} onPointerLeave={leave}>
        <button type="button" onClick={own} aria-label={s.page ? "Bring this page back" : "This page"} className={s.page || (!s.open[OWN] && s.say !== FIRST.say) ? "is-away" : ""}><b style={iconAt("click2minimize")} /><i /></button><hr />
        {APPS.map((x, i) => <button key={x.id} type="button" onClick={() => { if (first()) setTimeout(() => set(press(i)), 1000); else set(press(i)); }} aria-label={`${x.name}, ${s.open[i] ? "open" : "in the Dock"}`} className={s.open[i] ? "" : "is-away"}><b style={iconAt(x.id)} /><i /></button>)}
    </div>;
}

const Try = ({ s, set }: { s: S; set: Set<S> }) => <div className="cm-play">
    <label className="cm-switch"><input type="checkbox" role="switch" checked={s.on} onChange={(e) => { const on = e.target.checked; set((o) => ({ ...o, on, say: on ? "On. Press the icon of the window in front." : "Off. Now press the icon of the window in front." })); }} /><i /><span>Click2Minimize</span></label>
    <p className="cm-say" aria-live="polite" key={s.say}>{s.say}</p>
</div>;
const life: Life<S> = { first: FIRST, World, Try, Front, frontLive: true, Open: () => null, shots: [{ src: "/world/open/click2minimize.webp", say: "All of it: two switches.", wide: true }] };
export default life;
