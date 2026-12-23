"use client";

import { useEffect, useRef } from "react";
import { clamp } from "@/components/world/story";
import type { Life, Set, Tick } from "../kit";
import { sideways, travel } from "../kit";

const mix = (a: number, b: number, t: number) => a + (b - a) * t, step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
type S = { v: number[]; odd: number };
const NAME = Array.from("AdPulse"), CALM = [2.6, 2.9, 2.4, 2.7, 3.0, 2.5, 2.8], TOP = 6.6;
/** the app's own rule, line for line: how far each one stands from the average, and two steps away is too far */
const judge = (v: number[]) => { const mean = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length) || 1e-6; let odd = -1, far = 2; v.forEach((x, i) => { const z = Math.abs(x - mean) / sd; if (z >= far) { far = z; odd = i; } }); return { mean, sd, odd }; };
let put: Set<S> = () => {};
const QUIET = "#c9f04b", LOUD = "#ff5d38", INK = "#12150b";
/** one heartbeat, seen from its middle, in pixels */
const beat = (d: number) => { const g = (x: number, s: number) => Math.exp(-(x * x) / (2 * s * s)); return 0.13 * g(d + 44, 11) - 0.2 * g(d + 13, 4.5) + g(d, 6) - 0.34 * g(d - 13, 6) + 0.22 * g(d - 50, 15); };

function World({ s, tick }: { s: S; tick: Tick }) {
    const room = useRef<HTMLDivElement>(null), now = useRef(s), wake = useRef(() => {}); now.current = s;
    useEffect(() => { wake.current(); }, [s]);
    useEffect(() => {
        const el = room.current!, page = el.closest<HTMLElement>(".case")!, stage = page.querySelector<HTMLElement>(".case-stage")!, held = page.querySelector<HTMLElement>(".case-held")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, tall = matchMedia("(max-width: 959.98px)").matches, cv = document.createElement("canvas"); cv.className = "ap-air"; el.appendChild(cv); const c = cv.getContext("2d", { alpha: false })!;
        const face = `${getComputedStyle(page).getPropertyValue("--font-clash").trim() || "sans-serif"}, sans-serif`, F = 200, box: { l: number; w: number; u: number; h: number; top: number }[] = [], Fr = { a: 0, q: 0, w: innerWidth, h: innerHeight }, v = [...now.current.v], hop = NAME.map(() => ({ y: 0, v: 0 }));
        let ready = false, dead = false, seen = true, raf = 0, last = 0, t = 0, W = 0, HH = 0, odd = -1, heat = 0, seat = { x: 0, y: 0 }, tone = QUIET, from = QUIET, wave = 1, next = 1.1, drag = -1, near = -1, born = 0; const beats: { x: number; k: number; d: number }[] = [];
        document.fonts.load(`700 40px ${face}`, "AdPulse").catch(() => []).then(() => { c.font = `700 ${F}px ${face}`; NAME.forEach((ch) => { const m = c.measureText(ch); box.push({ l: m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, u: m.actualBoundingBoxAscent, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, top: m.width }); }); ready = true; go(); });
        type Box = { x: number; y: number; w: number; h: number };
        /** where a letter stands, and where the same letter lies once it has become an advert */
        const TIGHT = F * 0.05, HI = 0.545, LO = 0.745; const letter = (i: number): Box => { const { w, h } = Fr; if (tall) { const up = i < 2, set2 = up ? [0, 1] : [2, 3, 4, 5, 6], wide = set2.reduce((q, k) => q + box[k].w, 0) + TIGHT * (set2.length - 1), z = Math.min((w * (up ? 0.86 : 0.9)) / wide, (h * 0.2) / (F * 0.72)), base = h * (up ? HI : LO); let x = w * 0.05; for (const k of set2) { if (k === i) break; x += (box[k].w + TIGHT) * z; } const b = box[i]; return { x, y: base - b.u * z, w: b.w * z, h: b.h * z }; }
            const wide = box.reduce((q, b) => q + b.w, 0) + 20 * 6, z = Math.min((w * 0.88) / wide, (h * 0.46) / box[1].u); let x = (w - wide * z) / 2; for (let k = 0; k < i; k++) x += box[k].w * z + 20 * z; const b = box[i]; return { x, y: h * 0.655 - b.u * z, w: b.w * z, h: b.h * z }; };
        const bars = () => { const { w, h } = Fr; if (tall) { const y0 = 356, y1 = h - 34, g = 9, th = (y1 - y0 - g * 6) / 7; return { y0, y1, th, g, x0: 22, x1: w - 18, unit: (w - 22 - 18) / TOP }; } const x0 = w * 0.47, x1 = w - 40, g = 16, th = (x1 - x0 - g * 6) / 7; return { x0, x1, th, g, y1: h * 0.86, y0: 0, unit: (h * 0.86 - 116) / TOP }; };
        const bar = (i: number): Box => { const B = bars(), n = v[i] * B.unit; return tall ? { x: B.x0, y: B.y0 + i * (B.th + B.g), w: n, h: B.th } : { x: B.x0 + i * (B.th + B.g), y: B.y1 - n, w: B.th, h: n }; };
        const pill = (x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect(x, y, Math.max(1, w), Math.max(1, h), Math.min(r, w / 2, h / 2)); };
        const jolt = () => { if (calm) return; held.animate([{ transform: "none" }, { transform: "translate(-13px, 7px) rotate(-0.5deg)" }, { transform: "translate(11px, -6px) rotate(0.45deg)" }, { transform: "translate(-7px, 3px) rotate(-0.25deg)" }, { transform: "translate(4px, -1px)" }, { transform: "none" }], { duration: 420, easing: "ease-out" }); try { navigator.vibrate?.([35, 40, 70]); } catch { /* not every phone can */ } };
        const draw = (n: number) => {
            raf = 0; const dt = last ? Math.min(0.04, (n - last) / 1000) : 1 / 60; last = n; const { a, q, w, h } = Fr; if (!h || !ready) return; if (!calm) { t += dt; born = Math.min(1, born + dt / 0.9); } else born = 1;
            const dpr = Math.min(devicePixelRatio || 1, 2), PW = Math.round(w * dpr), PH = Math.round(h * dpr); if (PW !== W || PH !== HH) { W = cv.width = PW; HH = cv.height = PH; } c.setTransform(dpr, 0, 0, dpr, 0, 0);
            const gone = q * travel(page), m = calm ? (a > 0.5 ? 1 : 0) : step(0.1, 0.86, a), foot = step(h * 0.25, h * 0.95, gone), st = now.current; for (let i = 0; i < 7; i++) v[i] += (st.v[i] - v[i]) * (calm || drag === i ? 1 : 1 - Math.exp(-11 * dt));
            // caught: the page jumps, and the colour runs out from the one that did it
            const want = m > 0.6 && foot < 0.6 ? st.odd : -1; if (want !== odd) { const hot = want >= 0; if (hot) { const b = bar(want); seat = tall ? { x: b.x + b.w, y: b.y + b.h / 2 } : { x: b.x + b.w / 2, y: b.y }; } if (hot !== odd >= 0) { from = tone; tone = hot ? LOUD : QUIET; wave = calm ? 1 : 0; if (hot) jolt(); } odd = want; } wave = Math.min(1, wave + dt / 0.55); heat += ((odd >= 0 ? 1 : 0) - heat) * (1 - Math.exp(-7 * dt)); page.style.setProperty("--ground", tone);
            c.fillStyle = from; c.fillRect(0, 0, w, h); if (wave > 0) { const e = 1 - (1 - wave) ** 3; c.fillStyle = tone; c.beginPath(); c.arc(seat.x, seat.y - gone, e * Math.hypot(w, h) * 1.05 + (wave >= 1 ? 9999 : 0), 0, 7); c.fill(); }
            // the heart: a beat now and then, quicker when something is wrong
            next -= dt; if (!calm && next < 0) { beats.push({ x: -80, k: odd >= 0 ? 1.25 : 1, d: 1 }); next = odd >= 0 ? 0.62 : foot > 0.5 ? 1.7 : 2.3; } const pace = (tall ? 330 : 780) * (1 + heat * 0.6); for (let i = beats.length - 1; i >= 0; i--) { beats[i].x += beats[i].d * pace * dt; if (beats[i].x > w * 2.4 || beats[i].x < -200) beats.splice(i, 1); } const at = (x: number) => beats.reduce((y, b) => y + b.k * beat(x - b.x), 0);
            const two = tall ? w * 1.02 : 0, line = (y: number, x0: number, x1: number, size: number, off: number, lw: number) => { c.strokeStyle = INK; c.lineWidth = lw; c.lineJoin = c.lineCap = "round"; c.beginPath(); for (let x = x0; x <= x1; x += 2.5) c.lineTo(x, y - at(x + off) * size); c.stroke(); };
            c.save(); c.translate(0, -gone);
            if (gone < h * 1.05) {
                const B = bars(), J = judge(v), lw = tall ? 7 : 12;
                // what is usual: everything within two steps of the average
                const show = step(0.72, 1, m); if (show > 0) { const lo = Math.max(0, J.mean - 2 * J.sd), hi = J.mean + 2 * J.sd; c.globalAlpha = show * 0.13; c.fillStyle = INK; if (tall) { pill(B.x0 + lo * B.unit, B.y0 - 10, (hi - lo) * B.unit, B.y1 - B.y0 + 20, 16); } else pill(B.x0 - 20, B.y1 - hi * B.unit, B.x1 - B.x0 + 40, (hi - lo) * B.unit, 22); c.fill(); c.globalAlpha = 1; }
                NAME.forEach((ch, i) => { const L = letter(i), R = bar(i), late = clamp((m - i * 0.035) / 0.79), e = late * late * (3 - 2 * late), o = hop[i], cx = L.x + L.w / 2, push = at(tall && i > 1 ? cx + two : cx) * (tall ? 30 : 74) * (1 - e); o.v += ((push - o.y) * 260 - o.v * 15) * dt; o.y += o.v * dt; const rise = calm ? 0 : (1 - (1 - clamp(born * 1.7 - i * 0.1)) ** 3), x = mix(L.x, R.x, e), y = mix(L.y + (1 - rise) * h * 0.3, R.y, e) - o.y, bw = mix(L.w, R.w, e), bh = mix(L.h, R.h, e), b = box[i], hot = odd === i;
                    c.globalAlpha = calm ? 1 : clamp(rise * 3); c.fillStyle = INK; const fill = step(0.42, 0.86, e); const z = step(0.3, 0.8, e), fit = Math.min(bw / b.w, bh / b.h) * 0.62, sx = mix(bw / b.w, fit, z), sy = mix(bh / b.h, fit, z), letter2 = (ink: string) => { c.save(); c.translate(x + (bw - b.w * sx) / 2, y + (bh - b.h * sy) / 2); c.scale(sx, sy); c.font = `700 ${F}px ${face}`; c.textAlign = "left"; c.textBaseline = "alphabetic"; c.fillStyle = ink; c.fillText(ch, b.l, b.u); c.restore(); }; if (fill < 1) letter2(INK); if (fill > 0) { const r = mix(4, tall ? 15 : 22, e); if (tall) pill(x, y, bw * fill, bh, r); else pill(x, y + bh * (1 - fill), bw, bh * fill, r); c.fill(); /* inside the bar the letter turns light, so the name can be read until the numbers are there */ const stay = 1 - step(0.8, 0.96, e); if (stay > 0) { c.save(); c.clip(); c.globalAlpha *= stay; letter2(tone); c.restore(); } }
                    const k = step(0.84, 1, e); if (k > 0) { c.globalAlpha = k; c.fillStyle = tone; c.font = `700 ${tall ? 22 : 30}px ${face}`; c.textBaseline = "middle"; const txt = st.v[i].toFixed(1), grab = near === i || drag === i ? 1.35 : 1; if (tall) { c.textAlign = "right"; if (R.w > 92) c.fillText(txt, R.x + R.w - 28, R.y + R.h / 2 + 1); else { c.fillStyle = INK; c.textAlign = "left"; c.fillText(txt, R.x + R.w + 24, R.y + R.h / 2 + 1); } c.fillStyle = tone; pill(R.x + R.w - 15, R.y + R.h / 2 - 9 * grab, 5, 18 * grab, 3); c.fill(); } else { c.textAlign = "center"; if (R.h > 92) c.fillText(txt, R.x + R.w / 2, R.y + 50); else { c.fillStyle = INK; c.fillText(txt, R.x + R.w / 2, R.y - 32); } c.fillStyle = tone; pill(R.x + R.w / 2 - 14 * grab, R.y + 13, 28 * grab, 6, 3); c.fill(); } c.textAlign = "left"; c.textBaseline = "alphabetic"; } if (hot && show > 0) { c.globalAlpha = show; c.strokeStyle = INK; c.lineWidth = 4; const p = 1 + 0.5 * Math.sin(t * 9); const g2 = 7 + p * 3; pill(R.x - g2, R.y - g2, R.w + g2 * 2, R.h + g2 * 2, (tall ? 15 : 22) + g2); c.stroke(); } c.globalAlpha = 1; });
                // the line they all stand on
                if (tall) { const off = m * w * 1.1; c.save(); c.globalAlpha = 1 - step(0.35, 0.8, m); line(h * HI + lw * 0.9 - off * 0.2, 0, w, 44, 0, lw); line(h * LO + lw * 0.9 + off * 0.3, 0, w, 44, two, lw); c.restore(); if (m > 0.5) { c.globalAlpha = step(0.6, 1, m); c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); for (let y = B.y0 - 16; y <= B.y1 + 10; y += 2.5) c.lineTo(B.x0 - 8 + at(y * 0.9) * 10, y); c.stroke(); c.globalAlpha = 1; } }
                else line(mix(h * 0.655, B.y1, m) + lw / 2 + 3, 0, w, mix(92, 58, m), 0, lw);
            }
            c.restore();
            if (foot > 0) { c.globalAlpha = foot; line(h - (tall ? 34 : 44), 0, w, tall ? 50 : 78, 0, tall ? 7 : 12); c.globalAlpha = 1; }
            if (!calm || wave < 1 || Math.abs(heat - (odd >= 0 ? 1 : 0)) > 0.02 || v.some((x, i) => Math.abs(x - st.v[i]) > 0.004)) go();
        };
        const go = () => { if (!raf && seen && !dead) raf = requestAnimationFrame(draw); }; wake.current = go; const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = 0; go(); } }); io.observe(el);
        // a finger on the page is a heartbeat; on a bar, once they stand there, it moves that bar
        const open = () => Fr.a > 0.88 && Fr.q < 0.02, find = (x: number, y: number) => { if (!open()) return -1; const B = bars(); if (tall) { if (y < B.y0 - 6 || y > B.y1 + 6) return -1; return Math.min(6, Math.max(0, Math.floor((y - B.y0 + B.g / 2) / (B.th + B.g)))); } if (x < B.x0 - 8 || y < 100) return -1; const i = Math.floor((x - B.x0 + B.g / 2) / (B.th + B.g)); return i < 0 || i > 6 ? -1 : i; };
        let grip = 0, touched = -1; const side = sideways(stage), val = (e: PointerEvent) => { const B = bars(); return tall ? (e.clientX - B.x0) / B.unit : (B.y1 - e.clientY) / B.unit; }, move2 = (i: number, x: number) => put((o) => { const w = [...o.v]; w[i] = Math.round(clamp(x / TOP, 0.4 / TOP, 1) * TOP * 10) / 10; return { v: w, odd: judge(w).odd }; });
        const down = (e: PointerEvent) => { if (e.button || (e.target as HTMLElement).closest("a,button")) return; const i = find(e.clientX, e.clientY); if (i >= 0 && e.pointerType !== "mouse") { /* it may only be a thumb on its way down the page: see move */ if (e.isPrimary) touched = i; } else if (i >= 0) { drag = i; const x = val(e); grip = Math.abs(x - v[i]) < 0.9 ? v[i] - x : 0; e.preventDefault(); stage.setPointerCapture(e.pointerId); if (!grip) move2(i, x); } else if (Fr.a < 0.3) { beats.push({ x: e.clientX + (tall && e.clientY > Fr.h * 0.5 ? Fr.w * 1.02 : 0), k: 1.5, d: 1 }); } go(); };
        const move = (e: PointerEvent) => { if (touched >= 0 && e.pointerType !== "mouse") { if (!side.mine() || !open()) return; drag = touched; touched = -1; grip = v[drag] - val(e); } if (drag >= 0) { move2(drag, val(e) + grip); go(); return; } if (e.pointerType === "mouse") { const i = find(e.clientX, e.clientY); if (i !== near) { near = i; stage.style.cursor = i >= 0 ? "ns-resize" : ""; go(); } } }, up = () => { drag = touched = -1; go(); };
        stage.addEventListener("pointerdown", down); stage.addEventListener("pointermove", move); stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
        const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); Object.assign(Fr, { a, q, w: f.w, h: f.h }); go(); };
        return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); tick.current = was; wake.current = () => {}; stage.style.cursor = ""; side.off(); stage.removeEventListener("pointerdown", down); stage.removeEventListener("pointermove", move); stage.removeEventListener("pointerup", up); stage.removeEventListener("pointercancel", up); cv.remove(); };
    }, [tick]);
    return <div ref={room} className="ap-room" />;
}

const Open = ({ set }: { s: S; set: Set<S> }) => { useEffect(() => { put = set; return () => { put = () => {}; }; }, [set]); return null; };
function Try({ s, set }: { s: S; set: Set<S> }) {
    const { mean, sd, odd } = judge(s.v), x = s.v[odd], hot = odd >= 0;
    return (
        <div className="ap-play">
            <p className="ap-say" aria-live="polite">{hot ? <><b>Caught.</b> Ad {odd + 1} brings back {x.toFixed(1)} for every 1 spent. {x > mean ? "Give it more." : "Stop paying for it."}</> : sd > 1 ? <><b>Several at once.</b> They hide each other: this rule looks for the one that stands apart. Put one back.</> : <><b>All quiet.</b> Each ad brings back about {mean.toFixed(1)} for every 1 spent.</>}</p>
            <button type="button" onClick={() => set(() => { const v = [...CALM]; if (!hot) v[4] = 5.9; return { v, odd: judge(v).odd }; })}>{hot ? "Calm it down" : "Make one jump"}</button>
            <div className="ap-keys">{s.v.map((n, i) => <input key={i} type="range" min={0.4} max={TOP} step={0.1} value={n} aria-label={`What ad ${i + 1} brings back`} onChange={(e) => { const y = +e.target.value; set((o) => { const v = [...o.v]; v[i] = y; return { v, odd: judge(v).odd }; }); }} />)}</div>
        </div>
    );
}
const life: Life<S> = { first: { v: CALM, odd: -1 }, World, Open, Try, shots: [{ src: "/world/open/adpulse.webp", say: "The first screen: six numbers, then the months. Its words are in French." }] };
export default life;
