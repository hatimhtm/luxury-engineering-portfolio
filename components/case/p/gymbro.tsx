"use client";

import { useEffect, useRef } from "react";
import { clamp } from "@/components/world/story";
import type { Life, Set, Tick } from "../kit";
import { travel } from "../kit";
import { Macaque } from "./gymbro-rig";

const mix = (a: number, b: number, t: number) => a + (b - a) * t, step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
type S = { reps: number; voice: boolean };
const RED = "#c9321b", DEEP = "#b32812", FLOOR = "#96200d", GOLD = "#f7b23f", CREAM = "#fff1dc", INK = "#2a1510";
/** the soft shapes of the app, as one line round a middle */
const round = (n: number, d: number, k = 1) => { const p = new Path2D(); for (let i = 0; i <= 180; i++) { const a = (i / 180) * Math.PI * 2, r = 1 + d * Math.sign(Math.cos(n * a)) * Math.abs(Math.cos(n * a)) ** k; p[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); return p; };

function World({ s, tick }: { s: S; tick: Tick }) {
    const room = useRef<HTMLDivElement>(null), now = useRef(s); now.current = s;
    useEffect(() => {
        const el = room.current!, page = el.closest<HTMLElement>(".case")!, stage = page.querySelector<HTMLElement>(".case-stage")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, tall = matchMedia("(max-width: 959.98px)").matches, cv = document.createElement("canvas"); cv.className = "gb-air"; el.appendChild(cv); const c = cv.getContext("2d", { alpha: false })!;
        const COOKIE = round(9, 0.075), CLOVER = round(4, 0.17, 0.8), BURST = round(14, 0.12, 0.7), SOFT = round(6, 0.09); let him: Macaque | null = null, dead = false, seen = true, raf = 0, last = 0, t = 0, W = 0, HH = 0, fonts = false;
        fetch("/world/case/gb-rig.json").then((r) => r.json()).then((f) => { if (!dead) { him = new Macaque(f); go(); } }).catch(() => page.classList.add("is-flat"));
        Promise.all([["gb-name", "gb-name"], ["gb-num", "gb-num"]].map(([n, u]) => new FontFace(n, `url(/world/case/${u}.woff2)`).load().then((f) => document.fonts.add(f)))).catch(() => []).then(() => { fonts = true; go(); });
        let duck = 0; const shots = page.querySelector<HTMLElement>(".case-shots"); const Fr = { a: 0, q: 0, w: innerWidth, h: innerHeight }, M = { drop: 0, vy: 0, low: 0, sag: 0, sagv: 0, tip: 0, tipv: 0, tip2: 0, tip2v: 0, want: 0, held: false, due: false, big: 1, flex: 0, roll: 1, old: 0, count: 0, level: 1, pop: 0, bits: [] as { x: number; y: number; vx: number; vy: number; r: number; k: number; a: number }[] };
        const shape = (p: Path2D, x: number, y: number, r: number, a: number, col: string) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(r, r); c.fillStyle = col; c.fill(p); c.restore(); };
        const draw = (n: number) => {
            raf = 0; const dt = last ? Math.min(0.04, (n - last) / 1000) : 1 / 60; last = n; const { a, q, w, h } = Fr; if (!h || !him || !fonts) return; if (!calm) t += dt;
            const dpr = Math.min(devicePixelRatio || 1, 2), PW = Math.round(w * dpr), PH = Math.round(h * dpr); if (PW !== W || PH !== HH) { W = cv.width = PW; HH = cv.height = PH; } c.setTransform(dpr, 0, 0, dpr, 0, 0);
            const gone = q * travel(page), cut = h - gone;
            // --- the press: down while it is held, up when it is let go, and that is one
            const on = a > 0.62 && gone < h * 0.4, away = step(0.36, 0.62, a);
            if (M.held && on) M.want = 1; else if (M.due && M.low < 0.93) M.want = 1; else { if (M.due && M.want === 1) { M.due = false; page.dispatchEvent(new Event("gb-rep")); } M.want = 0; } if (!on) { M.want = 0; M.due = false; M.held = false; }
            M.low += (M.want - M.low) * (1 - Math.exp(-(M.want ? 11 : 15) * dt)); if (calm) M.low = M.want;
            const scrollLow = a < 0.36 ? step(0.02, 0.2, a) - step(0.235, 0.33, a) : 0; // one push-up for the first scroll, and the name flies
            if (M.drop < 1) { M.vy += 5.2 * dt; M.drop = calm ? 1 : Math.min(1, M.drop + M.vy * dt); if (M.drop === 1) { M.sagv = 7.5; M.tipv = 1.1; M.tip2v = -1.9; } }
            { const e = dt / 3; for (let i = 0; i < 3; i++) { M.sagv += (-150 * M.sag - 11 * M.sagv) * e; M.sag += M.sagv * e; M.tipv += (-70 * M.tip - 4.2 * M.tipv) * e; M.tip += M.tipv * e; M.tip2v += (90 * (M.tip * 0.6 - M.tip2) - 4.4 * M.tip2v) * e; M.tip2 += M.tip2v * e; } }
            const low = clamp(Math.max(M.low, scrollLow) + clamp(M.sag, 0, 0.5) * 1.5 + (calm ? 0 : (1 - a) * 0.035 * (1 + Math.sin(t * 1.7)))), shake = calm ? 0 : (M.low > 0.9 ? 1 : 0) * Math.sin(t * 58) * 1.1;
            if (M.count !== now.current.reps) { M.old = M.count; M.count = now.current.reps; M.roll = 0; const lv = Math.min(4, 1 + Math.floor(M.count / 5)); if (lv > M.level) { M.level = lv; M.flex = calm ? 0 : 1.9; M.pop = 0; for (let i = 0; i < 26; i++) { const an = (i / 26) * 6.283, v = 300 + 380 * ((i * 7919) % 13) / 13; M.bits.push({ x: 0, y: 0, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 220, r: 7 + ((i * 31) % 11), k: i % 3, a: an }); } } else M.level = lv; }
            M.roll = Math.min(1, M.roll + dt / 0.3); M.flex = Math.max(0, M.flex - dt); M.pop = Math.min(1, M.pop + dt / 0.55); M.big += (M.level - M.big) * (1 - Math.exp(-4.2 * dt)); if (calm || Math.abs(M.level - M.big) < 0.01) M.big = M.level;

            if (cut > 0) { // --- the red room
                c.save(); c.translate(0, -gone); c.fillStyle = RED; c.fillRect(0, 0, w, h); const big = tall ? h * 0.44 : h * 0.62, cx = tall ? w * 0.5 : mix(w * 0.5, w * 0.69, step(0.3, 0.8, a)), fl = tall ? mix(h - 46, Math.min(h * 0.835, h - 146), step(0.3, 0.8, a)) : mix(h * 0.945, h * 0.885, step(0.3, 0.8, a));
                shape(COOKIE, cx, tall ? h * 0.52 : h * 0.5, big, t * 0.05 + a * 0.9, DEEP); shape(CLOVER, tall ? w * 0.98 : w * 0.06, h * (tall ? 0.30 : 0.2) - a * 60, tall ? 62 : 120, -t * 0.09 - a, "#d9472a"); shape(SOFT, tall ? w * 0.02 : w * 0.95, h * (tall ? 0.60 : 0.72) - a * 130, tall ? 44 : 90, t * 0.12 + a * 1.4, "#d9472a");
                c.fillStyle = FLOOR; c.fillRect(0, fl - 2, w, h - fl + 4);
                const go2 = step(0.3, 0.8, a), k = tall ? mix(0.70, (w - 16) / 498, go2) : mix(h / 760, Math.min(h / 500, (w * 0.62) / 498), go2), px = tall ? mix(w / 2 - 318 * k, 8 - 84 * k, go2) : mix(w / 2 - 318 * k, w - 22 - 582 * k, go2), py = fl - 610 * k + 2;
                if (away > 0) { // the count stands behind him
                    const fs = tall ? h * 0.335 : h * 0.56, y0 = tall ? fl - 270 * k : fl - 122 * k, e = 1 - (1 - M.roll) ** 3; c.save(); c.globalAlpha = away; c.textAlign = "center"; c.fillStyle = "#ec5a38"; c.font = `${fs}px gb-num, sans-serif`; const one = c.measureText("0").width, right = px + (M.count > 9 ? 236 : 262) * k + one / 2; { const over = c.measureText(String(M.count)).width / (tall ? w * 0.94 : Math.max(200, right - Math.max(w * 0.36, w / 2 - 200))); if (over > 1) c.font = `${fs / over}px gb-num, sans-serif`; } const full = c.measureText(String(M.count)).width; c.beginPath(); c.rect(0, y0 - fs * 0.86, w, fs * 0.98); c.clip(); const nx = tall ? cx - (M.count > 9 ? 0 : 26) : right - Math.max(one, full) / 2; c.fillText(String(M.count), nx, y0 + (1 - e) * fs * 0.95 + (1 - away) * 60); if (M.roll < 1) c.fillText(String(M.old), nx, y0 - e * fs * 0.95); c.restore();
                }
                const kf = tall ? k * 1.02 : k * 0.74, fx = tall ? cx : px + 330 * k, flex = M.flex > 0.12 && M.flex < 1.9, hop = M.flex > 1.72 ? Math.sin(((1.9 - M.flex) / 0.18) * 1.57) : M.flex > 0.24 ? 1 - step(0, 1, (1.72 - M.flex) / 0.2) : M.flex > 0 ? Math.sin((M.flex / 0.24) * 3.14) * 0.5 : 0;
                if (flex) { const r = 1 - (1 - M.pop) ** 3; shape(BURST, fx, fl - 300 * kf, (tall ? 178 : 300) * (r + 0.09 * Math.sin(M.pop * 3.14)) * step(0.1, 0.3, M.flex), t * 0.5, GOLD); }
                const sheet = (fn: () => void) => { c.save(); if (flex) { c.translate(fx - 300 * kf, fl - 610 * kf + 2 - hop * 46 * kf); c.scale(kf, kf); } else { c.translate(px + shake * 0.5, py - hop * 46 * k); c.scale(k, k); } fn(); c.restore(); };
                // the name lies on his back, then he throws it off
                if (a < 0.66) {
                    const L = tall ? ["Gym", "Bro"] : ["GymBro"], wide = tall ? w * 0.9 : Math.min(w * 0.84, h * 1.5), fs = ((c.font = "100px gb-name, sans-serif"), wide / Math.max(...L.map((x) => c.measureText(x).width))) * 100, b = him.crown(low), up = step(0.30, 0.62, a) ** 1.4, bx = px + b.x * k, by = py + b.y * k - up * h * 1.25 - (1 - M.drop) * h * 1.05, lean = -0.045 + low * 0.05 + M.tip * 0.16 + up * 0.5 + (calm ? 0 : Math.sin(t * 1.7 + 0.6) * 0.006); c.save(); c.translate(tall ? w / 2 : mix(bx, w / 2, 0.7), by); c.rotate(lean); c.textAlign = "center"; c.font = `${fs}px gb-name, sans-serif`; c.fillStyle = CREAM; if (!tall) c.fillText(L[0], 0, 0);
                    if (tall) { c.save(); c.translate(0, -fs * 0.80); c.rotate(M.tip2 * 0.2 + up * 0.35); c.fillText(L[0], 0, 0); c.restore(); c.strokeStyle = DEEP; c.lineWidth = fs * 0.075; c.lineJoin = "round"; c.strokeText(L[1], 0, 0); c.fillText(L[1], 0, 0); } c.restore();
                }
                sheet(() => him!.draw(c, flex ? "flex" : "pushup", M.big, flex ? 0 : low, "#7d1808", flex ? undefined : M.low > 0.35 || low > 0.4 ? "strain" : a < 0.36 ? "effort" : "cheeky"));
                M.bits = M.bits.filter((b) => b.y < h); for (const b of M.bits) { b.vy += 1500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += dt * 5; shape(b.k ? COOKIE : CLOVER, fx + b.x * (tall ? 0.62 : 1), fl - 300 * kf + b.y, b.r * (tall ? 0.8 : 1.2), b.a, [CREAM, GOLD, "#2a8c7a"][b.k]); }
                c.restore();
            }
            if (cut < h) { // --- the story: the scroll is his training
                const top = Math.max(0, cut), P = 46, off = (tall ? 0 : 0); c.save(); c.beginPath(); c.moveTo(0, h + 2); c.lineTo(0, cut); for (let x = 0; x <= w + P; x += P) c.quadraticCurveTo(x + P / 2, cut - 34 * clamp(gone / 160), x + P, cut); c.lineTo(w, h + 2); c.closePath(); c.clip(); c.fillStyle = CREAM; c.fillRect(0, Math.max(0, top - 40), w, h - top + 42);
                const run = gone - h; const big: [Path2D, number, number, number, string][] = [[COOKIE, 0.88, 0.7, 0.30, "#ffe0b8"], [CLOVER, 0.06, 1.5, 0.22, "#d3ebe0"], [SOFT, 0.92, 2.35, 0.27, "#ffd9cc"], [BURST, 0.10, 3.2, 0.26, "#ffe0b8"], [COOKIE, 0.9, 4.1, 0.25, "#d3ebe0"], [CLOVER, 0.08, 5.0, 0.3, "#ffd9cc"]]; for (const [p, x, y, r, col] of big) { const yy = y * h + h * 0.35 - (run + h) * 0.72; if (yy > -h * 0.4 && yy < h * 1.4) shape(p, x * w, yy, r * (tall ? w * 1.05 : h * 0.9), t * 0.06 + gone * 0.0008 * (x > 0.5 ? 1 : -1), col); }
                const line = h * (tall ? 0.955 : 0.95), len = Math.max(1, travel(page) - h * 0.9), done = clamp(gone / len), rep = gone / (tall ? 150 : 170), n2 = Math.floor(rep), lo = calm ? 0 : 0.5 - 0.5 * Math.cos(rep * 6.2832), st = clamp(1 + (done / 0.72) * 3, 1, 4), k = (tall ? 0.36 : 0.44) * (0.92 + 0.1 * done), box = tall ? shots?.getBoundingClientRect() : undefined, hide = box && box.top < h - 24 && box.bottom > h * 0.8 ? 1 : 0, cx = tall ? w * 0.42 : w * 0.905, end = done > 0.72; c.fillStyle = "#f6cf9a"; c.fillRect(0, line, w, h - line + 2);
                duck += (hide - duck) * (calm ? 1 : 1 - Math.exp(-9 * dt)); c.save(); c.translate(0, duck * 520 * k); c.save(); c.translate(cx - 292 * k, line - 612 * k); c.scale(k, k); him.draw(c, end ? "flex" : "pushup", st, end ? 0 : lo, "#e3b87e", end ? undefined : lo > 0.4 ? "strain" : "effort"); c.restore(); c.fillStyle = RED; c.textAlign = tall ? "left" : "right"; c.font = `${tall ? 74 : 96}px gb-num, sans-serif`; c.fillText(String(n2), tall ? cx + (end ? 150 : 292) * k + 8 : cx - (end ? 170 : 214) * k - 12, line - 12); c.restore(); c.restore();
            }
            if (!calm && seen) go(); else if (M.low > 0.01 && M.low < 0.99) go();
        };
        const go = () => { if (!raf && seen && !dead) raf = requestAnimationFrame(draw); }; const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = 0; go(); } }); io.observe(el);
        // anywhere on the red: press, and he goes down
        let id = -1, sx = 0, sy = 0; const down = (e: PointerEvent) => { if (e.button || id !== -1 || (e.target as HTMLElement).closest("a,button,label,input") || Fr.a < 0.62 || Fr.q > 0.03) return; id = e.pointerId; sx = e.clientX; sy = e.clientY; M.held = true; M.due = true; go(); }, up = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; M.held = false; if (e.type === "pointercancel" && M.low < 0.85) M.due = false; go(); }, key = (e: KeyboardEvent) => { if (e.code !== "Space" || e.repeat || Fr.a < 0.62 || Fr.q > 0.03 || (e.target as HTMLElement).closest("a,button,label,input")) return; e.preventDefault(); M.due = true; go(); };
        stage.addEventListener("pointerdown", down); addEventListener("pointerup", up); addEventListener("pointercancel", up); addEventListener("keydown", key);
        const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); Object.assign(Fr, { a, q, w: f.w, h: f.h }); const ink = q * travel(page) + 44 > f.h ? "dark" : "light"; if (page.dataset.ink !== ink) page.dataset.ink = ink; go(); };
        return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); tick.current = was; stage.removeEventListener("pointerdown", down); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); removeEventListener("keydown", key); delete page.dataset.ink; void sx; void sy; cv.remove(); };
    }, [tick]);
    return <div ref={room} className="gb-room" />;
}

const say = (n: number) => n === 0 ? "Hold to lower him. Let go, and he pushes up." : n < 5 ? `${n}. At five, he gets stronger.` : n === 5 ? "Five. Level 2." : n < 10 ? `${n}. Level 3 is at ten.` : n === 10 ? "Ten. Level 3." : n < 15 ? `${n}. ${15 - n} more for the last level.` : n === 15 ? "Fifteen. Look at him." : `${n}. He can do this all day. Can you?`;
const Try = ({ s, set }: { s: S; set: Set<S> }) => {
    const box = useRef<HTMLDivElement>(null), voice = useRef(s.voice); voice.current = s.voice;
    useEffect(() => { const page = box.current!.closest(".case")!, rep = () => { navigator.vibrate?.(16); set((o) => ({ ...o, reps: o.reps + 1 })); }; page.addEventListener("gb-rep", rep); return () => page.removeEventListener("gb-rep", rep); }, [set]);
    const said = useRef(0); useEffect(() => { if (s.reps === said.current) return; said.current = s.reps; if (!voice.current || !("speechSynthesis" in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(s.reps)); u.lang = "en-US"; u.rate = 1.15; speechSynthesis.speak(u); }, [s.reps]);
    return <div ref={box} className="gb-play"><p className="gb-say" aria-live="polite"><span key={say(s.reps)}>{say(s.reps)}</span></p><div className="gb-dots" aria-hidden>{Array.from({ length: 15 }, (_, i) => <i key={i} className={i < s.reps ? "is-on" : ""} />)}</div><label className="gb-voice"><input type="checkbox" role="switch" checked={s.voice} onChange={(e) => { const v = e.target.checked; set((o) => ({ ...o, voice: v })); }} /><i /><span>Count out loud</span></label></div>;
};
const life: Life<S> = { first: { reps: 0, voice: false }, World, Try, Open: () => null, shots: [{ src: "/world/open/gymbro.webp", say: "Today’s session, ready to start." }, { src: "/world/case/gb-count.webp", say: "It counts. The black screen keeps its own light away from the sensor." }, { src: "/world/case/gb-week.webp", say: "The week, sick days and trips included." }] };
export default life;
