"use client";

import { useEffect, useRef } from "react";
import { clamp } from "@/components/world/story";
import type { Life, Set, Tick } from "../kit";
import { sized, travel } from "../kit";
import { Room } from "./vr-room";

const mix = (a: number, b: number, t: number) => a + (b - a) * t, step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** the app's own four sizes: width in metres, and how much the screen bends (1 / radius) */
const SIZES = [{ n: "S", w: 3, k: 0.002, say: "Three metres wide." }, { n: "M", w: 4.5, k: 0.002, say: "Four and a half metres, a small cinema." }, { n: "L", w: 5.5, k: 1 / 3, say: "Now it bends around you." }, { n: "XL", w: 7.85, k: 1 / 3, say: "The biggest one. Look left, look right, it is still there." }];
type S = { size: number; hit: boolean };

/** at the foot, the room seen from above: you, and a screen that grows around you as the page goes on */
function World({ tick }: { s: S; tick: Tick }) {
    const room = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const el = room.current!, page = el.closest<HTMLElement>(".case")!, stage = page.querySelector<HTMLElement>(".case-stage")!, cv = document.createElement("canvas"); cv.className = "vs-foot"; el.append(cv); const c = cv.getContext("2d")!; let key = "", F = { w: 0, h: 0, gone: 0, q: 0 };
        const draw = () => { const { w, h, gone, q } = F; if (!w) return; const small = w < 960, dpr = Math.min(devicePixelRatio || 1, 2), H = small ? 118 : 168; if (key !== `${w}`) { key = `${w}`; cv.width = Math.round(w * dpr); cv.height = Math.round(H * dpr); cv.style.height = `${H}px`; } const on = step(h * 0.35, h * 0.8, gone); cv.style.opacity = String(on); if (!on) return; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, H); const D = H * 0.7, u = clamp((q - 0.2) / 0.68), k = mix(0.004, 1, step(0.25, 0.75, u)) / D, W = D * mix(0.9, 2.62, u), x0 = w / 2, y0 = H - 12, N = 40, P: [number, number][] = []; for (let i = 0; i <= N; i++) { const s = (i / N - 0.5) * W, a = s * k; P.push([x0 + Math.sin(a) / k, y0 - D + (1 - Math.cos(a)) / k]); } const g = c.createRadialGradient(x0, y0 - D, 0, x0, y0 - D * 0.6, D * 1.5); g.addColorStop(0, "rgb(120 190 210 / 0.34)"); g.addColorStop(1, "rgb(120 190 210 / 0)"); c.fillStyle = g; c.beginPath(); c.moveTo(x0, y0); P.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); c.lineCap = "round"; c.strokeStyle = "#d9f3f8"; c.lineWidth = small ? 4 : 5.5; c.shadowColor = "#8fd6e6"; c.shadowBlur = 22 * dpr; c.beginPath(); P.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); c.shadowColor = "transparent"; c.fillStyle = "#fff"; c.beginPath(); c.arc(x0, y0, small ? 5 : 7, 0, 7); c.fill(); };
        const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); F = { w: f.w, h: f.h, gone: q * travel(page), q }; draw(); }; return () => { tick.current = was; cv.remove(); };
    }, [tick]);
    return <div ref={room} className="vs-room" />;
}

function Open({ s, tick }: { s: S; set: Set<S>; tick: Tick }) {
    const root = useRef<HTMLDivElement>(null), now = useRef(s), wake = useRef(() => {}); now.current = s;
    const front = useRef(() => {}); useEffect(() => { if (s.hit) front.current(); wake.current(); }, [s]);
    useEffect(() => {
        const el = root.current!, page = el.closest<HTMLElement>(".case")!, held = page.querySelector<HTMLElement>(".case-held")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, face = `${getComputedStyle(page).getPropertyValue("--font-clash").trim() || "sans-serif"}, sans-serif`, G = new Room(), Fr = { a: 0, w: innerWidth, h: innerHeight }; if (!G.ok) return; el.prepend(G.v); G.v.setAttribute("aria-hidden", "true");
        const vid = document.createElement("video"); Object.assign(vid, { muted: true, loop: true, playsInline: true, preload: "auto" }); vid.setAttribute("muted", ""); vid.setAttribute("playsinline", ""); vid.src = "/work/film-holland-tunnel-loop.mp4"; const still = new Image(); still.onload = () => { if (!film) G.put(0, still); go(); }; still.src = "/work/film-holland-tunnel-poster.jpg";
        let raf = 0, last = 0, t = 0, dead = false, seen = true, film = false, stamp = -1, dragging = false, px = 0, fling = 0, tilt = false; const L = { x: 0, y: 0, tx: 0, ty: 0 }, Z = { w: 4.7, k: 0.16 }, zero = { a: NaN, b: 0 };
        document.fonts.load(`700 40px ${face}`, "VR Screen").catch(() => []).then(() => { if (dead) return; const v = document.createElement("canvas"); v.width = 1280; v.height = 720; const c = v.getContext("2d")!, rows = innerWidth < 960 ? ["VR", "Screen"] : ["VR Screen"]; c.font = `700 200px ${face}`; const wide = Math.max(...rows.map((r) => c.measureText(r).width)), fs = Math.min((1090 / wide) * 200, rows.length > 1 ? 320 : 400); c.font = `700 ${fs}px ${face}`; c.textAlign = "center"; c.fillStyle = "#f4fbff"; rows.forEach((r, i) => c.fillText(r, 640, 360 + fs * 0.35 + (i - (rows.length - 1) / 2) * fs * 0.95)); G.put(2, v); t = 0; go(); });
        const draw = (n: number) => {
            raf = 0; const dt = last ? Math.min(0.05, (n - last) / 1000) : 1 / 60; last = n; const { w, h } = Fr, a = calm ? (Fr.a > 0.5 ? 1 : 0) : Fr.a; if (!h) return; t += dt; const tall = w < 960, asp = w / h; if (vid.readyState >= 2 && vid.currentTime !== stamp) { stamp = vid.currentTime; film = true; try { G.put(0, vid); } catch { /* the poster stays */ } }
            const e = step(0.12, 0.82, a), z = SIZES[now.current.size], tw = mix(4.7, z.w, step(0.5, 0.95, a)), tk = mix(tall ? 0.1 : 0.16, z.k, step(0.5, 0.95, a)), q = calm ? 1 : a < 0.99 ? 1 : 1 - Math.exp(-6.5 * dt); Z.w += (tw - Z.w) * q; Z.k += (tk - Z.k) * q; if (!dragging && Math.abs(fling) > 0.001) { L.tx = clamp(L.tx + fling * dt, -1.2, 1.2); fling *= Math.exp(-3.4 * dt); } const f = calm ? 1 : 1 - Math.exp(-(dragging ? 22 : 7) * dt), room = mix(0.26, 1, e); L.x += (L.tx * room - L.x) * f; L.y += (L.ty * room - L.y) * f;
            const born = calm ? 1 : step(0.05, 1.1, t), ax: [number, number] = tall ? [0, 1] : [1, 0], r0 = tall ? Math.min(asp * 0.85, 0.345) : Math.min(0.74, asp * 0.44), rad = mix(r0 * mix(0.86, 1, born), 3.4, e ** 1.6), s0 = tall ? r0 * 1.03 : r0 * 1.02, sep = s0 * (1 - step(0.1, 0.6, a)), low = tall ? 0.27 * (1 - step(0.1, 0.6, a)) : 0.02;
            G.draw(w, h, Math.min(devicePixelRatio || 1, tall ? 1.6 : 1.5), { look: [L.x, L.y - low * 0], off: tall ? [0, -0.36] : [0.42, 0], ax, sep: [ax[0] * sep, ax[1] * sep], rad, m: step(0.3, 0.86, a), foc: mix(r0 * (tall ? 1.02 : 1.06), tall ? 0.62 : 1.18, e), k: Math.max(0.002, Z.k), Wd: Z.w, sh: 0.93 * step(0.55, 0.95, a), ti: 1 - step(0.1, 0.27, a), tall: tall ? 1 : 0, on: born });
            G.v.style.transform = tall ? `translate3d(0, ${(low * h * 0.5).toFixed(1)}px, 0)` : ""; if (!calm || !film) go();
        };
        const go = () => { if (!raf && seen && !dead) raf = requestAnimationFrame(draw); }; wake.current = go; front.current = () => { if (matchMedia("(pointer: coarse)").matches) { L.tx = L.ty = fling = 0; zero.a = NaN; } }; /* a new size turns you back to the screen */
        const move = (e: PointerEvent) => { if (e.pointerType === "mouse") { const X = e.clientX / Fr.w, Y = e.clientY / Fr.h - 0.5, up = Fr.a > 0.7; L.tx = up ? (X < 0.37 ? 0 : clamp((X - 0.71) * 3.1, -0.95, 0.9)) : (X - 0.5) * 2; L.ty = up && X < 0.37 ? 0 : clamp(Y * -0.62, -0.32, 0.32); } else if (dragging) { const d = e.clientX - px; px = e.clientX; L.tx = clamp(L.tx - (d / Fr.w) * 1.9, -1.2, 1.2); fling = -(d / Fr.w) * 1.9 * 34; } go(); }, down = (e: PointerEvent) => { if (e.pointerType === "mouse" || (e.target as Element).closest("button,a")) return; dragging = true; px = e.clientX; fling = 0; }, up = () => { dragging = false; };
        const turn = (e: DeviceOrientationEvent) => { if (e.alpha === null || e.beta === null || Fr.a < 0.5) { zero.a = NaN; return; } if (Number.isNaN(zero.a)) { zero.a = e.alpha; zero.b = e.beta; return; } if (dragging) return; let d = e.alpha - zero.a; d = ((d + 540) % 360) - 180; tilt = true; L.tx = clamp((-d * Math.PI) / 180, -1.2, 1.2); L.ty = clamp(((e.beta - zero.b) * Math.PI) / 180, -0.5, 0.5); go(); };
        held.addEventListener("pointermove", move); held.addEventListener("pointerdown", down); addEventListener("pointerup", up); addEventListener("pointercancel", up); if (!calm && matchMedia("(pointer: coarse)").matches) addEventListener("deviceorientation", turn); void tilt;
        const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = 0; if (!calm) vid.play().catch(() => {}); go(); } else vid.pause(); }); io.observe(held); const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); Object.assign(Fr, { a, w: f.w, h: sized(held).high }); go(); };
        return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); held.removeEventListener("pointermove", move); held.removeEventListener("pointerdown", down); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); removeEventListener("deviceorientation", turn); tick.current = was; vid.pause(); vid.removeAttribute("src"); vid.load(); G.v.remove(); G.free(); };
    }, [tick]);
    return <div ref={root} className="vs-eyes"><span className="vs-dot" aria-hidden /></div>;
}
function Try({ s, set }: { s: S; set: Set<S> }) {
    const text = s.hit ? SIZES[s.size].say : "Pick a size, then look around.";
    return <div className="vs-play"><p key={text} className="vs-say" aria-live="polite">{text}</p><div className="vs-sizes" role="group" aria-label="Screen size" style={{ "--at": s.size } as React.CSSProperties}><i aria-hidden />{SIZES.map((z, i) => <button key={z.n} type="button" aria-pressed={s.size === i} onClick={() => set(() => ({ size: i, hit: true }))}>{z.n}</button>)}</div><p className="vs-how"><span className="is-pc">Move the mouse to turn your head.</span><span className="is-ph">Drag sideways to turn your head.</span></p></div>;
}
const life: Life<S> = { first: { size: 1, hit: false }, World, Open, Try, shots: [{ src: "/world/case/vs-apps.webp", ph: "/world/case/vs-apps-ph.webp", say: "Every app on the phone, on the big screen.", wide: true }, { src: "/world/case/vs-menu.webp", ph: "/world/case/vs-menu-ph.webp", say: "Look down and the menu is there. Look up and it is gone.", wide: true }] };
export default life;
