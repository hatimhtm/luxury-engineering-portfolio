"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle } from "@phosphor-icons/react";
import { clamp } from "@/components/world/story";
import type { Life, Set, Tick } from "../kit";
import { sized, travel } from "../kit";

const mix = (a: number, b: number, t: number) => a + (b - a) * t, step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** day: how far time was moved. fresh: the day on which a card was renewed, or -1 */
type S = { day: number; fresh: number[] };
/** invented people. ends: in how many days the paper runs out */
const STAFF = [["Callum", "Licence", 71], ["Greta", "Licence", 16], ["Isaiah", "First aid", 118], ["Odessa", "Licence", 47], ["Priya", "Training", 149], ["Rafael", "TB test", 33], ["Winnie", "Licence", 210], ["Dmitri", "First aid", 88], ["Nadia", "Licence", 131], ["Tomas", "Training", 102], ["Amina", "Licence", 163], ["Jonah", "TB test", 240]] as const;
const SPAN = 180, leftOf = (s: S, i: number) => (s.fresh[i] >= 0 ? s.fresh[i] + 365 : STAFF[i][2]) - s.day, level = (d: number) => (d < 0 ? 4 : d <= 14 ? 3 : d <= 30 ? 2 : d <= 60 ? 1 : 0), HUE = ["#e9f4f6", "#ffe27a", "#ffb03b", "#ff5a4a", "#ff5a4a"];

/** at the foot, the year goes by: every paper that ends is announced three times before it does */
function World({ tick }: { s: S; tick: Tick }) {
    const room = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const el = room.current!, page = el.closest<HTMLElement>(".case")!, stage = page.querySelector<HTMLElement>(".case-stage")!, cv = document.createElement("canvas"); cv.className = "hh-air"; el.appendChild(cv); const c = cv.getContext("2d")!, body = getComputedStyle(page).fontFamily, MO = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], from = new Date(), day = (n: number) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + n); let W = 0, H = 0, was0 = -1;
        const was = tick.current; tick.current = (p, a, q, f) => {
            was?.(p, a, q, f); const gone = q * travel(page), up = step(0, f.h * 0.7, gone), small = f.w < 960, h = small ? 92 : 128, dpr = Math.min(devicePixelRatio || 1, 2); if (up <= 0 && was0 === 0) return; was0 = up; if (W !== f.w * dpr) { W = cv.width = f.w * dpr; H = cv.height = h * dpr; cv.style.height = `${h}px`; } void H; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, f.w, h); cv.style.transform = `translate3d(0, ${((1 - up) * h).toFixed(1)}px, 0)`; c.fillStyle = "#0a5470"; c.fillRect(0, 0, f.w, h);
            const px = small ? 9 : 13, at = gone / (small ? 26 : 22), n0 = f.w * (small ? 0.3 : 0.26), first = Math.floor(at - n0 / px) - 1, last = Math.ceil(at + (f.w - n0) / px) + 1; c.textAlign = "left"; for (let d = first; d <= last; d++) { const x = n0 + (d - at) * px, dt = day(d), one = dt.getDate() === 1; c.fillStyle = d < at ? "rgb(255 255 255 / 0.36)" : "rgb(255 255 255 / 0.8)"; const len = one ? 34 : dt.getDay() === 1 ? 20 : 11; c.fillRect(x - 1, h - len, 2, len); if (one) { c.font = `600 ${small ? 16 : 19}px ${body}`; c.fillText(MO[dt.getMonth()], x + 8, h - (small ? 22 : 24)); } }
            for (let k = Math.floor((first - 80) / 44); k * 44 < last + 70; k++) { const end = k * 44 + 30; if (end < 10) continue; const x = n0 + (end - at) * px, lv = level(end - at); if (x < -40 || x > f.w + 60) continue; const y = small ? 24 : 32, r = small ? 11 : 15, bump = lv ? 1 + 0.4 * Math.exp(-(([0, 60, 30, 14, 0][lv] - (end - at)) * 1.6)) : 1; c.fillStyle = lv === 4 ? "rgb(255 255 255 / 0.3)" : HUE[lv]; c.fillRect(x - 1.5, y, 3, h - y); c.beginPath(); c.arc(x, y, r * bump, 0, 7); c.fill(); }
            c.fillStyle = "#fff"; c.fillRect(n0 - 2, 0, 4, h); c.beginPath(); c.moveTo(n0 - 11, 0); c.lineTo(n0 + 11, 0); c.lineTo(n0, 15); c.fill();
        };
        return () => { tick.current = was; cv.remove(); };
    }, [tick]);
    return <div ref={room} className="hh-room" />;
}

type Card = { x: number; y: number; r: number; vx: number; vy: number; vr: number; f: number; vf: number; lv: number; off: boolean; s: number; vs: number; fresh: number };
function Open({ s, set, tick }: { s: S; set: Set<S>; tick: Tick }) {
    const root = useRef<HTMLDivElement>(null), now = useRef(s), wake = useRef(() => {}); now.current = s;
    useEffect(() => { wake.current(); }, [s]);
    useEffect(() => {
        const el = root.current!, page = el.closest<HTMLElement>(".case")!, held = page.querySelector<HTMLElement>(".case-held")!, tray = page.querySelector<HTMLElement>(".case-try")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, E = Array.from(el.querySelectorAll<HTMLElement>(".hh-card")), Fr = { a: 0, w: innerWidth, h: innerHeight }; let raf = 0, last = 0, t = 0, dead = false, seen = true;
        const C: Card[] = STAFF.map(() => ({ x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, f: 0, vf: 0, lv: 0, off: false, s: 1, vs: 0, fresh: -1 }));
        const draw = (n: number) => {
            raf = 0; const dt = last ? Math.min(0.034, (n - last) / 1000) : 1 / 60; last = n; t += dt; const { a: a0, w, h } = Fr, a = calm ? (a0 > 0.5 ? 1 : 0) : a0, tall = w < 960, st = now.current; let busy = false;
            // twelve cards held up side by side make one name
            const cols = tall ? 3 : 6, rows = tall ? 3 : 2, gap = tall ? 5 : 8, tw = tall ? (w - 32 - gap * 2) / 3 : Math.min(w * 0.145, h * 0.262), th = tall ? tw * 0.92 : tw * 1.02, full = tw * cols + gap * (cols - 1), high = th * rows + gap * (rows - 1), ox = (w - full) / 2, oy = h * (tall ? 0.57 : 0.485) - high / 2;
            // then each one takes its place on the wall
            const nc = tall ? 3 : 4, g2 = tall ? 9 : 16, side = Math.max(40, (w - 1360) / 2), top = tall ? sized(tray).top + tray.querySelector<HTMLElement>(".hh-top")!.offsetHeight + tray.querySelector("h2")!.offsetHeight + 26 : 0, W = tall ? (w - 32 - g2 * 2) / 3 : Math.min(166, (w * 0.5 - g2 * 3) / 4), H = tall ? clamp((h - top - 138 - g2 * 3) / 4, 84, 128) : Math.min(W * 1.2, (h - 170) / 3 - g2), x0 = tall ? 16 : w - side - W * 4 - g2 * 3, y0 = tall ? top : (h + 84 - H * 3 - g2 * 2) / 2;
            el.style.setProperty("--nw", `${full}px`); el.style.setProperty("--nh", `${high}px`);
            C.forEach((c, i) => {
                const e = E[i], cc = i % cols, rr = Math.floor(i / cols), spare = rr >= rows, X1 = ox + cc * (tw + gap) + tw / 2, Y1 = spare ? h * 0.57 : oy + rr * (th + gap) + th / 2, X2 = x0 + (i % nc) * (W + g2) + W / 2, Y2 = y0 + Math.floor(i / nc) * (H + g2) + H / 2, d = leftOf(st, i), lv = level(d); let cw = W, ch = H;
                if (a < 0.999) { const turn = step(0.05 + cc * 0.045 + rr * 0.05, 0.3 + cc * 0.045 + rr * 0.05, a), go2 = step(0.34 + i * 0.022, 0.7 + i * 0.022, a); cw = mix(tw, W, go2); ch = mix(th, H, go2); c.x = mix(X1, X2, go2); c.y = mix(Y1, Y2, go2) - Math.sin(go2 * Math.PI) * h * 0.05; c.r = Math.sin(go2 * Math.PI) * (i % 2 ? 5 : -5); c.f = turn; c.s = 1 - Math.sin(turn * Math.PI) * 0.1; c.vx = c.vy = c.vr = c.vf = c.vs = 0; c.lv = lv; c.off = lv === 4; e.style.opacity = spare ? `${step(0.3, 0.42, a)}` : ""; }
                else {
                    e.style.opacity = ""; if (c.fresh !== st.fresh[i]) { if (st.fresh[i] >= 0) { c.f = -1; c.vf = 5; c.vs = 1.6; /* once right round, and it stops */ c.off = false; } c.fresh = st.fresh[i]; c.lv = lv; } if (lv !== c.lv) { if (lv > c.lv && lv < 4) { c.vr += (i % 2 ? 1 : -1) * 90 * lv; c.vs += 1.4; } c.lv = lv; c.off = lv === 4; if (c.off) { c.vy = -160; c.vr = (i % 2 ? 1 : -1) * 130; c.vx = (i % 2 ? 1 : -1) * 40; } }
                    if (calm) { c.x = X2; c.y = c.off ? h + 300 : Y2; c.r = 0; c.f = 1; c.s = 1; }
                    else if (c.off) { if (c.y < h + 260) { c.vy += 2300 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r += c.vr * dt; busy = true; } }
                    else { const tilt = lv === 3 ? (i % 2 ? 9 : -9) + Math.sin(t * 3 + i) * 1.6 : 0; if (lv === 3) busy = true; c.vx += ((X2 - c.x) * 190 - c.vx * 21) * dt; c.vy += ((Y2 - c.y) * 190 - c.vy * 21) * dt; c.vr += ((tilt - c.r) * 120 - c.vr * 8) * dt; c.vs += ((1 - c.s) * 300 - c.vs * 20) * dt; c.vf += ((1 - c.f) * 60 - c.vf * 13) * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r += c.vr * dt; c.s += c.vs * dt; c.f += c.vf * dt; if (Math.abs(c.vx) + Math.abs(c.vy) + Math.abs(c.vr) + Math.abs(c.vf) * 20 + Math.abs(c.vs) * 100 > 1 || Math.abs(X2 - c.x) + Math.abs(Y2 - c.y) > 0.4) busy = true; else if (Math.abs(c.f - 1) > 0.001) { c.f = 1; busy = true; } }
                }
                e.style.visibility = c.y > h + 240 ? "hidden" : "visible"; e.style.zIndex = c.off ? "30" : `${10 + lv}`; e.style.width = `${cw.toFixed(1)}px`; e.style.height = `${ch.toFixed(1)}px`; e.style.setProperty("--ox", `${(-cc * (tw + gap)).toFixed(1)}px`); e.style.setProperty("--oy", `${(-rr * (th + gap)).toFixed(1)}px`); e.style.transform = `translate3d(${(c.x - cw / 2).toFixed(2)}px, ${(c.y - ch / 2).toFixed(2)}px, 0) perspective(900px) rotate(${c.r.toFixed(2)}deg) rotateX(${((c.f - 1) * 180).toFixed(1)}deg) scale(${c.s.toFixed(4)})`;
            });
            if (busy && !calm) go(); else last = 0;
        };
        const go = () => { if (!raf && seen && !dead) raf = requestAnimationFrame(draw); }; wake.current = go; const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = 0; go(); } }); io.observe(held); const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); const ch = Fr.a !== a || Fr.w !== f.w || Fr.h !== sized(held).high; Object.assign(Fr, { a, w: f.w, h: sized(held).high }); if (ch) go(); }; const ro = new ResizeObserver(go); ro.observe(tray);
        return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); tick.current = was; };
    }, [tick]);
    return (
        <div ref={root} className="hh-wall">{STAFF.map(([n, what], i) => { const d = leftOf(s, i), lv = level(d); return (
            <button key={n} type="button" className={`hh-card is-${lv}`} style={{ "--c": HUE[lv] } as React.CSSProperties} tabIndex={lv === 4 ? -1 : 0} aria-label={`${n}, ${what}, ${d < 0 ? "expired" : `${d} days left`}. Press to renew.`} onClick={() => set((o) => ({ ...o, fresh: o.fresh.map((x, k) => (k === i ? o.day : x)) }))}>
                <span className="hh-face"><b>{n}</b><small>{what}</small><span className="hh-days">{d > 300 ? <CheckCircle size={34} weight="fill" /> : <><i>{Math.max(0, d)}</i> days</>}</span></span>
                <span className="hh-back display" aria-hidden><span>Hope<br /> HR</span></span>
            </button>); })}</div>
    );
}
function Try({ s, set }: { s: S; set: Set<S> }) {
    const lv = STAFF.map((_, i) => level(leftOf(s, i))), off = lv.filter((x) => x === 4).length, soon = lv.filter((x) => x > 0 && x < 4).length, who = STAFF.findIndex((_, i) => lv[i] === 4), [when, setWhen] = useState("Today");
    useEffect(() => { const d = new Date(); d.setDate(d.getDate() + s.day); setWhen(s.day ? d.toLocaleDateString("en-GB", { day: "numeric", month: "long" }) : "Today"); }, [s.day]);
    return (
        <div className="hh-play">
            <p className="hh-top" aria-live="polite">{off ? `${off === 1 ? `${STAFF[who][0]} is` : `${off} people are`} off the schedule. Move back and renew in time.` : soon ? `${soon} to renew. Press a card before it falls.` : "Everyone is clear to work. Move time forward."}</p>
            <div className="hh-time"><p><b>{when}</b><span>{s.day ? `in ${s.day} days` : ""}</span></p><div className="hh-line" style={{ "--v": s.day / SPAN } as React.CSSProperties}><i /><input type="range" min={0} max={SPAN} value={s.day} aria-label="Move time forward" aria-valuetext={when} onChange={(e) => { const v = +e.target.value; set((o) => ({ day: v, fresh: v === 0 ? o.fresh.map(() => -1) : o.fresh.map((x) => (x > v ? -1 : x)) })); }} /><span aria-hidden /></div></div>
        </div>
    );
}
const life: Life<S> = { first: { day: 0, fresh: STAFF.map(() => -1) }, World, Open, Try, shots: [{ src: "/world/open/hopehr.webp", ph: "/world/case/hh-ph.webp", say: "The real app, with invented people.", wide: true }] };
export default life;
