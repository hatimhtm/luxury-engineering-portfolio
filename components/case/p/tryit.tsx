"use client";

import { pacer } from "@/components/world/pacer";
import { useEffect, useRef, type CSSProperties, type PointerEvent as RP } from "react";
import { clamp } from "@/components/world/story";
import { over } from "@/components/world/over";
import type { Life, Set, Tick } from "../kit";
import { sized, travel } from "../kit";
import { plain, sharp } from "../film";
import { Fitting } from "./tryit-flat";

type S = { i: number };
const mix = (a: number, b: number, t: number) => a + (b - a) * t, step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rgb = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255);
/** the same person three times, laid over each other by the eyes. The room takes the colour of what she wears */
const WEAR = [{ pic: "own", name: "Her own", room: ["#985233", "#73351d"], ink: "#fff6ea", on: "#fff3e6", ground: "#7c3b21" }, { pic: "shirt", name: "The dress", room: ["#d3e0ef", "#a9c3e0"], ink: "#24446e", on: "#14243c", ground: "#dfe9f5" }, { pic: "jacket", name: "The jacket", room: ["#eceef1", "#c6ccd4"], ink: "#23272f", on: "#191c22", ground: "#eceef1" }];
const ROOM = WEAR.map((w) => w.room.map(rgb)), INK = WEAR.map((w) => rgb(w.ink)), WIDE = 1120, HIGH = 1360;
const H = "#version 300 es\nprecision highp float;\n";
const V = `${H}in vec2 p; out vec2 vP; void main(){ vP=vec2(p.x,1.-p.y); gl_Position=vec4(p*2.-1.,0.,1.); }`;
/* One drawing, back to front: the room, the picture, the big name, and her in front of the name. The new clothes come down over the old ones along a soft edge. */
const F = `${H}in vec2 vP; out vec4 o; uniform sampler2D uA,uB,uCut,uName; uniform vec2 uR; uniform vec4 uBox,uType; uniform vec3 uRA0,uRA1,uRB0,uRB1,uIA,uIB,uMa,uMb; uniform float uGo,uPx,uRound,uT,uNameA,uIn,uZoom;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float box(vec2 q,vec2 b,float r){ vec2 d=abs(q)-b+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
void main(){ vec2 x=vP*uR, u=(x-uBox.xy)/uBox.zw; float sd=box(x-uBox.xy-uBox.zw*.5,uBox.zw*.5,uRound), inP=clamp(.5-sd,0.,1.); 
 vec2 w=(u-vec2(.54,.38))/uZoom+vec2(.54,.38); float edge=mix(-.22,1.28,uGo)+.035*sin(u.x*7.+uT*2.2)+.02*sin(u.x*17.-uT*3.1)-.05*cos((u.x-.5)*3.); float d=edge-u.y, on=smoothstep(-.012,.012,d), live=step(.001,uGo)*step(uGo,.999), band=exp(-d*d*260.)*live, pull=exp(-max(-d,0.)*16.)*step(d,0.)*live;
 vec2 wa=w-vec2(0.,pull*.028), wb=w+vec2(0.,exp(-max(d,0.)*14.)*step(0.,d)*live*.02); vec3 a=texture(uA,wa).rgb, b=texture(uB,wb).rgb; vec3 pic=mix(a,b,on); pic*=1.-.3*exp(-max(-d,0.)*26.)*step(d,0.)*live; pic+=band*.2*vec3(1.,.97,.92);
 vec2 mid=(u-.5)*vec2(uBox.z/uBox.w,1.); float roomEdge=uGo>.999?1.:smoothstep(-.08,.08,edge-(x.y-uBox.y)/uBox.w); vec3 rm=mix(mix(uRA0,uRA1,smoothstep(0.,1.1,length((vP-vec2(.5,.3))*vec2(uR.x/uR.y,1.)))),mix(uRB0,uRB1,smoothstep(0.,1.1,length((vP-vec2(.5,.3))*vec2(uR.x/uR.y,1.)))),roomEdge);
 float fall=box(x-uBox.xy-uBox.zw*.5-vec2(0.,uBox.w*.045),uBox.zw*.5-uBox.w*.03,uRound); rm*=1.-.42*uIn*smoothstep(uBox.w*.11,-uBox.w*.06,fall);
 vec3 c=mix(rm,pic,inP*uIn); vec2 n=(x-uType.xy)/uType.zw; float ink=0.; if(uNameA>0.){ ink=texture(uName,clamp(n,0.,1.)).a*step(0.,n.x)*step(n.x,1.)*step(0.,n.y)*step(n.y,1.)*uNameA; } vec3 ic=mix(uIA,uIB,roomEdge); c=mix(c,ic,ink);
 vec3 ca=texture(uCut,wa).rgb, cb=texture(uCut,wb).rgb; float her=mix(dot(ca,uMa),dot(cb,uMb),on)*inP*uIn; float sh=mix(dot(textureLod(uCut,wa+vec2(.012,-.016),3.).rgb,uMa),dot(textureLod(uCut,wb+vec2(.012,-.016),3.).rgb,uMb),on)*inP*uIn; c=mix(c,c*mix(vec3(1),vec3(.55,.45,.42),ink),sh*.8*(1.-her)); c=mix(c,pic,her);
 o=vec4(c+(h(gl_FragCoord.xy)-.5)/200.,1.); }`;

/** where she stands, for the garment that is dragged onto her */
const spot = { x: 0, y: 0, w: 0, h: 0 };

function World({ s, tick }: { s: S; tick: Tick }) {
    const room = useRef<HTMLDivElement>(null), now = useRef(s), wake = useRef(() => {}); now.current = s;
    useEffect(() => { wake.current(); }, [s]);
    useEffect(() => {
        const el = room.current!, page = el.closest<HTMLElement>(".case")!, stage = page.querySelector<HTMLElement>(".case-stage")!, tray = page.querySelector<HTMLElement>(".case-try")!, lead = page.querySelector<HTMLElement>(".case-lead")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, tall = matchMedia("(max-width: 959.98px)").matches, cv = document.createElement("canvas"); cv.className = "ti-air"; el.appendChild(cv);
        const G = cv.getContext("webgl2", { antialias: false, alpha: false }); const pl = plain(cv, G), flat = pl && new Fitting(), gl = pl ? pl.gl : G!;
        const p = gl.createProgram()!; for (const [k, src] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]] as const) { const x = gl.createShader(k)!; gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); gl.useProgram(p); const u: Record<string, WebGLUniformLocation> = {}; for (let i = 0; i < (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0); i++) { const n = gl.getActiveUniform(p, i)!.name; u[n] = gl.getUniformLocation(p, n)!; }
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        const tex = () => { const x = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, x); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return x; }, T = [tex(), tex(), tex()], cut = tex(), name = tex(); let hue = 0, have = 0, dead = false, seen = true, raf = 0, last = 0, t = 0, inn = 0, from = now.current.i, to = from, go1 = 1, nameW = 2.2, W = 0, HH = 0; const Fr = { a: 0, q: 0, w: innerWidth, h: innerHeight };
        const load = (f: string, x: WebGLTexture, k = 0) => { const m = new Image(); m.decoding = "async"; m.onload = () => { if (dead) return; flat?.put(k, m); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m); gl.generateMipmap(gl.TEXTURE_2D); have |= 1 << k; go(); }; m.src = `/world/case/ti-${f}.webp`; }; load("cut", cut, 3); load("0", T[0], 0); load("1", T[1], 1); load("2", T[2], 2);
        const face = `${getComputedStyle(page).getPropertyValue("--font-clash").trim() || "sans-serif"}, sans-serif`;
        document.fonts.load(`700 40px ${face}`, "TryIt").catch(() => []).then(() => { if (dead) return; const c = document.createElement("canvas"), px = tall ? 320 : 640, k = c.getContext("2d")! as CanvasRenderingContext2D & { letterSpacing: string }; k.font = `700 ${px}px ${face}`; k.letterSpacing = `${-px * 0.02}px`; const m = k.measureText("TryIt"), l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight; c.width = Math.ceil(l + r + 8); c.height = Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent + 8); k.font = `700 ${px}px ${face}`; k.letterSpacing = `${-px * 0.02}px`; k.fillStyle = "#fff"; k.fillText("TryIt", l + 4, m.actualBoundingBoxAscent + 4); nameW = c.width / c.height; flat?.word(c); gl.bindTexture(gl.TEXTURE_2D, name); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); have |= 16; go(); });
        const pace = pacer(); const draw = (n: number) => {
            raf = 0; const dt = last ? Math.min(0.05, (n - last) / 1000) : 1 / 60; last = n; const { a, q, w, h } = Fr; if (!h) return; const ready = (have & 25) === 25; if (ready) inn = calm ? 1 : Math.min(1, inn + dt / 1.1); if (go1 < 1) t += dt;
            // one change of clothes at a time; a hurried hand gets the last one it asked for
            if (now.current.i !== to && go1 >= 1 && have & (1 << now.current.i)) { from = to; to = now.current.i; go1 = calm ? 1 : 0; const w = WEAR[to]; clearTimeout(hue); hue = window.setTimeout(() => { page.style.setProperty("--on", w.on); page.style.setProperty("--ground", w.ground); page.dataset.ink = to ? "dark" : "light"; if (stage.getBoundingClientRect().bottom > 0) over("case", to ? "light" : "dark"); }, calm ? 0 : 520); } if (go1 < 1) go1 = Math.min(1, go1 + dt / 1.5); const e = go1 < 0.5 ? 2 * go1 * go1 : 1 - (-2 * go1 + 2) ** 2 / 2;
            const dpr = pace(w, Math.min(devicePixelRatio || 1, 2)), PW = Math.round(w * dpr), PH = Math.round(h * dpr); if (PW !== W || PH !== HH) { W = cv.width = PW; HH = cv.height = PH; gl.viewport(0, 0, W, HH); }
            const k = step(0.05, 0.78, a), gone = q * travel(page), R = WIDE / HIGH, up = 1 - (1 - inn) ** 3;
            // the picture: a cover in the middle, then beside the words (on a phone it fills the top)
            let bw: number, bh: number, bx: number, by: number; if (tall) { bw = mix(w, w - 40, k); bh = Math.min(mix(h * 0.715, Math.min(h * 0.5, h - sized(tray).high - 22 - 82 - 16), k), bw / R * 1.02); bx = (w - bw) / 2; by = mix(h - bh, 82, k); } else { bh = mix(Math.min(h * 0.70, w * 0.5), Math.min(h * 0.8, w * 0.52), k); bw = bh * R; bx = mix((w - bw) / 2, Math.min(w - bw - Math.max(40, w / 2 - 680), w * 0.94 - bw), k); by = mix(h - bh + h * 0.0, (h - bh) / 2 + 26, k); } by += (1 - up) * h * 0.12 - gone; Object.assign(spot, { x: bx, y: by, w: bw, h: bh });
            if (by + bh < -80 && go1 >= 1 && inn >= 1) { gl.uniform1f(u.uIn, 0); }
            const nw = tall ? w - 28 : Math.min(w * 0.8, h * 1.42), nh = nw / nameW, nx = (w - nw) / 2, b0 = Math.min(h * 0.715, (w / R) * 1.02), /* on a short phone the name starts under the intro line */ low = tall ? Math.max(0, sized(lead).top + sized(lead).high + 10 - (h - b0 * 0.98 - nh * 0.34)) : 0, ny = low + (tall ? by + bh * 0.02 - nh * 0.34 : h - bh - nh * 0.30 + (up - 1) * 60) - k * h * 0.12 * (tall ? 0.4 : 1);
            if (pl && flat) { pl.size(w, h, sharp(w, h)); flat.draw(pl.c, w, h, { from, to, go: e, t, inn: ready ? step(0, 0.5, inn) : 0, zoom: mix(1.06, 1, up), nameA: ready ? step(0.1, 0.7, inn) * (1 - step(0.16, 0.46, a)) : 0, round: tall ? mix(0, 26, k) : 22, box: [bx, by, bw, bh], type: [nx, ny, nw, nh], room: ROOM, ink: INK }); if (go1 < 1 || inn < 1 || now.current.i !== to) go(); return; }
            [T[from], T[to], cut, name].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); }); gl.uniform1i(u.uA, 0); gl.uniform1i(u.uB, 1); gl.uniform1i(u.uCut, 2); gl.uniform1i(u.uName, 3); gl.uniform2f(u.uR, w, h); gl.uniform4f(u.uBox, bx, by, bw, bh); gl.uniform4f(u.uType, nx, ny, nw, nh); gl.uniform1f(u.uRound, tall ? mix(0, 26, k) : 22); gl.uniform1f(u.uGo, e); gl.uniform1f(u.uT, t); gl.uniform1f(u.uIn, by + bh < -60 ? 0 : ready ? step(0, 0.5, inn) : 0); gl.uniform1f(u.uZoom, mix(1.06, 1, up)); gl.uniform1f(u.uNameA, ready ? step(0.1, 0.7, inn) * (1 - step(0.16, 0.46, a)) : 0);
            for (const [n, v] of [["uRA0", ROOM[from][0]], ["uRA1", ROOM[from][1]], ["uRB0", ROOM[to][0]], ["uRB1", ROOM[to][1]], ["uIA", INK[from]], ["uIB", INK[to]]] as const) gl.uniform3fv(u[n], v); gl.uniform3f(u.uMa, +(from === 0), +(from === 1), +(from === 2)); gl.uniform3f(u.uMb, +(to === 0), +(to === 1), +(to === 2));
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); if (go1 < 1 || inn < 1 || now.current.i !== to) go();
        };
        const go = () => { if (!raf && seen && !dead) raf = requestAnimationFrame(draw); }; wake.current = go; const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = 0; go(); } }); io.observe(el); addEventListener("resize", go);
        const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); Object.assign(Fr, { a, q, w: f.w, h: f.h }); go(); };
        return () => { dead = true; clearTimeout(hue); cancelAnimationFrame(raf); io.disconnect(); removeEventListener("resize", go); tick.current = was; wake.current = () => {}; gl.getExtension("WEBGL_lose_context")?.loseContext?.(); pl?.off(); cv.remove(); };
    }, [tick]);
    return <div ref={room} className="ti-room" />;
}

/** three pieces of clothing hung on a rail. Carry one to her, or simply press it: it goes by itself */
function Try({ s, set }: { s: S; set: Set<S> }) {
    const drag = useRef<{ el: HTMLElement; i: number; x: number; y: number; dx: number; dy: number; vx: number; tilt: number; raf: number; moved: boolean; up: boolean; arm: number } | null>(null), rail = useRef<HTMLDivElement>(null);
    // on a phone a swipe over the clothes still scrolls the page: a short press lifts a piece, and only then does the page stand still
    useEffect(() => { const el = rail.current!, keep = (e: TouchEvent) => { if (drag.current?.up && e.cancelable) e.preventDefault(); }; el.addEventListener("touchmove", keep, { passive: false }); return () => el.removeEventListener("touchmove", keep); }, []);
    const lift = (D: NonNullable<typeof drag.current>, touch: boolean) => { if (D.up) return; clearTimeout(D.arm); D.up = true; if (touch) { D.moved = true; D.el.dataset.up = ""; try { navigator.vibrate?.(8); } catch { /* not every phone can */ } } };
    const wear = (i: number, el: HTMLElement) => {
        const r = el.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(el).transform), dx = spot.x + spot.w * 0.5 - r.left - r.width / 2 + m.e, dy = spot.y + spot.h * 0.74 - r.top - r.height / 2 + m.f, calm = matchMedia("(prefers-reduced-motion: reduce)").matches; el.style.transform = "";
        if (!calm) el.animate([{ transform: `translate3d(${m.e}px, ${m.f}px, 0) rotate(${Math.round(m.b * 50)}deg)`, opacity: 1, zIndex: 5 }, { transform: `translate3d(${dx}px, ${dy}px, 0) scale(1.25)`, opacity: 1, offset: 0.55, easing: "cubic-bezier(0.3, 0, 1, 1)" }, { transform: `translate3d(${dx}px, ${dy + 30}px, 0) scale(1.5)`, opacity: 0, offset: 0.8 }, { transform: "translate3d(0, -26px, 0) rotate(5deg)", opacity: 0, offset: 0.801 }, { transform: "none", opacity: 1 }], { duration: 900, easing: "cubic-bezier(0.3, 0, 0.2, 1)" }); setTimeout(() => set(() => ({ i })), calm ? 0 : 420);
    };
    const back = (el: HTMLElement) => { const t = el.style.transform; el.style.transform = ""; el.animate([{ transform: t }, { transform: "translate3d(0, 4px, 0) rotate(-3deg)", offset: 0.6 }, { transform: "none" }], { duration: 520, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }); };
    const down = (i: number) => (e: RP<HTMLButtonElement>) => { if (e.button) return; const el = e.currentTarget; el.setPointerCapture(e.pointerId); const D = (drag.current = { el, i, x: e.clientX, y: e.clientY, dx: 0, dy: 0, vx: 0, tilt: 0, raf: 0, moved: false, up: false, arm: 0 }); if (e.pointerType === "mouse") lift(D, false); else D.arm = window.setTimeout(() => { if (drag.current === D) lift(D, true); }, 260); const run = () => { if (drag.current !== D) return; D.tilt += (clamp(D.vx * 0.9, -22, 22) - D.tilt) * 0.16; D.vx *= 0.86; if (D.moved) el.style.transform = `translate3d(${D.dx}px, ${D.dy}px, 0) rotate(${D.tilt.toFixed(2)}deg) scale(1.08)`; D.raf = requestAnimationFrame(run); }; run(); };
    const move = (e: RP) => { const D = drag.current; if (!D) return; const x = e.clientX - D.x, y = e.clientY - D.y; if (!D.up) { if (Math.abs(x) > 8 && Math.abs(x) > Math.abs(y)) lift(D, true); else { if (Math.abs(y) > 10) clearTimeout(D.arm); return; } } D.vx = D.vx * 0.5 + (x - D.dx) * 0.5; D.dx = x; D.dy = y; if (Math.hypot(x, y) > 6) { D.moved = true; D.el.dataset.up = ""; } };
    const up = (e: RP) => { const D = drag.current; if (!D) return; drag.current = null; clearTimeout(D.arm); cancelAnimationFrame(D.raf); delete D.el.dataset.up; const on = e.clientX > spot.x && e.clientX < spot.x + spot.w && e.clientY > spot.y && e.clientY < spot.y + spot.h; if (!D.moved || on) wear(D.i, D.el); else back(D.el); };
    const off = () => { const D = drag.current; if (!D) return; drag.current = null; clearTimeout(D.arm); cancelAnimationFrame(D.raf); delete D.el.dataset.up; if (D.moved) back(D.el); };
    return (
        <div ref={rail} className="ti-rail" role="radiogroup" aria-label="What she wears">{WEAR.map((w, i) => <button key={w.pic} type="button" role="radio" aria-checked={s.i === i} onPointerDown={down(i)} onPointerMove={move} onPointerUp={up} onPointerCancel={off} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); wear(i, e.currentTarget); } }} style={{ "--n": i } as CSSProperties}>
            <svg viewBox="0 0 120 46" aria-hidden><path d="M60 30 C60 23 68 22 68 14 A8 8 0 1 0 52 13 M60 30 L112 44 M60 30 L8 44" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/world/case/ti-${w.pic}.webp`} alt="" width={400} height={480} draggable={false} /><b>{w.name}</b></button>)}</div>
    );
}
const life: Life<S> = { first: { i: 0 }, World, Try, Open: () => null, shots: [{ src: "/world/case/ti-first.webp", say: "A fitting room that fits in a pocket." }, { src: "/world/case/ti-home.webp", say: "The camera, the gallery, or a picture you copied." }, { src: "/world/case/ti-crop.webp", say: "Frame the garment. That is all the work there is." }] };
export default life;
