"use client";

import { useEffect, useRef } from "react";
import { SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";
import { clamp } from "@/components/world/story";
import type { Life, Set, Tick } from "../kit";
import { travel } from "../kit";
import { Band } from "./fader-band";

const mix = (a: number, b: number, t: number) => a + (b - a) * t, step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
type S = { v: number[]; off: boolean[]; on: boolean };
/** the five letters, what each of them plays, and its colour */
const CH = [{ l: "F", is: "Music", c: "#ff5a5f" }, { l: "a", is: "A game", c: "#ffb800" }, { l: "d", is: "A call", c: "#1f3bff" }, { l: "e", is: "A film", c: "#00a88f" }, { l: "r", is: "The clock", c: "#8a3ffc" }], INK = "#121a3d";
const heard = (s: S, i: number) => (s.off[i] ? 0 : s.v[i]);
const live = { lv: [0, 0, 0, 0, 0] };

function World({ s, tick }: { s: S; tick: Tick }) {
    const room = useRef<HTMLDivElement>(null), now = useRef(s), band = useRef<Band | null>(null); now.current = s;
    useEffect(() => { if (s.on && !band.current) { try { band.current = new Band(s.v.map((_, i) => heard(s, i))); void band.current.ctx.resume(); } catch { /* no sound here */ } } if (!s.on && band.current) { band.current.stop(); band.current = null; } s.v.forEach((_, i) => band.current?.set(i, heard(s, i))); }, [s]);
    useEffect(() => { const hush = () => { const c = band.current?.ctx; if (c) void (document.hidden ? c.suspend() : c.resume()); }; document.addEventListener("visibilitychange", hush); return () => { document.removeEventListener("visibilitychange", hush); band.current?.stop(); band.current = null; }; }, []);
    useEffect(() => {
        const el = room.current!, page = el.closest<HTMLElement>(".case")!, stage = page.querySelector<HTMLElement>(".case-stage")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, tall = matchMedia("(max-width: 959.98px)").matches, cv = document.createElement("canvas"); cv.className = "fd-air"; el.appendChild(cv); const c = cv.getContext("2d", { alpha: false })!, F = 200, face = `${getComputedStyle(page).getPropertyValue("--font-clash").trim() || "sans-serif"}, sans-serif`, Fr = { a: 0, q: 0, w: innerWidth, h: innerHeight };
        let ready = false, dead = false, seen = true, raf = 0, last = 0, t = 0, W = 0, HH = 0, born = 0, box: { l: number; w: number; u: number; h: number }[] = []; const lv = live.lv, meters = page.getElementsByClassName("fd-row") as HTMLCollectionOf<HTMLElement>, hand = { x: -1, k: 0 }, bob = CH.map(() => ({ y: 0, v: 0 }));
        document.fonts.load(`700 40px ${face}`, "Fader").catch(() => []).then(() => { c.font = `700 ${F}px ${face}`; box = CH.map(({ l }) => { const m = c.measureText(l); return { l: m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, u: m.actualBoundingBoxAscent, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent }; }); ready = true; go(); });
        const draw = (n: number) => {
            raf = 0; const dt = last ? Math.min(0.045, (n - last) / 1000) : 1 / 60; last = n; const { a, q, w, h } = Fr; if (!h || !ready) return; if (!calm) t += dt; born = calm ? 1 : Math.min(1, born + dt / 1.1); const gone = q * travel(page), foot = step(0, h * 0.8, gone), m = calm ? (a > 0.5 ? 1 : 0) : step(0.06, 0.84, a), st = now.current;
            const dpr = Math.min(devicePixelRatio || 1, 2), PW = Math.round(w * dpr), PH = Math.round(h * dpr); if (PW !== W || PH !== HH) { W = cv.width = PW; HH = cv.height = PH; } c.setTransform(dpr, 0, 0, dpr, 0, 0);
            // how loud each one is: heard, when the sound is on; otherwise the same beat, imagined
            CH.forEach((_, i) => { const beat = [Math.exp(-((t * 1.63) % 1) * 3.2), 0.35 + 0.65 * Math.abs(Math.sin(t * 9.1) * Math.sin(t * 3.3)), (t % 5) < 2.4 ? 0.4 + 0.6 * Math.abs(Math.sin(t * 6.4)) : 0.05, 0.42 + 0.4 * Math.sin(t * 1.0), Math.exp(-((t * 1.63) % 1) * 9)][i], to = band.current ? band.current.level(i) : (calm ? 0.6 : beat) * Math.min(1.25, (heard(st, i) / 100) ** 1.3); lv[i] += (to - lv[i]) * (1 - Math.exp(-(to > lv[i] ? 26 : 8) * dt)); meters[i]?.style.setProperty("--l", clamp(lv[i]).toFixed(3)); });
            const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#c6d2ff"); g.addColorStop(1, "#97abf2"); c.fillStyle = g; c.fillRect(0, 0, w, h);
            // five ribbons of sound. Behind the name first, then one along each slider's height, then together at the foot
            const wave = (i: number, x: number, amp: number) => { const u = x / w, f = [1.6, 4.6, 3.1, 1.1, 6.2][i], near = hand.k * Math.exp(-(((x - hand.x) / (w * 0.13)) ** 2)); return (Math.sin(u * 6.283 * f - t * [2.1, 4.4, 3.4, 1.3, 5][i] + i * 1.9) * 0.62 + Math.sin(u * 6.283 * f * 1.9 + t * [1.3, 2.7, 2, 0.8, 3][i]) * 0.38) * amp * (1 + near * 1.6) * (0.4 + 0.6 * Math.sin(Math.PI * clamp(u * 0.94 + 0.03))); };
            const ribbon = (i: number) => { const spread = tall ? h * 0.075 : h * 0.105, y0 = h * (tall ? 0.52 : 0.47) + (i - 2) * spread, yF = h - (tall ? 62 : 84) + (i - 2) * (tall ? 12 : 17), y = mix(mix(y0, tall ? h * 0.945 : h * 0.93, m) - gone * (1 - foot), yF, foot), amp = mix(mix(h * (tall ? 0.07 : 0.13), h * 0.028, m), h * (tall ? 0.045 : 0.075), foot) * (0.18 + 1.0 * lv[i]) * born, th = mix(mix(tall ? 11 : 20, tall ? 5 : 8, m), tall ? 8 : 13, foot) * (0.55 + 0.6 * lv[i]); c.strokeStyle = CH[i].c; c.globalAlpha = mix(1, 0.9, m); c.lineWidth = th; c.lineCap = "round"; c.beginPath(); for (let x = -20; x <= w + 20; x += tall ? 5 : 8) c.lineTo(x, y + wave(i, x, amp)); c.stroke(); c.globalAlpha = 1; };
            [3, 0, 2].forEach(ribbon);
            // the letters: a name first, then the five knobs of the mixer
            if (gone < h * 0.6 && m < 0.995) { const gap = 12, wide = box.reduce((x, b) => x + b.w, 0) + gap * 4, z = Math.min((w * (tall ? 0.92 : 0.8)) / wide, (h * 0.56) / box[0].h), base = h * (tall ? 0.6 : 0.62); let x = (w - wide * z) / 2; CH.forEach((ch, i) => { const b = box[i], k = page.querySelector<HTMLElement>(`.fd-row:nth-child(${i + 1}) .fd-knob`)?.getBoundingClientRect(), o = bob[i], late = clamp((m - i * 0.03) / 0.88), e = late * late * (3 - 2 * late), lx = x + (b.w * z) / 2, ly = base - (b.u - b.h / 2) * z; x += (b.w + gap) * z; const up = lv[i] * (tall ? 26 : 46) * (1 - e); o.v += ((up - o.y) * 190 - o.v * 13) * dt; o.y += o.v * dt; const small = (tall ? 26 : 32) / box[0].h, s2 = mix(z, small, step(0, 0.74, e)), cx = mix(lx, k ? k.left + k.width / 2 : lx, e), cy = mix(ly, k ? k.top + k.height / 2 : ly, e) - o.y + (1 - (1 - (1 - clamp(born * 1.5 - i * 0.09)) ** 3)) * h * 0.4; if (e > 0.01 && k) { const r = (k.width / 2) * mix(1.35, 1, step(0.66, 0.98, e)); c.globalAlpha = step(0.66, 0.9, e); c.fillStyle = "#fff"; c.shadowColor = "rgb(20 30 90 / 0.28)"; c.shadowBlur = 18 * dpr; c.shadowOffsetY = 6 * dpr; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); c.shadowColor = "transparent"; c.shadowBlur = c.shadowOffsetY = 0; c.globalAlpha = 1; } c.save(); c.translate(cx - (b.w * s2) / 2, cy - (b.h * s2) / 2); c.scale(s2, s2); c.font = `700 ${F}px ${face}`; c.fillStyle = INK; c.fillText(ch.l, b.l, b.u); c.restore(); }); }
            [1, 4].forEach(ribbon);
            hand.k *= Math.exp(-1.2 * dt); if (!calm) go(); else if (last && still++ < 3) go();
        };
        let still = 0; const go = () => { if (!raf && seen && !dead) raf = requestAnimationFrame(draw); }; const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = 0; go(); } else { const b = band.current?.ctx; if (b) void b.suspend(); } if (seen && !document.hidden) void band.current?.ctx.resume(); }); io.observe(el);
        const move = (e: PointerEvent) => { hand.x = e.clientX; hand.k = Math.min(1, hand.k + 0.18); go(); }; stage.addEventListener("pointermove", move); stage.addEventListener("pointerdown", move);
        const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); Object.assign(Fr, { a, q, w: f.w, h: f.h }); still = 0; go(); };
        return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); tick.current = was; stage.removeEventListener("pointermove", move); stage.removeEventListener("pointerdown", move); cv.remove(); };
    }, [tick]);
    return <div ref={room} className="fd-room" />;
}

function Try({ s, set }: { s: S; set: Set<S> }) {
    return (
        <div className="fd-play">
            <button type="button" className="fd-on" aria-pressed={s.on} onClick={() => set((o) => ({ ...o, on: !o.on }))}>{s.on ? <SpeakerHigh size={24} weight="fill" /> : <SpeakerSlash size={24} weight="fill" />}{s.on ? "Sound is on" : "Turn the sound on"}</button>
            <div className="fd-mix">{CH.map((c, i) => <div key={c.l} className={`fd-row${s.off[i] ? " is-off" : ""}`} style={{ "--c": c.c, "--v": s.v[i] / 150, "--l": 0 } as React.CSSProperties}>
                <button type="button" className="fd-mute" aria-pressed={s.off[i]} aria-label={`${s.off[i] ? "Let us hear" : "Mute"} ${c.is.toLowerCase()}`} onClick={() => set((o) => ({ ...o, off: o.off.map((x, k) => (k === i ? !x : x)) }))}>{s.off[i] ? <SpeakerSlash size={22} weight="fill" /> : <SpeakerHigh size={22} weight="fill" />}</button>
                <div className="fd-slot"><p><span>{c.is}</span><b>{s.off[i] ? "Muted" : `${s.v[i]}%`}</b></p><div className="fd-track"><i className="fd-fill" /><i className="fd-meter" /><span className="fd-knob display" aria-hidden>{c.l}</span><input type="range" min={0} max={150} value={s.v[i]} aria-label={`Volume of ${c.is.toLowerCase()}`} onChange={(e) => { const v = +e.target.value; set((o) => ({ ...o, v: o.v.map((x, k) => (k === i ? v : x)), off: o.off.map((x, k) => (k === i ? false : x)) })); }} /></div></div>
            </div>)}</div>
        </div>
    );
}
const Open = () => null;
const life: Life<S> = { first: { v: [80, 110, 65, 45, 95], off: [false, false, false, false, false], on: false }, World, Open, Try, shots: [{ src: "/world/open/fader.webp", say: "The real thing: one small window, only the apps that make a sound.", wide: true }] };
export default life;
