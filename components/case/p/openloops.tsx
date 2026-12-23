"use client";

import { useEffect, useRef } from "react";
import { clamp } from "@/components/world/story";
import type { Life, Set, Tick } from "../kit";
import { sized, travel } from "../kit";
import { BIG, Dominoes, write, type Shot } from "./dominoes";
/** where the words end above the block in the window it was filmed in */ const FOOT = 294;

const mix = (a: number, b: number, t: number) => a + (b - a) * t, step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
type S = { mode: "ask" | "yes" | "no" | "run" }; const live = { yes: () => {}, no: () => {}, again: () => {} }, AMBER: [number, number, number] = [1, 0.761, 0.2];

/** at the foot, a line of dominoes falls with the page and stops before the last one */
function World({ tick }: { s: S; tick: Tick }) {
    const room = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const el = room.current!, page = el.closest<HTMLElement>(".case")!, stage = page.querySelector<HTMLElement>(".case-stage")!, cv = document.createElement("canvas"); cv.className = "ol-foot"; el.append(cv); const c = cv.getContext("2d")!; let key = "", F = { w: 0, h: 0, gone: 0, q: 0 };
        const draw = () => { const { w, h, gone, q } = F; if (!w) return; const small = w < 960, dpr = Math.min(devicePixelRatio || 1, 2), D = small ? 62 : 96, T = small ? 9 : 14, gap = small ? 23 : 34, H = D + 26; if (key !== `${w}`) { key = `${w}`; cv.width = Math.round(w * dpr); cv.height = Math.round(H * dpr); cv.style.height = `${H}px`; } const on = step(h * 0.3, h * 0.75, gone); cv.style.opacity = String(on); if (!on) return; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, H); const n = Math.floor((w - (small ? 74 : 150)) / gap), front = clamp((q - 0.2) / 0.68) * (n + 1.4) - 1, top = Math.PI / 2 - Math.asin(T / gap); for (let i = n; i >= 0; i--) { const last = i === n, x = (small ? 20 : 44) + i * gap + (last ? gap * 0.5 : 0), u = last ? 0 : clamp((front - i) / 6), a = top * u * (0.8 + 0.2 * u), y = H - 12, dd = last ? D * 1.12 : D; c.fillStyle = "rgb(120 74 0 / 0.26)"; c.beginPath(); c.ellipse(x + Math.sin(a) * dd * 0.5 + 8, y + 2, T + Math.sin(a) * dd * 0.5, 4, 0, 0, 7); c.fill(); c.save(); c.translate(x + T, y); c.rotate(a); c.fillStyle = last ? "#e52b1f" : "#1b1816"; c.beginPath(); c.roundRect(-T, -dd, last ? T * 1.4 : T, dd, 2.5); c.fill(); c.fillStyle = last ? "#ff7263" : "#fff6e0"; c.fillRect(-T, -dd, last ? T * 1.4 : T, 3); c.restore(); } };
        const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); F = { w: f.w, h: f.h, gone: q * travel(page), q }; draw(); }; return () => { tick.current = was; cv.remove(); };
    }, [tick]);
    return <div ref={room} className="ol-room" />;
}

function Open({ s, set, tick }: { s: S; set: Set<S>; tick: Tick }) {
    const root = useRef<HTMLDivElement>(null), now = useRef(s); now.current = s;
    useEffect(() => {
        const el = root.current!, page = el.closest<HTMLElement>(".case")!, held = page.querySelector<HTMLElement>(".case-held")!, tray = page.querySelector<HTMLElement>(".case-try")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, body = getComputedStyle(page).fontFamily, face = `${getComputedStyle(page).getPropertyValue("--font-clash").trim() || "sans-serif"}, sans-serif`, G = new Dominoes(() => go()), Fr = { a: 0, w: innerWidth, h: innerHeight }; if (!G.ok) return; el.prepend(G.v); G.v.setAttribute("aria-hidden", "true");
        let raf = 0, last = 0, t = 0, dead = false, seen = true, tallWas: boolean | null = null, wide = 10, front = -4, goal = -4, speed = 0, big = 0, bv = 0, fall = false, jolt = 0, wait = 0.35, back = 0; const HOLD = 2.6;
        document.fonts.load(`700 40px ${face}`, "Delete 214").catch(() => []).then(() => { if (dead) return; const v = document.createElement("canvas"); v.width = v.height = 512; const c = v.getContext("2d")!; c.fillStyle = "#fff"; c.textAlign = "center"; c.font = `600 74px ${body}`; c.fillText("Delete", 256, 128); c.font = `700 190px ${face}`; c.fillText("214", 256, 306); c.font = `600 74px ${body}`; c.fillText("old files?", 256, 414); G.label(v); go(); });
        const draw = (n: number) => {
            raf = 0; const dt = last ? Math.min(0.034, (n - last) / 1000) : 1 / 60; last = n; const { w, h } = Fr, a = calm ? (Fr.a > 0.5 ? 1 : 0) : Fr.a; if (!h) return; t += dt; const tall = w < 960; if (tall !== tallWas) { tallWas = tall; const q = write(tall ? ["open", "loops"] : ["openloops"], 2.35); G.set(q.list); wide = q.wide; front = goal = calm ? G.n - 1 + HOLD : -4; wait = 0.35; speed = G.n / 2.2; if (!calm) goal = G.n - 1 + HOLD; }
            let busy = false; if (wait > 0) { wait -= dt; busy = true; } else if (front !== goal) { busy = true; const d = goal - front, m = speed * dt * (Math.abs(d) < 14 && !fall ? 0.35 + Math.abs(d) / 22 : 1); front = Math.abs(d) <= m || calm ? goal : front + Math.sign(d) * m; if (front === goal && back && goal < 0) { back = 0; goal = G.n - 1 + HOLD; speed = G.n / 2; wait = 0.12; } else if (front === goal && now.current.mode === "run") set(() => ({ mode: "ask" })); }
            if (fall && front > G.n + 1.4 && big < 1.5707) { busy = true; bv += (3 + Math.sin(big) * 30) * dt; big += bv * dt; if (big >= 1.5707) { if (bv > 1.4) { big = 1.5706; bv *= -0.24; jolt = 1; try { navigator.vibrate?.(35); } catch { /* not every phone can */ } } else big = 1.5708; } if (calm) big = 1.5708; } else if (!fall && big > 0) { busy = true; big = calm ? 0 : Math.max(0, big - dt * 5); bv = 0; }
            jolt *= Math.exp(-9 * dt); if (jolt > 0.01) busy = true; const E = G.end, e = step(0.08, 0.95, a), held2 = front > G.n && !fall && !calm; if (held2 && a > 0.5) busy = true; const hum = held2 ? Math.sin(t * 31) * 0.1 + Math.sin(t * 47) * 0.07 : 0;
            const shot = (w: number, h: number, foot: number): Shot => { const fov = 0.62, asp = w / h, half = Math.tan(fov / 2), d0 = Math.max((wide * (tall ? 1.2 : 1.09)) / (2 * half * asp), tall ? 7.6 : 5), z0 = tall ? 1.02 : 0.1, dx = E.dx, dz = E.dz, az1 = Math.atan2(dx, dz) - (tall ? 0.5 : 0.62), d1 = tall ? Math.max(2.1, 0.68 / (half * asp)) : 2.75, room = tall ? foot / h : 0, oy = tall ? -(room + (1 - room) * 0.54 - 0.5) * 2 : -0.04, u = e * e * (3 - 2 * e); return { tx: mix(0, E.x - dx * 0.12, u), ty: mix(0, 0.24, u) + Math.sin(t * 90) * 0.012 * jolt, tz: mix(z0, E.z - dz * 0.12, u), dist: Math.exp(mix(Math.log(d0), Math.log(d1), u)), az: mix(0, az1, u), el: mix(1.08, 0.33, u), ox: tall ? 0 : 0.44 * u, oy: mix(tall ? -0.24 : 0.06, oy, u), fov }; }, u = e * e * (3 - 2 * e), eye = shot(w, h, sized(tray).top + sized(tray).high), d1 = tall ? Math.max(2.1, 0.68 / (Math.tan(0.31) * (w / h))) : 2.75;
            G.place = a; G.was = (W, H) => shot(W, H, FOOT); if (process.env.NODE_ENV !== "production") Object.assign(window, { __dom: { front, big, n: G.n } });
            G.draw(w, h, Math.min(devicePixelRatio || 1, 2), eye, front + hum * (a > 0.5 ? 1 : 0.4), big, mix(60, d1 * (tall ? 1.42 : 1.9), u), step(0.35, 0.8, a), tall ? 0 : step(0.45, 0.8, a), AMBER);
            if (busy) go(); else last = 0;
        };
        const go = () => { if (!raf && seen && !dead) raf = requestAnimationFrame(draw); };
        const ready = () => Fr.a > 0.97; live.yes = () => { if (!ready() || now.current.mode !== "ask") return; fall = true; bv = 0; goal = G.n + 9; speed = 26; set(() => ({ mode: "yes" })); go(); }; live.no = () => { if (!ready() || now.current.mode !== "ask") return; fall = false; goal = -4; speed = 95; set(() => ({ mode: "no" })); go(); }; live.again = () => { fall = false; big = calm ? 0 : big; if (front > G.n) front = G.n - 60; else front = Math.max(front, G.n - 60); goal = G.n - 1 + HOLD; speed = 46; wait = big > 0 ? 0.3 : 0; set(() => ({ mode: "run" })); go(); };
        const tapName = (e: PointerEvent) => { if (Fr.a > 0.06 || calm || front !== goal || (e.target as Element).closest("a,button")) return; back = 1; goal = -4; speed = G.n / 0.8; go(); }; held.addEventListener("pointerdown", tapName);
        const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = 0; go(); } }); io.observe(held); const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); const ch = Fr.a !== a || Fr.w !== f.w || Fr.h !== sized(held).high; if (a < 0.4 && now.current.mode !== "ask") { fall = false; big = 0; goal = G.n - 1 + HOLD; speed = G.n / 1.6; set(() => ({ mode: "ask" })); } Object.assign(Fr, { a, w: f.w, h: sized(held).high }); if (ch) go(); };
        go(); return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); held.removeEventListener("pointerdown", tapName); tick.current = was; G.v.remove(); G.free(); live.yes = live.no = live.again = () => {}; }; // the block's size is in BIG
    }, [tick, set]); void BIG;
    return <div ref={root} className="ol-floor" />;
}
function Try({ s }: { s: S; set: Set<S> }) {
    const done = s.mode === "yes" || s.mode === "no", text = s.mode === "yes" ? "Done. The link worked once. Pressing it again does nothing." : s.mode === "no" ? "Nothing was touched. Everything stands up again." : "A program is about to delete 214 old files. It stopped, and it asks you first.";
    return <div className="ol-play"><p key={text} className="ol-say" aria-live="polite">{text}</p><div className="ol-two">{done ? <button type="button" className="is-one" onClick={() => live.again()}>Ask me again</button> : <><button type="button" onClick={() => live.yes()}>Yes, do it</button><button type="button" className="is-no" onClick={() => live.no()}>No</button></>}</div></div>;
}
const life: Life<S> = { first: { mode: "ask" }, World, Open, Try, shots: [{ src: "/world/open/openloops.webp", say: "The question, as it lands on your phone." }] };
export default life;
