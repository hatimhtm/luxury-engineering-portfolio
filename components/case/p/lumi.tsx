"use client";
import { pacer } from "@/components/world/pacer";
import { useEffect, useRef, type CSSProperties } from "react";
import { ArrowCounterClockwise } from "@phosphor-icons/react";
import { clamp } from "@/components/world/story";
import { plain, sharp } from "../film";
import { Stage } from "./lumi-flat";
import type { Life, Set, Tick } from "../kit";
import { travel } from "../kit";
import { FILMS, card, film } from "./lumi-film";

/** out: the films that were refused, first yours, then the other seat's, and where the flame was put to them. on: the one that is left */
type S = { out: { id: number; x: number; y: number }[]; on: number | null; turn: number };
const step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, FACE = "Clash Display, ClashDisplay, sans-serif";
/** where things stand in the painted rooms, in parts of the picture: screen, closed curtain. Read from the 3D scene */
const PLAN = { pc: { ratio: 1.6, s: [0.2215, 0.1236, 0.7772, 0.6253], c: [0.0829, 0.0467, 0.8394], film: [1200, 676] }, ph: { ratio: 0.4621, s: [0.1553, 0.211, 0.8447, 0.4782], c: [0.0217, 0.1649, 0.8239], film: [740, 621] } };
/** the three posters on the screen, in parts of the screen */
export const POSTERS = (tall: boolean) => [0, 1, 2].map((i) => (tall ? { x: 0.022 + i * 0.327, y: 0.04, w: 0.302, h: 0.62 } : { x: 0.074 + i * 0.295, y: 0.06, w: 0.262, h: 0.7 }));

const V = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
const F = `#version 300 es
precision highp float; out vec4 o;
uniform vec2 uRes; uniform float uDpr, uOpen, uHouse, uPow, uT, uIn, uSink, uHush, uEnd; uniform vec4 uAt, uS, uC, uR[3]; uniform vec3 uLit, uB[3];
uniform sampler2D uRA, uRB, uCA, uCB, uF;
vec3 L(vec3 c){ return pow(max(c,0.),vec3(2.2)); }
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return n(p)*.5+n(p*2.1+7.)*.27+n(p*4.3+3.)*.15+n(p*9.1)*.08; }
float box(vec2 a, vec4 r, vec2 e){ vec2 q=smoothstep(r.xy-e,r.xy+e,a)*(1.-smoothstep(r.zw-e,r.zw+e,a)); return q.x*q.y; }
void main(){
  vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uDpr, r=(px-uAt.xy)/uAt.zw, d=uS.zw-uS.xy, s=(r-uS.xy)/d, e=.6/(uAt.zw*d);
  vec2 c=clamp(r,.003,.997); float far=length((r-c)*vec2(uAt.z/uAt.w,1.)), gone=exp(-far*7.);
  vec3 near=L(textureLod(uF,clamp(s,.04,.96),5.).rgb), lit=mix(near*1.5,uLit,.45)*uPow;
  vec3 col=(L(texture(uRA,c).rgb)*uHouse*1.25+L(texture(uRB,c).rgb)*lit*1.7*(1.-.9*box(s,vec4(-.03,-.05,1.03,1.05),vec2(.004))))*gone;
  vec2 w=s+vec2(sin(uT*7.3)*.0006,sin(uT*5.1)*.0011); vec3 f=L(texture(uF,w).rgb);
  float asp=(uAt.z*d.x)/(uAt.w*d.y);
  for(int i=0;i<3;i++){ if(uB[i].z<=0.) continue; vec4 q=uR[i]; if(s.x<q.x||s.x>q.z||s.y<q.y||s.y>q.w) continue; vec2 u=(s-uB[i].xy)*vec2(asp,1.); float a=length(u)*1.5+(fb(s*vec2(asp,1.)*9.+float(i)*13.)-.5)*.42, k=uB[i].z*1.95-.22, z=a-k;
    vec3 brown=f*mix(vec3(.05,.02,.01),vec3(1),smoothstep(.02,.26,z)); float ember=exp(-abs(z-.018)*46.)*(1.-smoothstep(.93,1.,uB[i].z)); f=mix(vec3(.004,.002,.002),brown,smoothstep(-.012,.012,z))+vec3(3.4,1.05,.18)*ember*(.7+.5*n(s*60.+uT*6.)); }
  float vg=1.-.34*pow(clamp(length((s-.5)*vec2(1.25,1.1)),0.,1.),2.6); float grain=(h(px+fract(uT)*91.)-.5)*.05;
  col=mix(col,f*vg*uPow*(1.+grain)+L(texture(uRA,c).rgb)*uHouse*.2,box(s,vec4(0,0,1,1),e));
  // the curtain: pushed to the sides, its folds close up, and its foot follows a little late
  float v=(r.y-uC.y)/(uC.z-uC.y);
  if(uOpen<.999&&v>-.06&&v<1.1){ float m=.5, side=step(m,r.x), x=side>.5?1.-r.x:r.x, t=(x-uC.x)/(m-uC.x), late=clamp(uOpen-v*v*.13*sin(3.1416*uOpen),0.,1.), g=1.012-late*1.02+sin(v*5.+uOpen*9.)*.008*sin(3.1416*uOpen);
    if(t>-.02&&t<g&&g>.02){ float u=t/g; vec2 q=vec2(mix(uC.x,m,min(u,.996)),r.y); vec4 A=texture(uCA,q), B=texture(uCB,q); float fold=dot(B.rgb,vec3(.4)); vec2 sp=s+vec2((fold-.25)*.028,(fold-.25)*.012); vec3 lamp=L(textureLod(uF,clamp(sp,.001,.999),.8).rgb)*box(sp,vec4(0,0,1,1),vec2(.012,.02))*uPow; float deep=mix(1.,.72+.4*fold*2.,1.-g);
      vec3 cl=(L(A.rgb)*uHouse*1.3+L(B.rgb)*(lamp*2.3+lit*.05))*deep; col=mix(col,cl,A.a*smoothstep(0.,.012,g-t)); } }
  // light on its way from the projector, and the dust in it
  vec2 P=vec2(.5,-.62); float beam=0.; for(int i=0;i<4;i++){ float k=.52+float(i)*.15; vec2 q=(r-mix(P,uS.xy,k))/(d*k); beam+=box(q,vec4(0,0,1,1),vec2(.16))*.25/(k*k); } beam=mix(beam,exp(-px.y/uRes.y*uDpr*2.6)*1.3,uSink);
  col+=uLit*beam*uPow*(.016+.010*fb(r*vec2(3.,5.)+vec2(uT*.05,-uT*.03)));
  for(int i=0;i<2;i++){ float z=46.+float(i)*38.; vec2 g=px/z+vec2(sin(uT*.11+float(i))*.7,-uT*(.035+.02*float(i))); vec2 id=floor(g), a=fract(g)-.5-(vec2(h(id),h(id+9.1))-.5)*.7; float on=step(.72,h(id+3.3)); col+=uLit*on*beam*uPow*.55*smoothstep(1.5/z,.2/z,length(a))*(.4+.6*sin(uT*.8+h(id)*40.)); }
  float y=px.y/(uRes.y/uDpr), xx=(px.x/(uRes.x/uDpr)-.5)*uRes.x/uRes.y; col*=1.-uHush*.8*(1.-smoothstep(.05,.27,y));
  // further down, under the beam: only its light is left
  float veil=exp(-pow(max(y+.06,0.)*1.9,1.5))*exp(-xx*xx*1.1)*(.62+.6*fb(vec2(xx*2.4+uT*.03,y*2.2-uT*.045))); col*=1.-uSink; col+=(uLit*uPow*.115+vec3(.5,.24,.09)*uEnd*.2)*veil*uSink; col*=uIn;
  col=col/(1.+col*.16); col=pow(col,vec3(1./2.2)); col+=(h(px*1.7+fract(uT*3.))-.5)/190.; o=vec4(col,1.);
}`;

function World({ s, tick }: { s: S; tick: Tick }) {
    const room = useRef<HTMLDivElement>(null), now = useRef(s), wake = useRef(() => {}); now.current = s;
    useEffect(() => { wake.current(); }, [s]);
    useEffect(() => {
        const el = room.current!, page = el.closest<HTMLElement>(".case")!, stage = page.querySelector<HTMLElement>(".case-stage")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, narrow = matchMedia("(max-width: 959.98px)").matches, cv = document.createElement("canvas");
        cv.className = "lu-screen"; el.appendChild(cv); const G = cv.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" }), pl = plain(cv, G), flat = pl && new Stage(), gl = pl ? null : G;
        const kind = narrow ? "ph" : "pc", plan = PLAN[kind], paper = document.createElement("canvas"), g = paper.getContext("2d")!; [paper.width, paper.height] = plan.film; const FW = paper.width, FH = paper.height, small = [0, 1, 2].map(() => { const c = document.createElement("canvas"); c.width = Math.round(FW * POSTERS(narrow)[0].w); c.height = Math.round(FH * POSTERS(narrow)[0].h); return c; });
        const Fr = { a: 0, q: 0, p: 0, w: 1, h: 1, tall: narrow }; let raf = 0, seen = true, dead = false, last = 0, t = 0, ready = 0, open = calm ? 1 : 0, inn = 0, house = 1, grow = 0, since = 0, odd = 0, turn = now.current.turn, went = -1, sink = 0; const burn = [0, 0, 0], lit = [1, 0.6, 0.24];
        const seats = page.querySelector<HTMLElement>(".lu-seats")!, sc = seats.querySelector("canvas")!, sg = sc.getContext("2d")!, pics: Record<string, HTMLImageElement> = {}; const css = getComputedStyle(page), face = `${css.getPropertyValue("--font-clash").trim() || FACE}, sans-serif`;
        let U: Record<string, WebGLUniformLocation | null> = {}, tex: WebGLTexture;
        const make = (unit: number) => { const x = gl!.createTexture()!; gl!.activeTexture(gl!.TEXTURE0 + unit); gl!.bindTexture(gl!.TEXTURE_2D, x); for (const [k, v] of [[gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE], [gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE], [gl!.TEXTURE_MAG_FILTER, gl!.LINEAR], [gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR]]) gl!.texParameteri(gl!.TEXTURE_2D, k, v); gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, 1, 1, 0, gl!.RGBA, gl!.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0])); gl!.generateMipmap(gl!.TEXTURE_2D); return x; };
        if (gl) {
            const pr = gl.createProgram()!; for (const [k, src] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]] as const) { const x = gl.createShader(k)!; gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(x)); gl.attachShader(pr, x); } gl.linkProgram(pr); gl.useProgram(pr);
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const at = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
            for (const k of ["uRes", "uDpr", "uOpen", "uHouse", "uPow", "uT", "uIn", "uSink", "uHush", "uEnd", "uAt", "uS", "uC", "uLit", "uR", "uB"]) U[k] = gl.getUniformLocation(pr, k);
            ["uRA", "uRB", "uCA", "uCB", "uF"].forEach((k, i) => { gl.uniform1i(gl.getUniformLocation(pr, k), i); const x = make(i); if (i === 4) tex = x; }); gl.uniform4fv(U.uS, plan.s); gl.uniform4f(U.uC, plan.c[0], plan.c[1], plan.c[2], 0);
        }
        const need = ["room-house", "room-light", "curtain-house", "curtain-light", "seats-house", "seats-light"]; need.forEach((k, i) => { const m = new Image(); m.decoding = "async"; m.onload = () => { if (dead) return; pics[k] = m; if (gl && i < 4) { gl.activeTexture(gl.TEXTURE0 + i); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m); gl.generateMipmap(gl.TEXTURE_2D); } if (i === 4) { sc.width = m.naturalWidth; sc.height = m.naturalHeight; } ready++; go(); }; m.src = `/world/case/lu-${kind}-${k}.webp`; });
        Promise.all([document.fonts.load('700 40px "Lumi Film"', "Harbor"), document.fonts.load(`700 40px ${face}`, "Lumi")]).then(() => { ready++; go(); }, () => { ready++; go(); });

        const paint = () => {
            const { a } = Fr, st = now.current, roll = step(0.2, 0.52, a) * FH * 1.05; g.fillStyle = "#120b0c"; g.fillRect(0, 0, FW, FH);
            if (roll > 1) {
                const P = POSTERS(narrow), y0 = FH * 1.05 - roll, live = grow < 0.004; if (live && ready > 6) { const i = odd++ % 3, c = small[i].getContext("2d")!; for (const j of went < 0 ? [0, 1, 2] : [i]) { const x = small[j].getContext("2d")!; if (burn[j] < 0.02) { x.clearRect(0, 0, small[j].width, small[j].height); film(x, j, 0, 0, small[j].width, small[j].height, t + 3 + j, 0, 0); } } went = 1; void c; }
                P.forEach((r, i) => { if (burn[i] >= 1) return; if (st.on === i && grow > 0.004) { const k = grow, m = (x: number, y: number) => x + (y - x) * k; film(g, i, m(r.x, 0) * FW, y0 + m(r.y, 0) * FH, m(r.w, 1) * FW, m(r.h, 1) * FH, t + 3 + i, k, since); } else if (grow < 0.5 || st.on === null) g.drawImage(small[i], r.x * FW, y0 + r.y * FH); });
            }
            if (roll < FH * 1.04) card(g, FW, FH, -roll, t, face);
            if (gl) { gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paper); gl.generateMipmap(gl.TEXTURE_2D); }
        };
        let flip = false, key = "";
        const pace = pacer(); const draw = (n: number) => {
            raf = 0; const dt = last ? Math.min(0.05, (n - last) / 1000) : 1 / 60; last = n; if (!calm) t += dt; const { a, q, w, h } = Fr, st = now.current, tall = narrow;
            if (st.turn !== turn) { turn = st.turn; burn.fill(0); grow = 0; since = 0; went = -1; }
            if (ready >= need.length + 1) { inn = calm ? 1 : Math.min(1, inn + dt / 0.8); if (inn > 0.55) open = Math.min(1, open + dt / 2.5); }
            // the evening: what is refused burns, what is left grows, and then the lamps go down
            st.out.forEach((o) => { burn[o.id] = calm ? 1 : Math.min(1, burn[o.id] + dt / (0.9 + 1.5 * (1 - burn[o.id]))); }); if (st.on !== null) { grow = calm ? 1 : Math.min(1, grow + dt / 1.25); since += dt; } const big = step(0, 1, grow), dark = st.on !== null ? step(0.25, 1, grow) : 0, end = step(0.84, 0.97, q);
            const wantHouse = (1 - step(0.1, 0.9, open) * 0.62) * (1 - dark) * (1 - sink) + end * 0.8; house += (wantHouse - house) * (calm ? 1 : 1 - Math.exp(-2.6 * dt));
            // light of the picture, as the room receives it
            const flick = 1 + (calm ? 0 : 0.035 * Math.sin(t * 23) + 0.03 * Math.sin(t * 9.7)), onCard = 1 - step(0.25, 0.5, a), want = [0, 0, 0], left = [0, 1, 2].map((i) => 1 - burn[i]); FILMS.forEach((f, i) => { const k = st.on === i ? 0.3 + big * 0.75 : (0.3 + (burn[i] > 0 && burn[i] < 1 ? 0.35 : 0)) * left[i] * (st.on === null ? 1 : 1 - big); f.light.forEach((v, j) => { want[j] += v * k; }); }); [1, 0.62, 0.22].forEach((v, j) => { want[j] = (want[j] * (1 - onCard) + v * 1.05 * onCard) * flick; lit[j] += (want[j] - lit[j]) * (calm ? 1 : 1 - Math.exp(-9 * dt)); });
            // the camera: from the back row to the screen, then down, where the light still falls
            const gone = q * travel(page), story = step(0, h * 0.9, gone), k = step(0.05, 0.62, a), sw0 = tall ? w * 0.93 : Math.min(w * 0.64, h * 1.02), asp = ((plan.s[2] - plan.s[0]) * plan.ratio) / (plan.s[3] - plan.s[1]), /* on a laptop the screen gives its title the room it needs above it */ low = Math.max(h * 0.232, 212), sw1 = tall ? w * 0.945 : Math.min(w * 0.6, h * 0.9, (h * 0.72 - low) * asp), sw = sw0 + (sw1 - sw0) * k, sh = sw / asp, top0 = tall ? h * 0.262 : h * 0.135, top1 = tall ? 190 + (h - 700) * 0.12 : low, sx = (w - sw) / 2, sy = top0 + (top1 - top0) * k, rw = sw / (plan.s[2] - plan.s[0]), rh = rw / plan.ratio;
            sink = step(h * 0.3, h * 0.95, gone); const kk = `${sx.toFixed(1)} ${sy.toFixed(1)} ${sw.toFixed(1)}`; if (kk !== key) { key = kk; const z = page.style; z.setProperty("--sx", `${sx.toFixed(1)}px`); z.setProperty("--sy", `${sy.toFixed(1)}px`); z.setProperty("--sw", `${sw.toFixed(1)}px`); z.setProperty("--sh", `${sh.toFixed(1)}px`); }
            const seat = tall ? 0.735 + k * 0.03 + story * 0.05 : 0.6 + k * 0.15 + story * 0.07; seats.style.transform = `translate3d(0,${(seat * h).toFixed(1)}px,0) scale(${(1 + k * 0.06).toFixed(4)})`;
            flip = !flip; if (flip || calm || n === 0) {
                if (sink < 1 || !gl) paint();
                if (ready > 5 && pics["seats-house"] && pics["seats-light"]) { const W = sc.width, H = sc.height; sg.globalAlpha = 1; sg.globalCompositeOperation = "copy"; sg.drawImage(pics["seats-light"], 0, 0); sg.globalCompositeOperation = "multiply"; const c = lit.map((v) => Math.round(255 * Math.min(1, v * 1.15) ** 0.4545 * inn)); sg.fillStyle = `rgb(${c.join()})`; sg.fillRect(0, 0, W, H); sg.globalCompositeOperation = "destination-in"; sg.drawImage(pics["seats-light"], 0, 0); sg.globalCompositeOperation = "lighter"; sg.globalAlpha = Math.min(1, Math.max(0, house) ** 0.4545) * 0.86 * inn; sg.drawImage(pics["seats-house"], 0, 0); }
            }
            if (gl) {
                const dpr = pace(w, Math.min(window.devicePixelRatio || 1, tall ? 1.6 : 1.5)), W = Math.round(w * dpr), H = Math.round(h * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); }
                gl.uniform2f(U.uRes, W, H); gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uOpen, step(0, 1, open)); gl.uniform1f(U.uHouse, Math.max(0, house)); gl.uniform1f(U.uPow, step(0.2, 0.9, inn)); gl.uniform1f(U.uT, t % 500); gl.uniform1f(U.uIn, inn); gl.uniform1f(U.uSink, sink); gl.uniform1f(U.uHush, tall ? 0.62 + 0.3 * k : k * 0.9); gl.uniform1f(U.uEnd, end); gl.uniform4f(U.uAt, sx - plan.s[0] * rw, sy - Math.min(gone, h * 1.6) - plan.s[1] * rh, rw, rh); gl.uniform3f(U.uLit, lit[0], lit[1], lit[2]);
                const P = POSTERS(narrow), R: number[] = [], B: number[] = []; P.forEach((r, i) => { R.push(r.x, r.y, r.x + r.w, r.y + r.h); const o = st.out.find((x) => x.id === i); B.push(r.x + r.w * (o?.x ?? 0.5), r.y + r.h * (o?.y ?? 0.5), o && burn[i] < 1 ? burn[i] : 0); }); gl.uniform4fv(U.uR, R); gl.uniform3fv(U.uB, B); gl.drawArrays(gl.TRIANGLES, 0, 3);
            }
            else if (pl && flat && ready > 3) { const P = POSTERS(narrow); pl.size(w, h, sharp(w, h)); flat.draw(pl.c, w, h, pics, paper, { open: step(0, 1, open), house: Math.max(0, house), pow: step(0.2, 0.9, inn), t, inn, sink, hush: tall ? 0.62 + 0.3 * k : k * 0.9, end, at: [sx - plan.s[0] * rw, sy - Math.min(gone, h * 1.6) - plan.s[1] * rh, rw, rh], s: plan.s, c: plan.c, lit, burn: P.map((r, i) => { const o = st.out.find((x) => x.id === i); return { ...r, bx: r.x + r.w * (o?.x ?? 0.5), by: r.y + r.h * (o?.y ?? 0.5), k: o && burn[i] < 1 ? burn[i] : 0 }; }) }); }
            if (!calm) go(); else if (inn < 1 && ready >= need.length + 1) go();
        };
        const go = () => { if (!raf && seen && !dead) raf = requestAnimationFrame(draw); }; wake.current = go;
        const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = 0; go(); } else { cancelAnimationFrame(raf); raf = 0; } }); io.observe(el);
        const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); Object.assign(Fr, { a, q, p, w: f.w, h: f.h }); go(); };
        return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); tick.current = was; wake.current = () => {}; gl?.getExtension("WEBGL_lose_context")?.loseContext(); pl?.off(); cv.remove(); };
    }, [tick]);
    return <div ref={room} className="lu-room" />;
}
const Front = () => <div className="lu-seats"><canvas /></div>;

function Try({ s, set }: { s: S; set: Set<S> }) {
    const late = useRef<number[]>([]), wait = (ms: number, f: () => void) => late.current.push(window.setTimeout(f, ms)); useEffect(() => () => late.current.forEach(clearTimeout), []);
    const mine = s.out[0], theirs = s.out[1], left = s.on === null ? null : FILMS[s.on];
    const refuse = (id: number, x: number, y: number) => {
        if (mine) return; const other = (id + 1 + (s.turn % 2)) % 3, on = 3 - id - other, turn = s.turn;
        set((o) => ({ ...o, out: [{ id, x, y }] })); wait(2500, () => set((o) => (o.turn === turn ? { ...o, out: [...o.out, { id: other, x: 0.62, y: 0.3 }] } : o))); wait(4700, () => set((o) => (o.turn === turn ? { ...o, on } : o)));
    };
    const again = () => { late.current.forEach(clearTimeout); late.current = []; set((o) => ({ out: [], on: null, turn: o.turn + 1 })); };
    return (
        <div className={`lu-play${left ? " is-on" : ""}`}>
            <div className="lu-films" role="group" aria-label="Three films">{POSTERS(false).map((r, i) => { const t = POSTERS(true)[i], gone = s.out.some((o) => o.id === i); return (
                <button key={`${s.turn}-${i}`} type="button" disabled={!!mine} className={gone ? "is-gone" : ""} aria-label={`Refuse ${FILMS[i].name}`} style={{ "--x": r.x, "--y": r.y, "--w": r.w, "--h": r.h, "--tx": t.x, "--ty": t.y, "--tw": t.w, "--th": t.h } as CSSProperties}
                    onClick={(e) => { const b = e.currentTarget.getBoundingClientRect(), k = e.detail > 0; refuse(i, k ? clamp((e.clientX - b.left) / b.width) : 0.5, k ? clamp((e.clientY - b.top) / b.height) : 0.5); }} />); })}</div>
            <p className="lu-sub" role="status">{left ? <span key="c">Tonight, then: {left.name}.</span> : theirs ? <span key="b"><b>The other seat</b>{FILMS[theirs.id].no}</span> : mine ? <span key="a"><b>The other seat</b>Fine. My turn.</span> : <span key="0">Which one can you not face tonight?</span>}</p>
            <button type="button" className="lu-again" onClick={again} tabIndex={left ? 0 : -1} aria-hidden={!left}><ArrowCounterClockwise size={20} weight="bold" />Another evening</button>
        </div>
    );
}
const life: Life<S> = { first: { out: [], on: null, turn: 0 }, World, Front, Try, Open: () => null, shots: [{ src: "/world/case/lu-pick.webp", say: "The real thing: three films, one veto each." }, { src: "/world/case/lu-wrap.webp", say: "In December it plays your year back to you." }, { src: "/world/case/lu-door.webp", say: "The doorman, when you are not one of the two." }] };
export default life;
