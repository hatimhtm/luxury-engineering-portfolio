"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check } from "@phosphor-icons/react/ssr";
import { hex, Solids, type Cam } from "@/components/world/solids";
import { clamp, mix } from "@/components/world/story";
import { rest, useScrub } from "@/components/world/useScrub";
import { useTone } from "@/components/world/useTone";
import Whole from "@/components/ui/Whole";
import { BOOK_CALL } from "@/lib/site";
import { AT, build, ease, GAP, number, plain, pool, scene, TONE, type Me } from "./crew";

/** when each place starts and ends, in windows scrolled since the scene stuck */
const S = [[0, 0.5], [1, 2.25], [2.7, 3.95], [4.4, 5.65], [6.1, 8]], END = 8.05, ALL = 8.65;
/** with less motion he stands at these places, one after the other */
const REST = [0, 2.2, 3.7, 5.4, 6.2, 6.62, 7.04, 7.7, 8.4];
export const WAYS = [
    { id: "app", title: "Build a whole app", say: "From the first screen to the App Store and Google Play: design, payments, the server behind it, and the release.", points: ["Native Swift and Kotlin", "App Review handled", "Notes and a clean handover"] },
    { id: "team", title: "Inside your team", say: "I take the empty seat: your repo, your tools, your rhythm. A written update every day, live on European mornings.", points: ["Git, Jira or Linear, Slack", "Small changes, early and often", "Paid by the month"] },
    { id: "job", title: "One well-scoped job", say: "A rejection from Apple, a slow screen, a move to a new system, one missing feature. The rest keeps running.", points: ["One problem, one result", "A date before I start", "Written up at the end"] },
];
const STEPS = [["A 30-minute call", "Your product, your users, the deadline."], ["A small first task", "Half a day of real work, before you commit."], ["The work", "An update every day, and a build you can open."], ["The handover", "Everything written down, the weak spots too."]];
type V3 = [number, number, number];
const TOP = [0, 1, 2, 3].map((i) => 0.34 + i * 0.22), STEP = (i: number): V3 => [AT[4] + (i - 1.5) * GAP, TOP[i], 0], AT4 = (i: number) => S[4][0] + 0.02 + i * 0.42;
/** the way he goes: from when, to when, from where, to where, how high */
const WAY: [number, number, V3, V3, number, number][] = [[0.5, 1.02, [0, 0, 0], [AT[1] - 1.45, 0, 0.75], 1.5, 3], [2.3, 3.12, [AT[1] - 1.45, 0, 0.75], [AT[2] + 0.55, 0.27, 0], 4.6, 1], [4, 4.5, [AT[2] + 0.55, 0.27, 0], [AT[3] - 2.2, 0.16, 0.72], 4.2, 1], [5.72, S[4][0] + 0.05, [AT[3] - 2.2, 0.16, 0.72], STEP(0), 4, 1], ...[0, 1, 2].map((i): [number, number, V3, V3, number, number] => [AT4(i) + 0.24, AT4(i) + 0.44, STEP(i), STEP(i + 1), 0.5, 1])];
function walk(T: number): Me { let me: Me = { x: 0, y: 0, z: 0, sq: 0, lean: 0, tilt: 0 }; for (const [a, b, f, t, h, n] of WAY) { if (T < a) break; const u = clamp((T - a) / (b - a)), e = n > 1 ? u : ease(u), v = (u * n) % 1 || (u >= 1 ? 1 : 0), air = 4 * v * (1 - v), land = T >= b ? Math.max(0, 1 - (T - b) / 0.07) : 0, crouch = n > 1 ? Math.max(0, 0.16 - air) : 0; me = { x: mix(f[0], t[0], e), y: mix(f[1], t[1], e) + air * h, z: mix(f[2], t[2], e), sq: Math.sin(land * Math.PI) * 0.24 + (u > 0 && u < 1 ? crouch : 0), lean: 0, tilt: u > 0 && u < 1 ? -0.22 * Math.sin(u * Math.PI) : 0 }; } return me; }

/** Services: one blue figure shows the three ways to work together, then the four steps of a project. */
export default function Walk() {
    const root = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), word = useRef<HTMLHeadingElement>(null), labels = useRef<(HTMLLIElement | null)[]>([]), E = useRef({ y: 0, w: 1, h: 1 }), wake = useRef(() => {}), [now, put] = useState(0), [step, setStep] = useState(0);
    useScrub(root, 0, (e, f) => {
        const y = f.calm ? rest(e - 1, REST) : e - 1; Object.assign(E.current, { y, w: f.w, h: f.h }); if (f.calm) wake.current(); put(y < 0.52 ? 0 : y > S[1][0] - 0.01 && y < S[1][1] - 0.02 ? 1 : y > S[2][0] + 0.26 && y < S[2][1] - 0.02 ? 2 : y > S[3][0] + 0.07 && y < S[3][1] - 0.02 ? 3 : y > S[4][0] - 0.01 && y < END - 0.06 ? 4 : y >= END - 0.06 ? 5 : -1); setStep(Math.max(0, Math.min(3, Math.floor((y - AT4(0) + 0.08) / 0.42 + 0.0)))); word.current!.style.transform = `translate3d(${(-clamp(y / 0.95, 0, 1.2) * f.w * 1.1).toFixed(1)}px,0,0)`;
    }, true);
    useTone(root, "walk", () => "light");
    useEffect(() => {
        const c = cv.current!, el = stage.current!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, phone0 = innerWidth < 960, s = new Solids(c, phone0 ? 1536 : 2048, 1.1, "services", () => { if (calm) wake.current(); }); s.idle = !calm; if (!s.ok && !s.reel) return; if (s.ok) build(s, phone0); s.tex(5, plain("#2fe08a")); const fam = getComputedStyle(word.current!).fontFamily, print = () => [1, 2, 3, 4].forEach((n) => s.tex(5 + n, number(n, fam))); print();
        const paint = pool(), ui = new Image(), cat = new Image(); ui.src = "/world/open/tubig.webp"; cat.src = "/world/cookie-delighted.svg"; let top: HTMLImageElement | null = null, ratio = 1, raf = 0, dead = false, seen = false, last = 0, t = 0; const st = { row: 0, turn: 0, boost: 0, hop: 0, run: 0 };
        const cam = (y: number, W: number, H: number): [Cam, number] => {
            const phone = W < 960, set: [number, number, number, number, number, number, number][] = phone ? [[0.02, 0.5, 0.18, 0.12, H * 0.355, 0.64, 0.45], [0, 1.5, -0.42, 0.12, Math.min(W * 0.265, H * 0.128), 0.5, 0.325], [0, 0.2, 0.92, 0.62, Math.min(W * 0.21, H * 0.1), 0.5, 0.33], [0, 1.3, -0.34, 0.14, Math.min(W * 0.196, H * 0.096), 0.5, 0.33], [0, 0.55, 0.22, 0.34, W * 0.38, 0.5, 0.47]] : [[0, 0.5, 0.2, 0.1, H * 0.56, 0.835, 0.56], [0, 1.55, -0.38, 0.12, H * 0.228, 0.72, 0.54], [0, 0.2, 0.5, 0.5, Math.min(W * 0.092, H * 0.165), 0.695, 0.55], [0, 1.4, -0.34, 0.14, Math.min(W * 0.108, H * 0.21), 0.73, 0.55], [0, 0.6, 0, 0.3, Math.min(W * 0.134, H * 0.235), 0.478, 0.545]];
            let k = 0, u = 0; for (let i = 0; i < 4; i++) { const a = S[i][1], b = S[i + 1][0]; if (y >= a) { k = i; u = clamp((y - a) / (b - a)); } } const e = ease(u), A = set[k], B = set[Math.min(4, k + 1)], m = (i: number) => mix(A[i], B[i], e), unit = m(4), fov = 0.42, from = AT[k], to = AT[Math.min(4, k + 1)]; let x = mix(from, to, e) + m(0), up = m(1); if (phone && y > S[4][0]) { const f = ease((y - S[4][0]) / 0.1), q = walk(y); x = q.x; up = mix(up, 0.55 + clamp((y - S[4][0]) / 1.5) * 0.55, f); } else if (phone && y > S[3][1]) x = mix(AT[3], STEP(0)[0], e);
            // he is never out of the picture: in the air the camera goes with him
            const him = walk(y), hold = mix(0.88, 0.62, ease(him.y / 1.6)), left = (m(5) * W * hold) / unit, right = ((1 - m(5)) * W * hold) / unit; x = Math.min(him.x + left, Math.max(him.x - right, x)); up = Math.max(up, him.y + 1.2 + 0.5 * clamp(him.y) - (m(6) * H - 112) / unit);
            return [{ x, y: up, z: 0, dist: H / 2 / Math.tan(fov / 2) / unit, az: m(2), el: m(3), fov, ox: m(5) * 2 - 1, oy: 1 - m(6) * 2 }, k + e];
        };
        const one = (y: number, W: number, H: number, dpr: number) => {
            const [C, k] = cam(y, W, H), p = S.map(([a, b]) => clamp((y - a) / (b - a))), me = walk(y), i = Math.min(3, Math.floor(k)), col = [0, 1, 2].map((q) => mix(mix(hex(TONE[i])[q], hex(TONE[i + 1])[q], ease(k - i)), [1, 0.945, 0.82][q], Math.sin(Math.PI * ease(k - i)) * 0.62)) as V3; // two strong colours meet over cream, never as mud
            el.style.backgroundColor = `rgb(${col.map((v) => Math.round(v * 255)).join()})`;
            const hopT = st.hop > 0 ? 1 - st.hop : 0, j = 4 * hopT * (1 - hopT); me.y += j * 0.55; me.sq += st.hop > 0.9 ? 0.12 : 0; const idle = Math.sin(t * 2.1); if (y < 0.5) { me.sq += 0.012 * idle; me.tilt += 0.03 * Math.sin(t * 1.3); }
            if (p[1] > 0.24 && p[1] < 0.98) { const q = ((p[1] - 0.24) / 0.062) % 1, big = p[1] > 0.8; me.y += (big ? 0.5 : 0.13) * Math.max(0, Math.sin(Math.PI * (big ? clamp((p[1] - 0.8) / 0.12) : q))) * (p[1] < 0.76 || big ? 1 : 0); } if (y > 3.12 && y < 4) { const u = st.row - Math.floor(st.row), w = u < 0.46 ? ease(u / 0.46) : 1 - ease((u - 0.46) / 0.54), on = ease((y - 3.12) / 0.1); me.tilt = mix(0.24, -0.26, w) * on; me.x += (u < 0.46 ? Math.sin((u / 0.46) * Math.PI) : 0) * 0.06 * 1.4 * on; me.y += Math.sin(t * 1.4) * 0.018; } if (y > END - 0.02) { const q = (t * 1.5) % 1; me.y += 4 * q * (1 - q) * 0.42 * ease((y - END) / 0.1); }
            const L = s.ok && p[1] > 0 && p[1] < 1.01 && k < 2 ? paint(ease((p[1] - 0.02) / 0.2), t, top) : null; if (L) s.tex(2, L);
            const list = scene({ p, t, row: st.row, turn: st.turn, me, near: (q) => Math.abs(k - q) < 0.96, lift: ratio }); s.place(y).camera(W, H, C).draw(dpr, list, { light: [-0.42, 1.2, 0.72], mid: [C.x + (W < 960 ? 0 : 0.2), 0.7, 0], span: k > 3.5 ? 4.2 : 3.6, ground: col, dark: 0.24, shade: [0.12, 0.08, 0.16], floor: 0 });
            labels.current.forEach((n, q) => { if (!n) return; if (W < 960) { n.style.transform = ""; return; } const [x, Y] = s.at(STEP(q)[0], 0, 0.75); n.style.transform = `translate3d(${x.toFixed(1)}px,${(Y + 26).toFixed(1)}px,0) translateX(-50%)`; });
        };
        const frame = (n: number) => { raf = 0; if (dead) return; const dt = last ? Math.min(0.05, (n - last) / 1000) : 1 / 60; last = n; t += dt; const { y, w, h } = E.current; st.boost *= Math.exp(-0.9 * dt); if (st.hop > 0) st.hop = Math.max(0, st.hop - dt * 1.9); st.row += dt * (y > 3.12 ? 0.62 : 0.4) * (1 + st.boost * 1.6); const want = y > S[3][0] + 0.64 * 1.25 ? 1 : 0; st.run += (want - st.run) * (1 - Math.exp(-3 * dt)); st.turn += dt * 0.75 * st.run * (1 + st.boost * 3); one(y, w, h, Math.min(devicePixelRatio || 1, w < 960 ? 2 : 1.75)); if (seen && !calm) raf = requestAnimationFrame(frame); else last = 0; };
        const go = () => { if (!raf && !dead && seen) raf = requestAnimationFrame(frame); }; wake.current = go;
        Promise.all([ui.decode(), cat.decode(), document.fonts?.ready]).then(() => { if (dead) return; top = ui; s.tex(3, ui); ratio = (cat.naturalHeight || 1) / (cat.naturalWidth || 1); const q = document.createElement("canvas"); q.width = 512; q.height = Math.round(512 * ratio); q.getContext("2d")!.drawImage(cat, 0, 0, q.width, q.height); s.tex(4, q); print(); go(); }).catch(() => {});
        const tap = (e: PointerEvent) => { if ((e.target as Element).closest("a,button")) return; st.boost = 1; if (!st.hop) st.hop = 1; if (!calm) s.reel?.hop(); }; el.addEventListener("click", tap as unknown as EventListener); const ob = new IntersectionObserver(([x]) => { seen = x.isIntersecting; last = 0; go(); }); ob.observe(el);
        return () => { dead = true; cancelAnimationFrame(raf); ob.disconnect(); el.removeEventListener("click", tap as unknown as EventListener); s.free(); };
    }, []);
    const jump = (i: number) => { const r = root.current!; scrollTo({ top: r.getBoundingClientRect().top + scrollY + innerHeight * (S[i + 1][0] + 0.02), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
    return (
        <section ref={root} className="walk" style={{ ["--all" as string]: ALL + 1 }} aria-label="Services">
            <div ref={stage} className="walk-stage">
                <h1 ref={word} className="walk-word display">Services</h1><canvas ref={cv} aria-hidden />
                <div className={`walk-first${now === 0 ? " is-on" : ""}`}><p>Three ways to work together. I&rsquo;m the blue one. Press me.</p><div>{WAYS.map((w, i) => <button key={w.id} type="button" tabIndex={now === 0 ? 0 : -1} onClick={() => jump(i)}><Whole>{w.title}</Whole></button>)}</div></div>
                {WAYS.map((w, i) => <section key={w.id} className={`walk-one${now === i + 1 ? " is-on" : now > i + 1 ? " is-past" : ""}`} aria-labelledby={`walk-${w.id}`}><h2 id={`walk-${w.id}`} className="display"><Whole>{w.title}</Whole></h2><p><Whole>{w.say}</Whole></p><ul>{w.points.map((x) => <li key={x}><Check size={20} weight="bold" aria-hidden />{x}</li>)}</ul></section>)}
                <section className={`walk-run${now === 4 ? " is-on" : ""}`} aria-labelledby="walk-run"><h2 id="walk-run" className="display">How a project runs</h2><ol>{STEPS.map(([a, b], i) => <li key={a} ref={(n) => { labels.current[i] = n; }} className={i === step ? "is-now" : i < step ? "is-past" : ""}><b><Whole>{a}</Whole></b><span>{b}</span></li>)}</ol></section>
                <div className={`walk-last${now === 5 ? " is-on" : ""}`}><p className="display">Tell me what you&rsquo;re building.</p><a href={BOOK_CALL} target="_blank" rel="noopener noreferrer" className="btn btn-accent" tabIndex={now === 5 ? 0 : -1}>Book a call <span className="dot"><ArrowUpRight size={15} weight="bold" /></span></a></div>
            </div>
        </section>
    );
}
