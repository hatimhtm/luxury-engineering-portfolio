"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, type CSSProperties } from "react";
import { clamp } from "@/components/world/story";
import type { Life, Set, Tick } from "../kit";
import { sized } from "../kit";

type S = { lit: number; hung: number };
/** middle across and down, and height, all as parts of the window: first as the page opens, then as they hang to be moved */
type At = [number, number, number, number, number, number];
const ART: { n: string; title: string; how: string; shape: number; frame: string; wide: At; tall?: At }[] = [
    { n: "the-muse", title: "The Muse", how: "Mixed media on canvas", shape: 900 / 913, frame: "gold", wide: [.5, .352, .42, .63, .415, .56], tall: [.5, .345, .30, .355, .315, .31] },
    { n: "red-bridge", title: "The Red Bridge", how: "Watercolor", shape: 1100 / 781, frame: "oak", wide: [.262, .25, .20, .336, .262, .25], tall: [.235, .60, .155, .255, .60, .16] },
    { n: "two-swimmers", title: "Two Swimmers", how: "Watercolor", shape: 820 / 1068, frame: "white", wide: [.09, .335, .34, .116, .325, .36], tall: [.0, .255, .22, .71, .642, .165] },
    { n: "pink-floats", title: "Pink Floats", how: "Watercolor and ink", shape: 820 / 1088, frame: "white", wide: [.742, .30, .30, .895, .315, .34], tall: [1, .27, .22, .85, .235, .19] },
    { n: "garden-reverie", title: "Garden Reverie", how: "Watercolor", shape: 820 / 1076, frame: "black", wide: [.912, .365, .39, .895, .765, .36], tall: [.79, .606, .16, .885, .452, .195] },
    { n: "meadow", title: "Meadow Song", how: "Acrylic on canvas", shape: 1200 / 900, frame: "oak", wide: [.262, .497, .155, .535, .85, .21] },
];
/** when each one sets off and arrives, so that two never want the same place; and which ones pass behind the others */
const WHEN = [[0, 1], [0, 1], [0, 1], [0.42, 1], [0, 0.66], [0, 1]], UNDER = [2, 5];
const World = () => <div className="mc-room"><i className="mc-pool" /><i className="mc-floor" /></div>;

/** A wall in the evening. One lamp, and it goes where the hand goes. */
function Open({ s, set, tick }: { s: S; set: Set<S>; tick: Tick }) {
    const wall = useRef<HTMLDivElement>(null), pics = useRef<(HTMLButtonElement | null)[]>([]), dark = useRef<HTMLElement>(null), warm = useRef<HTMLElement>(null), tag = useRef<HTMLParagraphElement>(null), lit = useRef(s.lit), put = useRef(set); put.current = set;
    useEffect(() => {
        const box = wall.current!, calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches, near = <T extends HTMLElement>(q: string, p: HTMLElement) => p.querySelector<T>(q)!;
        const P = ART.map((_, i) => ({ el: pics.current[i]!, shade: near<HTMLElement>(".mc-shade", pics.current[i]!), x: 0, y: 0, vx: 0, vy: 0, dx: 0, dy: 0, turn: 0, tv: 0, up: 0, h: 0 }));
        const L = { x: 0, y: 0, vx: 0, vy: 0, to: 0, px: NaN, py: NaN, on: 0 }; let w = 1, h = 1, tall = false, a = 0, raf = 0, seen = false, last = 0, born = 0, held = -1, gx = 0, gy = 0, top = 5, wait = 0, started = false;
        const size = () => { w = box.clientWidth; h = box.clientHeight; tall = w < h * 0.8; ART.forEach((x, i) => { const at = tall ? x.tall : x.wide, el = P[i].el; el.hidden = !at; if (!at) return; const H = Math.max(at[2], at[5]) * h; P[i].h = H; el.style.width = `${(H * x.shape).toFixed(1)}px`; el.style.height = `${H.toFixed(1)}px`; }); started = false; };
        const light = (i: number) => { if (lit.current === i) return; lit.current = i; put.current((o) => ({ ...o, lit: i })); };
        const goal = (i: number, k: number) => { const at = (tall ? ART[i].tall : ART[i].wide)!, m = (n: number) => at[n] + (at[n + 3] - at[n]) * k; if (!tall) return [m(0) * w, m(1) * h, (m(2) * h) / P[i].h]; const f0 = Math.min(1, Math.max(0.6, (0.47 - (w / h - 1.6) * 0.27) / 0.46)), f = f0 + (Math.min(1, (0.785 - 164 / h) / 0.61) - f0) * k; /* on a short phone the wall draws in, so nothing hangs over the words */ return [m(0) * w, (0.115 + (m(1) - 0.115) * f) * h, (m(2) * h * f) / P[i].h]; };
        const step = (t: number) => {
            raf = 0; if (!seen) return; const dt = last ? Math.min(0.04, (t - last) / 1000) : 1 / 60; last = t; if (!born) born = t;
            const k = a * a * (3 - 2 * a), pace = (i: number) => { const u = clamp((a - WHEN[i][0]) / (WHEN[i][1] - WHEN[i][0])); return u * u * (3 - 2 * u); }; let best = -1, far = 1e9;
            P.forEach((p, i) => {
                if (p.el.hidden) return; const [x, y, z] = goal(i, pace(i)), X = held === i ? gx : x + p.dx * w * k, Y = held === i ? gy : y + p.dy * h * k, was = p.vx;
                if (!started || calm) { p.x = X; p.y = Y; p.vx = p.vy = 0; } else { const f = held === i ? 520 : 190, c = held === i ? 38 : 24; p.vx += (f * (X - p.x) - c * p.vx) * dt; p.vy += (f * (Y - p.y) - c * p.vy) * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
                // it hangs from its string, so it swings when it is carried and comes to rest when it is left
                if (!calm) { p.tv += (-62 * p.turn - 5.4 * p.tv - ((p.vx - was) / dt) * (held === i ? 0.0085 : 0.004)) * dt; p.turn = clamp(p.turn + p.tv * dt, -11, 11); }
                p.up += ((held === i ? 1 : 0) - p.up) * (1 - Math.exp(-14 * dt));
                p.el.style.transform = `translate3d(${(p.x - sized(p.el).wide / 2).toFixed(2)}px,${(p.y - (z * 0.57 - 0.07) * p.h).toFixed(2)}px,0) scale(${(z * (1 + p.up * 0.035)).toFixed(4)}) rotate(${p.turn.toFixed(3)}deg)`;
                p.shade.style.transform = `translate3d(${clamp((p.x - L.x) * 0.055, -34, 34).toFixed(1)}px,${(clamp((p.y - L.y) * 0.055, -14, 30) + 14 + p.up * 22).toFixed(1)}px,0)`;
                const lx = Number.isNaN(L.px) ? NaN : L.px, d = Number.isNaN(lx) ? 1e9 : Math.hypot(Math.max(0, Math.abs(L.px - p.x) - (sized(p.el).wide * z) / 2), Math.max(0, Math.abs(L.py - p.y) - (p.h * z) / 2)); if (d < far) { far = d; best = i; }
            });
            started = true;
            if (held >= 0) { L.to = held; light(held); } else if (best >= 0 && far < 40) { L.to = best; light(best); }
            else if (Number.isNaN(L.px) && !calm && t - born > 2600 && t > wait) { wait = t + 3400; const n = ART.length; let j = L.to; do j = (j + 1) % n; while (P[j].el.hidden); L.to = j; light(j); }
            const m = P[L.to], free = !Number.isNaN(L.px) && held < 0, tx = free ? L.px * 0.75 + m.x * 0.25 : m.x, ty = free ? L.py * 0.75 + m.y * 0.25 : m.y;
            if (calm || !L.on) { L.x = tx; L.y = ty; } else { const f = held >= 0 ? 120 : free ? 70 : 9, c = 2 * Math.sqrt(f); L.vx += (f * (tx - L.x) - c * L.vx) * dt; L.vy += (f * (ty - L.y) - c * L.vy) * dt; L.x += L.vx * dt; L.y += L.vy * dt; }
            L.on = calm ? 1 : clamp((t - born - 250) / 900) || 0.001; const at = `translate3d(${L.x.toFixed(1)}px,${L.y.toFixed(1)}px,0) scale(var(--z))`; dark.current!.style.transform = at; warm.current!.style.transform = at; warm.current!.style.opacity = String(L.on);
            const q = P[lit.current], z = goal(lit.current, pace(lit.current))[2]; tag.current!.style.transform = `translate3d(${clamp(q.x, sized(tag.current!).wide / 2 + 12, w - sized(tag.current!).wide / 2 - 12).toFixed(1)}px,${(q.y + (q.h * z) / 2 + 18).toFixed(1)}px,0) translateX(-50%)`;
            raf = requestAnimationFrame(step);
        };
        const go = () => { if (seen && !raf) { last = 0; raf = requestAnimationFrame(step); } };
        const over = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; const r = box.getBoundingClientRect(); L.px = e.clientX - r.left; L.py = e.clientY - r.top; }, out = () => { L.px = L.py = NaN; wait = performance.now() + 2600; };
        // a short press lifts it, as on a phone's own home screen, and so does a move to the side; a quick swipe up or down still scrolls the page
        const down = (e: PointerEvent) => { const i = pics.current.indexOf((e.target as HTMLElement).closest("button") as HTMLButtonElement); if (i < 0 || e.button || a < 0.5 || held >= 0) return; const p = P[i], r = box.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, ox = x0 - r.left - p.x, oy = y0 - r.top - p.y;
            const lift = () => { if (held >= 0) return; clearTimeout(arm); held = i; gx = p.x; gy = p.y; p.el.style.zIndex = String(++top); p.el.classList.add("is-held"); if (e.pointerType !== "mouse") navigator.vibrate?.(8); }, arm = window.setTimeout(lift, e.pointerType === "mouse" ? 0 : 260); if (e.pointerType === "mouse") { p.el.setPointerCapture(e.pointerId); lift(); }
            const move = (m: PointerEvent) => { if (held !== i) { const dx = Math.abs(m.clientX - x0), dy = Math.abs(m.clientY - y0); if (dx > 8 && dx > dy) lift(); else { if (dy > 10) clearTimeout(arm); return; } } gx = clamp(m.clientX - r.left - ox, 20, w - 20); gy = clamp(m.clientY - r.top - oy, h * 0.12, h * 0.94); }, up = () => { clearTimeout(arm); p.el.removeEventListener("pointermove", move); p.el.removeEventListener("pointerup", up); p.el.removeEventListener("pointercancel", up); p.el.classList.remove("is-held"); if (held !== i) return; const [x, y] = goal(i, 1), far = Math.hypot(gx - x - p.dx * w, gy - y - p.dy * h); p.dx = (gx - x) / w; p.dy = (gy - y) / h; held = -1; wait = performance.now() + 5200; if (far > 24) put.current((o) => ({ ...o, hung: o.hung + 1 })); };
            p.el.addEventListener("pointermove", move); p.el.addEventListener("pointerup", up); p.el.addEventListener("pointercancel", up); };
        const keep = (e: TouchEvent) => { if (held >= 0 && e.cancelable) e.preventDefault(); };
        const key = (e: KeyboardEvent) => { const i = pics.current.indexOf(document.activeElement as HTMLButtonElement), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (i < 0 || !d) return; e.preventDefault(); P[i].dx += d[0] * 0.03; P[i].dy += d[1] * 0.03; L.to = i; L.px = NaN; light(i); wait = performance.now() + 5200; go(); };
        const was = tick.current; tick.current = (p, x, q, f) => { was?.(p, x, q, f); a = x; go(); };
        const ro = new ResizeObserver(() => { size(); go(); }); ro.observe(box); const io = new IntersectionObserver(([x]) => { seen = x.isIntersecting; go(); }); io.observe(box);
        const hold = box.closest<HTMLElement>(".case-held")!; hold.addEventListener("pointermove", over); hold.addEventListener("pointerleave", out); box.addEventListener("pointerdown", down); box.addEventListener("touchmove", keep, { passive: false }); box.addEventListener("keydown", key);
        return () => { cancelAnimationFrame(raf); seen = false; ro.disconnect(); io.disconnect(); tick.current = was; hold.removeEventListener("pointermove", over); hold.removeEventListener("pointerleave", out); box.removeEventListener("pointerdown", down); box.removeEventListener("touchmove", keep); box.removeEventListener("keydown", key); };
    }, [tick]);
    const now = ART[s.lit];
    return (
        <div ref={wall} className="mc-wall">
            <i ref={warm} className="mc-lamp is-warm" />
            {ART.map((x, i) => <button key={x.n} type="button" ref={(e) => { pics.current[i] = e; }} className={`mc-pic is-${x.frame}`} aria-label={`${x.title}, ${x.how}. Drag it, or move it with the arrow keys`} style={{ zIndex: UNDER.includes(i) ? 1 : 2 } as CSSProperties}><i className="mc-shade" /><svg className="mc-string" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden><path d="M8 20 50 2 92 20" /></svg><i className="mc-nail" /><img src={`/world/art-${x.n}.webp`} alt="" draggable={false} /></button>)}
            <i ref={dark} className="mc-lamp is-dark" />
            <p ref={tag} className="mc-tag" aria-hidden><b>{now.title}</b>{now.how}</p>
        </div>
    );
}
const Try = ({ s }: { s: S }) => <p className="mc-say" role="status"><span>{ART[s.lit].title}, {ART[s.lit].how.toLowerCase()}. </span>{s.hung === 0 ? "Press one, and move it." : s.hung === 1 ? "One moved. The wall is yours." : s.hung < 5 ? `${s.hung} moved.` : "You have an eye for this."}</p>;
const life: Life<S> = { first: { lit: 0, hung: 0 }, World, Open, Try, shots: [{ src: "/world/open/mcallister.webp", say: "The first words, with a painting inside them." }, { src: "/world/case/mc-list.webp", say: "The collection, sorted by subject." }, { src: "/world/case/mc-big.webp", say: "One work, large, with nothing around it." }] };
export default life;
