"use client";

import { pacer } from "@/components/world/pacer";
import { useEffect, useRef, useState } from "react";
import { PlayMark } from "@/components/reel/Player";
import { flatShot } from "@/components/reel/shot2d";
import { useTheater } from "@/components/reel/Theater";
import { pretends } from "@/components/world/reel";
import { clamp } from "@/components/world/story";
import { useScrub } from "@/components/world/useScrub";
import { upload } from "@/components/world/upload";
import { useTone } from "@/components/world/useTone";
import type { Film } from "@/lib/films";

const SAY = ["It starts as bare blocks.", "Then every wall gets its paint.", "The sun comes in at 7:15.", "Then the dust in the air.", "Now it is a film."], TAG = ["Blocks", "Paint", "Sun", "Dust", "Film"];
const VS = "attribute vec2 a;varying vec2 q;void main(){q=a*.5+.5;gl_Position=vec4(a,0.,1.);}";
/** four true layers of one shot and its depth. A layer travels through the corridor by distance: paint goes away from the lens, light comes in from the far windows */
const FS = `precision highp float;varying vec2 q;uniform sampler2D A,B,C,F,D;uniform vec2 S,M,L;uniform vec4 W;uniform float P,R;uniform vec2 K;
float hs(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
void main(){vec2 uv=W.xy+(q-.5)*W.zw;float d0=texture2D(D,uv).r;uv-=M*(.35-sqrt(d0))*.022;float d=pow(texture2D(D,uv).r,.42);
float n=(hs(floor(uv*vec2(260.,292.)))-.5)*.05;vec3 a=texture2D(A,uv).rgb,b=texture2D(B,uv).rgb,c=texture2D(C,uv).rgb,f=texture2D(F,uv).rgb;float wi=clamp((a.b-a.r)*2.6,0.,1.);a=pow(a.r+.12*wi,1.5)*vec3(.40,.45,.60)+vec3(.045,.055,.09)+wi*vec3(.30,.42,.72);
float t1=clamp(P,0.,1.)*1.3-.12,t2=clamp(P-1.,0.,1.)*1.3-.12,t3=clamp(P-2.,0.,1.);float m1=smoothstep(-.045,.045,t1-d+n),m2=smoothstep(-.09,.09,d-(1.-t2)),m3=smoothstep(0.,1.,t3);
vec3 o=mix(a,b,m1);float e1=exp(-pow((t1-d+n)/.02,2.))*step(.001,P)*step(P,.999);o+=vec3(.25,.5,1.)*e1*.75;o=mix(o,c,m2);float e2=exp(-pow((d-(1.-t2))/.075,2.))*step(1.001,P)*step(P,1.999);o+=vec3(1.,.72,.4)*e2*.3;o=mix(o,f,m3);
vec2 px=(q-L)*S;float r=length(px);float g=smoothstep(R,R-1.5,r)*step(1.,R);o=mix(o,a,g);o=mix(o,vec3(1.),smoothstep(2.2,.8,abs(r-R))*step(1.,R)*.95);
float s=smoothstep(.52,.0,q.y);o*=1.-s*.62;o*=1.-smoothstep(.86,1.,q.y)*.25;float bk=max(smoothstep(-1.,1.,(q.y-1.+K.x)*S.y),smoothstep(1.,-1.,(q.y-K.y)*S.y))*step(.0005,K.y);o=mix(o,vec3(.02,.021,.026),bk);gl_FragColor=vec4(o,1.);}`;

/** One real shot of the Alcatraz film, from its grey model to the finished picture, as the page is scrolled. A finger or the pointer looks through to the model. */
export default function OneShot({ film }: { film: Film }) {
    const root = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), bar = useRef<HTMLElement>(null), P = useRef(0), box = useRef({ w: 1, h: 1 }), wake = useRef(() => {}), [step, put] = useState(0), [ready, set] = useState(false), theater = useTheater(), host = useRef<HTMLDivElement>(null);
    useScrub(root, 3.9, (e, f) => {
        const y = Math.max(0, e - 1), n = root.current!.offsetHeight / f.h - 1, u = clamp((y - 0.12) / (n - 0.55)), p = u * 4, hold = Math.floor(p) + clamp((p - Math.floor(p) - 0.3) / 0.7); P.current = f.calm ? Math.round(Math.min(4, hold)) : Math.min(4, hold); box.current = { w: f.w, h: f.h }; const s = Math.min(4, Math.floor(P.current + 0.55)); put(s); bar.current?.style.setProperty("--u", (f.calm ? P.current / 4 : u).toFixed(4)); wake.current();
    }, true);
    useTone(root, "shot", () => "dark");
    useEffect(() => {
        const c = cv.current!, el = stage.current!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, g = c.getContext("webgl", { alpha: false, antialias: false, powerPreference: "high-performance" }), small = innerWidth < 960, flat = !g || pretends(g) ? flatShot(c, small, () => { ok = true; set(true); go(); }) : null; const pace = pacer(); let raf = 0, dead = false, seen = false, ok = false, last = 0;
        const pr = flat ? null : g!.createProgram()!; if (g && pr) { for (const [k, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]] as const) { const x = g.createShader(k)!; g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) console.warn(g.getShaderInfoLog(x)); g.attachShader(pr, x); } g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return; g.useProgram(pr); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(pr, 0, "a"); g.vertexAttribPointer(g.getAttribLocation(pr, "a"), 2, g.FLOAT, false, 0, 0); }
        const u = (k: string) => (g && pr ? g.getUniformLocation(pr, k) : null), U = Object.fromEntries(["A", "B", "C", "F", "D", "S", "M", "L", "W", "P", "R", "K"].map((k) => [k, u(k)])); const m = { x: 0, y: 0, tx: 0, ty: 0, lx: 0.5, ly: 0.5, r: 0, tr: 0 };
        const load = async () => { if (flat || !g) return; for (const [i, n] of ["model", "paint", "light", "film", "depth"].map((n, i) => [i, n] as const)) { const t = g.createTexture()!; if (!await upload(g, t, `/work/shot/${n}${small ? "-s" : ""}.webp`, { unit: i, flip: true, alive: () => !dead, after: () => { for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v); g.uniform1i(U[["A", "B", "C", "F", "D"][i]], i); } })) return; } ok = true; set(true); go(); };
        const draw = (now: number) => {
            raf = 0; if (!ok || dead) return; const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; last = now; const { w } = box.current, h = el.offsetHeight, top = Math.min(devicePixelRatio || 1, small ? 2 : 1.75), dpr = flat ? top : pace(w, top), X = Math.round(w * dpr), Y = Math.round(h * dpr); if (g && !flat && (c.width !== X || c.height !== Y)) { c.width = X; c.height = Y; g.viewport(0, 0, X, Y); }
            const k = 1 - Math.exp(-9 * dt), kr = 1 - Math.exp(-14 * dt); m.x += (m.tx - m.x) * k; m.y += (m.ty - m.y) * k; m.r += (m.tr - m.r) * kr; const p = P.current, AS = 2880 / 3240, asp = w / h, z = 1.07 - 0.05 * clamp(p / 4); let ww = 1 / z, wh = (AS / asp) / z; if (wh > 1 / z) { ww *= 1 / z / wh; wh = 1 / z; } const cx = clamp(0.42 + (small ? 0.0 : 0.08), ww / 2 + 0.012, 1 - ww / 2 - 0.012), lift = clamp(p / 4), up = clamp(p - 3), cy = clamp(0.30 + 0.1 * lift + 0.07 * up * up * (3 - 2 * up), wh / 2 + 0.012, 1 - wh / 2 - 0.012);
            const bar4 = clamp((p - 3) / 0.8), eb = bar4 * bar4 * (3 - 2 * bar4), bars = { x: eb * (small ? 0.1 : 0.125), y: eb * (small ? 0.27 : 0.125) }, more = Math.abs(m.tx - m.x) + Math.abs(m.ty - m.y) > 0.002 || Math.abs(m.tr - m.r) > 0.3;
            if (flat || !g) { flat?.draw(w, h, Math.min(dpr, 1.25), p, { cx, cy, ww, wh }, { x: m.lx, y: m.ly, r: m.r }, bars); if (more) go(); else last = 0; return; }
            g.uniform2f(U.S, w, h); g.uniform2f(U.M, m.x, m.y); g.uniform2f(U.L, m.lx, 1 - m.ly); g.uniform4f(U.W, cx, cy, ww, wh); g.uniform1f(U.P, p); g.uniform1f(U.R, m.r < 2 ? 0 : m.r); g.uniform2f(U.K, bars.x, bars.y); g.drawArrays(g.TRIANGLES, 0, 3); if (more) go(); else last = 0;
        };
        const go = () => { if (!raf && seen && !dead) raf = requestAnimationFrame(draw); }; wake.current = go;
        const at = (e: PointerEvent) => { const r = el.getBoundingClientRect(); m.lx = (e.clientX - r.left) / r.width; m.ly = (e.clientY - r.top) / r.height; if (!calm) { m.tx = m.lx * 2 - 1; m.ty = 1 - m.ly * 2; } }, big = () => (small ? Math.min(118, innerWidth * 0.3) : 150), over = (e: PointerEvent) => !!(e.target as Element).closest("button,a");
        const move = (e: PointerEvent) => { if (e.pointerType !== "mouse" && !m.tr) return; at(e); m.tr = over(e) ? 0 : big(); go(); }, down = (e: PointerEvent) => { if (over(e)) return; at(e); m.tr = big(); if (e.pointerType !== "mouse") m.r = Math.max(m.r, 30); go(); }, up = (e: PointerEvent) => { if (e.pointerType !== "mouse" || e.type === "pointerleave") { m.tr = 0; m.tx = m.ty = 0; go(); } };
        el.addEventListener("pointermove", move); el.addEventListener("pointerdown", down); for (const t of ["pointerup", "pointercancel", "pointerleave"] as const) el.addEventListener(t, up as EventListener);
        const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); load().catch(() => {}); } }, { rootMargin: "1800px 0px" }), io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = 0; go(); } }); near.observe(el); io.observe(el);
        return () => { dead = true; flat?.free(); cancelAnimationFrame(raf); near.disconnect(); io.disconnect(); el.removeEventListener("pointermove", move); el.removeEventListener("pointerdown", down); for (const t of ["pointerup", "pointercancel", "pointerleave"] as const) el.removeEventListener(t, up as EventListener); };
    }, []);
    const open = () => { if (!host.current) return; const phone = innerWidth < 768; theater(film, host.current, `/work/film-${film.file}-loop.mp4`, (phone && film.fullPhone) || film.full!); };
    const go = (i: number) => { const r = root.current!, h = innerHeight, top = r.getBoundingClientRect().top + scrollY, n = r.offsetHeight / h - 1; window.scrollTo({ top: top + h * (0.12 + ((i + (i ? 0.02 : 0)) / 4) * (n - 0.55)), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
    return (
        <div ref={root} className={`shot${ready ? " is-ready" : ""}`} data-step={step}>
            <div ref={stage} className="shot-stage">
                <picture className="shot-still"><source media="(max-width: 959.98px)" srcSet="/work/shot/model-s.webp" />{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/work/shot/model.webp" alt="" loading="lazy" /></picture>
                <canvas ref={cv} aria-hidden />
                <div className="shot-foot">
                    <p className="shot-say display" aria-live="polite">{SAY.map((x, i) => <span key={x} className={i === step ? "is-on" : i < step ? "is-past" : ""} aria-hidden={i !== step}>{x}</span>)}</p>
                    <div className="shot-row">
                        <div className="shot-steps" role="group" aria-label="The stages of the shot"><i ref={bar} aria-hidden />{TAG.map((x, i) => <button key={x} type="button" aria-pressed={i === step} onClick={() => go(i)}>{x}</button>)}</div>
                        <p className="shot-hint"><span className="max-lg:hidden">Point at it to see what is underneath</span><span className="lg:hidden">Press and hold to see underneath</span></p>
                        <div ref={host} className="shot-play" data-prop="1"><button type="button" onClick={open} aria-label={`Play ${film.name}, ${film.seconds} seconds`}><PlayMark seconds={film.seconds} large /></button></div>
                    </div>
                </div>
            </div>
        </div>
    );
}
