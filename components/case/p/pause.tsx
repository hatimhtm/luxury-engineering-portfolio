"use client";

import { useEffect, useRef } from "react";
import { clamp } from "@/components/world/story";
import type { Life, Set, Tick } from "../kit";
import { travel } from "../kit";

const mix = (a: number, b: number, t: number) => a + (b - a) * t, step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, ease = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t));
/** hold: the finger is down. say: where the breath is. asked: it is over, now choose. back and gone: how often each was chosen */
type Say = "wait" | "in" | "full" | "out" | "short" | "ask" | "back" | "feed" | "after";
type S = { hold: boolean; say: Say; back: number; gone: number };
let put: Set<S> = () => {};
/** the app's own breath: four seconds in, four seconds out */
const HALF = 4;
/** the noise: twelve posts nobody asked for */
const LOUD = [["#ff2d6f", "#ff8a3d"], ["#5b2bff", "#c44bff"], ["#ffd21f", "#ff7a00"], ["#00c2ff", "#0057ff"], ["#ff4b2b", "#c9004c"], ["#16d977", "#00a1a7"], ["#ff5fc4", "#7a2bff"], ["#fff04d", "#8be000"], ["#ffffff", "#e6e9f5"], ["#111322", "#33206e"], ["#ff9d00", "#ff2d55"], ["#25f4ee", "#fe2c55"]];
const posts = (w: number, dpr: number) => LOUD.map(([a, b], i) => { const h = w * [1.35, 0.92, 1.7, 1.1, 1.5, 0.8, 1.25, 1.62, 0.98, 1.4, 1.15, 1.55][i], cv = document.createElement("canvas"); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); const c = cv.getContext("2d")!; c.scale((w * dpr) / 200, (w * dpr) / 200); const H = (h / w) * 200, g = c.createLinearGradient(0, 0, 200, H); g.addColorStop(0, a); g.addColorStop(1, b); c.beginPath(); c.roundRect(0, 0, 200, H, 20); c.clip(); c.fillStyle = g; c.fillRect(0, 0, 200, H); const dark = i === 7 || i === 8 || i === 2, ink = dark ? "#15151f" : "#fff"; c.fillStyle = ink;
    const heart = (x: number, y: number, s: number) => { c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.moveTo(0, 9); c.bezierCurveTo(-16, -3, -9, -15, 0, -6); c.bezierCurveTo(9, -15, 16, -3, 0, 9); c.fill(); c.restore(); }, bars = (y: number, L: number[]) => L.forEach((l, k) => { c.globalAlpha = 0.85; c.beginPath(); c.roundRect(16, y + k * 17, l, 9, 5); c.fill(); c.globalAlpha = 1; });
    if (i % 4 === 0) { c.globalAlpha = 0.95; c.beginPath(); c.arc(100, H * 0.42, 34, 0, 7); c.fill(); c.globalAlpha = 1; c.fillStyle = a; c.beginPath(); c.moveTo(90, H * 0.42 - 16); c.lineTo(118, H * 0.42); c.lineTo(90, H * 0.42 + 16); c.fill(); c.fillStyle = ink; } else if (i % 4 === 1) { heart(100, H * 0.4, 3.4); } else if (i % 4 === 2) { for (let k = 0; k < 4; k++) { c.globalAlpha = 0.5 + 0.12 * k; c.beginPath(); c.roundRect(30 + k * 38, H * 0.56 - 30 - ((k * 47) % 60), 26, 40 + ((k * 47) % 60), 8); c.fill(); } c.globalAlpha = 1; } else { c.lineWidth = 15; c.strokeStyle = ink; c.beginPath(); c.arc(100, H * 0.4, 38, 0.5, 5.4); c.stroke(); c.beginPath(); c.arc(100, H * 0.4, 9, 0, 7); c.fill(); }
    c.beginPath(); c.arc(28, 28, 12, 0, 7); c.fill(); c.globalAlpha = 0.85; c.beginPath(); c.roundRect(48, 23, 74, 10, 5); c.fill(); c.globalAlpha = 1; bars(H - 58, [150 - (i % 3) * 28, 92 + (i % 4) * 14]); heart(170, H - 26, 1); return { cv, h }; });

function World({ s, tick }: { s: S; tick: Tick }) {
    const room = useRef<HTMLDivElement>(null), now = useRef(s), wake = useRef(() => {}); now.current = s;
    useEffect(() => { wake.current(); }, [s]);
    useEffect(() => {
        const el = room.current!, page = el.closest<HTMLElement>(".case")!, stage = page.querySelector<HTMLElement>(".case-stage")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, tall = matchMedia("(max-width: 959.98px)").matches, cv = document.createElement("canvas"); cv.className = "pz-air"; el.appendChild(cv); const c = cv.getContext("2d", { alpha: false })!;
        const Fr = { a: 0, q: 0, w: innerWidth, h: innerHeight }, face = `${getComputedStyle(page).getPropertyValue("--font-clash").trim() || "sans-serif"}, sans-serif`, COLS = tall ? 3 : 6; let raf = 0, last = 0, t = 0, W = 0, HH = 0, dead = false, seen = true, cards: ReturnType<typeof posts> = [], cw = 0, roll = 0, speed = 1, noise = 1, breath = 0, full = false, ring = -1, feed = 0, said: Say = now.current.say, idle = 0; const rows: number[][] = [];
        document.fonts.load(`700 40px ${face}`, "Pause").catch(() => []).then(() => go());
        const say = (x: Say) => { if (x === said) return; said = x; put((o) => ({ ...o, say: x })); };
        const draw = (n: number) => {
            raf = 0; const real = last ? Math.min(0.4, (n - last) / 1000) : 1 / 60, dt = Math.min(0.045, real); last = n; const { a, q, w, h } = Fr; if (!h) return; if (!calm) t += dt; const gone = q * travel(page), foot = step(0, h * 0.8, gone), st = now.current; if (st.say !== said) { if (st.say === "feed") feed = 2.7; said = st.say; full = false; }
            const dpr = Math.min(devicePixelRatio || 1, 2), PW = Math.round(w * dpr), PH = Math.round(h * dpr); if (PW !== W || PH !== HH) { W = cv.width = PW; HH = cv.height = PH; const g = tall ? 8 : 14; cw = (w - g * (COLS + 1)) / COLS + (tall ? 0 : 0); cards = posts(cw, Math.min(dpr, 1.5)); rows.length = 0; for (let k = 0; k < COLS; k++) rows.push(LOUD.map((_, i) => (i * 5 + k * 7 + ((i * k) % 3)) % 12)); } c.setTransform(dpr, 0, 0, dpr, 0, 0);
            // from the loudest thing there is to nothing at all
            if (feed > 0) { feed -= real; if (feed <= 0) say("after"); } const quiet = calm ? (a > 0.5 ? 1 : 0) : step(0.04, 0.62, a), want = feed > 0.25 ? 1 : 1 - quiet; noise += (want - noise) * (calm ? 1 : 1 - Math.exp(-(feed > 0.25 ? 14 : feed > 0 || quiet > 0.99 ? 5 : 30) * dt)); const rush = feed > 0.25 ? 3.4 : (1 - quiet) ** 2; speed += (rush - speed) * (1 - Math.exp(-6 * dt)); if (!calm) roll += speed * dt;
            // the breath: in while it is held, out when it is let go
            const alive = a > 0.9 && gone < h * 0.3; if (st.hold && alive) { breath = Math.min(1, breath + real / HALF); if (breath >= 0.999) { if (!full) { full = true; try { navigator.vibrate?.(18); } catch { /* not every phone can */ } } say("full"); } else say("in"); } else if (breath > 0) { breath = Math.max(0, breath - real / HALF); if (full && breath > 0) say("out"); else if (full) { full = false; ring = 0; say("ask"); } else if (said === "in" || said === "full") say("short"); } else if (!st.hold && alive && !calm) idle += dt; if (ring >= 0) { ring += dt / 1.5; if (ring > 1) ring = -1; }
            const auto = 0.5 - 0.5 * Math.cos((t * Math.PI) / HALF), b = Math.max(ease(breath), st.hold || breath > 0 ? 0 : (0.10 + 0.08 * auto) * (said === "ask" ? 0.5 : 1));
            // the app's own two greens, lighter as the chest fills
            const top = [mix(6, 14, b), mix(64, 96, b), mix(63, 95, b)], low = [mix(14, 32, b), mix(124, 156, b), mix(123, 155, b)], sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, `rgb(${top})`); sky.addColorStop(1, `rgb(${low})`); c.fillStyle = sky; c.fillRect(0, 0, w, h);
            if (noise > 0.01 && cards.length) { const g = tall ? 8 : 14; c.save(); c.globalAlpha = 1; for (let k = 0; k < COLS; k++) { const L = rows[k], sum = L.reduce((x, i) => x + cards[i].h + g, 0), v = [330, 520, 260, 610, 400, 300][k] * (tall ? 0.9 : 1.25), dir = k % 2 && !tall ? -1 : 1; let y = -(((roll * v * dir + k * 390) % sum) + sum) % sum; const x = g + k * (cw + g), blur = Math.min(46, (speed * v) / 26); while (y < h) { for (const i of L) { const o = cards[i]; if (y < h + 60 && y + o.h > -60) { if (blur > 5) { c.globalAlpha = noise * 0.34; c.drawImage(o.cv, x, y - blur, cw, o.h); c.drawImage(o.cv, x, y + blur, cw, o.h); c.globalAlpha = noise * 0.62; } else c.globalAlpha = noise; c.drawImage(o.cv, x, y + (1 - noise) * h * 0.06, cw, o.h); } y += o.h + g; } } } c.restore();
                const hush = feed > 0 ? 0 : 1; if (hush) { const v = c.createLinearGradient(0, 0, 0, h); if (tall) { v.addColorStop(0, `rgb(6 50 49 / ${0.95 * noise})`); v.addColorStop(0.27, `rgb(6 50 49 / ${0.93 * noise})`); v.addColorStop(0.4, `rgb(6 50 49 / ${0.4 * noise})`); v.addColorStop(1, `rgb(6 50 49 / ${0.28 * noise})`); } else { v.addColorStop(0, `rgb(6 50 49 / ${0.34 * noise})`); v.addColorStop(0.62, `rgb(6 50 49 / ${0.4 * noise})`); v.addColorStop(0.84, `rgb(6 50 49 / ${0.95 * noise})`); v.addColorStop(1, `rgb(6 50 49 / ${0.97 * noise})`); } c.fillStyle = v; c.fillRect(0, 0, w, h); } }
            // the circle, as the app draws it: a glow, a wide ring of air, a smaller one inside
            const size = tall ? Math.min(w * 0.82, (h - 380) * 0.92) : Math.min(h * 0.74, w * 0.46), cx = mix(tall ? w * 0.5 : w * 0.735, w * 0.5, foot), cy = mix((tall ? 356 + (h - 356) * 0.5 : h * 0.54), h + size * 0.12, foot), rise = calm ? (a > 0.5 ? 1 : 0) : step(0.42, 0.95, a), live = foot > 0.02 ? Math.max(b, foot * auto * 0.8) : b, sc = mix(0.68, 1, live) * mix(0.2, 1, rise) * mix(1, tall ? 0.95 : 0.8, foot), al = rise * (feed > 0.25 ? 0.15 : 1) * (tall ? 1 - 0.8 * Math.sin(Math.PI * foot) : 1);
            if (al > 0) { const disc = (r: number, f: string | CanvasGradient) => { c.fillStyle = f; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); }; c.globalAlpha = al; const R = (size / 2) * sc, go2 = c.createRadialGradient(cx, cy, R * 0.55, cx, cy, R * 1.62); go2.addColorStop(0, `rgb(191 227 226 / ${0.30 + 0.24 * live})`); go2.addColorStop(1, "rgb(191 227 226 / 0)"); disc(R * 1.62, go2); disc(R, `rgb(191 227 226 / ${0.16 + 0.1 * live})`); disc(R * 0.68, `rgb(191 227 226 / ${0.30 + 0.3 * live})`); if (live > 0.05) { const inn = c.createRadialGradient(cx, cy - R * 0.2, 0, cx, cy, R * 0.68); inn.addColorStop(0, `rgb(255 255 255 / ${0.5 * live})`); inn.addColorStop(1, "rgb(255 255 255 / 0)"); disc(R * 0.68, inn); }
                if (breath > 0 && foot < 0.1) { c.strokeStyle = "#fff"; c.lineWidth = tall ? 5 : 7; c.lineCap = "round"; c.beginPath(); c.arc(cx, cy, size / 2 + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * breath); c.stroke(); } if (ring >= 0) { c.globalAlpha = al * (1 - ring) * 0.8; c.strokeStyle = "#bfe3e2"; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, (size / 2) * (0.7 + ring * 1.1), 0, 7); c.stroke(); } c.globalAlpha = 1; }
            stage.style.setProperty("--b", b.toFixed(3)); stage.style.setProperty("--cx", `${cx.toFixed(0)}px`); stage.style.setProperty("--cy", `${cy.toFixed(0)}px`); stage.style.setProperty("--cr", `${(size * 0.52).toFixed(0)}px`);
            // the name: in front of the noise, and it takes the same breath
            const nm = 1 - step(0.32, 0.5, a); if (nm > 0) { const z0 = 200; c.font = `700 ${z0}px ${face}`; const nw = c.measureText("Pause").width, z = Math.min((z0 * w * (tall ? 0.94 : 0.8)) / nw, h * 0.62) * (1 + 0.03 * auto) * mix(1, 0.8, step(0.2, 0.86, a)); c.globalAlpha = nm; c.fillStyle = "#fff"; c.textAlign = "center"; c.font = `700 ${z}px ${face}`; c.shadowColor = `rgb(4 40 39 / ${0.55 * noise})`; c.shadowBlur = 60 * dpr; c.fillText("Pause", w / 2, (tall ? h * 0.58 : h * 0.5) + z * 0.26); c.shadowColor = "transparent"; c.shadowBlur = 0; c.globalAlpha = 1; }
            if (!calm || st.hold || breath > 0 || feed > 0 || ring >= 0 || Math.abs(noise - want) > 0.01) go();
        };
        const go = () => { if (!raf && seen && !dead) raf = requestAnimationFrame(draw); }; wake.current = go; const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = 0; go(); } }); io.observe(el);
        const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); Object.assign(Fr, { a, q, w: f.w, h: f.h }); go(); };
        return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); tick.current = was; wake.current = () => {}; cv.remove(); };
    }, [tick]);
    return <div ref={room} className="pz-room" />;
}

const WORDS: Record<Say, string> = { wait: "Hold here", in: "Breathe in", full: "Now let go", out: "Breathe out", short: "A little longer", ask: "", back: "Hold here", feed: "", after: "Hold here" };
/** the circle can be held: with a finger, a mouse, or the space bar */
function Open({ s, set }: { s: S; set: Set<S> }) {
    useEffect(() => { put = set; return () => { put = () => {}; }; }, [set]);
    const hold = (on: boolean) => set((o) => (o.hold === on || (on && o.say === "feed") ? o : { ...o, hold: on })), off = () => hold(false);
    return <button type="button" className={`pz-hold${s.say === "ask" || s.say === "feed" ? " is-away" : ""}`} aria-label="Hold to breathe in, let go to breathe out" onPointerDown={(e) => { if (!e.button) { hold(true); if (e.pointerType === "mouse") e.currentTarget.setPointerCapture(e.pointerId); } }} onPointerUp={off} onPointerCancel={off} onLostPointerCapture={off} onContextMenu={(e) => e.preventDefault()} onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); hold(true); } }} onKeyUp={off} onBlur={off}><span key={WORDS[s.say]}>{WORDS[s.say]}</span></button>;
}
function Try({ s, set }: { s: S; set: Set<S> }) {
    const n = (k: number) => (k === 1 ? "once" : k === 2 ? "twice" : `${k} times`);
    const line: Record<Say, string> = { wait: "You are about to open an app you did not mean to open. Four seconds in, four seconds out.", in: "Slowly. The app underneath can wait.", full: "Good. And out.", out: "All the way out.", short: "Hold the circle until the ring closes.", ask: "Why are you opening it?", back: `You turned back ${n(s.back)}. That is the only number that matters.`, feed: "Well.", after: `You opened it ${n(s.gone)}. Next time the breath is three seconds longer.` };
    return (
        <div className={`pz-play${s.say === "feed" ? " is-loud" : ""}`}>
            <p key={s.say} className={`pz-say${s.say === "ask" ? " is-big" : ""}`} aria-live="polite">{line[s.say]}</p>
            <div className={`pz-ask${s.say === "ask" ? " is-on" : ""}`}><button type="button" tabIndex={s.say === "ask" ? 0 : -1} onClick={() => set((o) => ({ ...o, say: "back", back: o.back + 1 }))}>Not now</button><button type="button" tabIndex={s.say === "ask" ? 0 : -1} onClick={() => set((o) => ({ ...o, say: "feed", gone: o.gone + 1 }))}>Open anyway</button></div>
        </div>
    );
}
const life: Life<S> = { first: { hold: false, say: "wait", back: 0, gone: 0 }, World, Open, Try, shots: [{ src: "/world/open/pause.webp", say: "Today, told honestly: how often you reached, and how often you turned back." }] };
export default life;
