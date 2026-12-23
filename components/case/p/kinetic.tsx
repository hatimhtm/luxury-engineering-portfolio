"use client";

import { useEffect, useRef } from "react";
import { clamp } from "@/components/world/story";
import PhoneFront from "@/components/world/PhoneFront";
import type { Life, Set, Tick } from "../kit";
import { travel } from "../kit";

const mix = (a: number, b: number, t: number) => a + (b - a) * t, step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
type S = { name: string; look: number };
/** the site's own night, then the colours of four of the brands inside it */
const LOOKS: { name: string; g: string; i: string; light: boolean }[] = [{ name: "Night", g: "#050506", i: "#ffffff", light: true }, { name: "Sunscreen", g: "#f59a23", i: "#4b1206", light: false }, { name: "Noodles", g: "#c8161d", i: "#fff1dc", light: true }, { name: "Lagoon", g: "#0c4f55", i: "#ffb3c7", light: true }, { name: "Paper", g: "#ece7dc", i: "#1c2a4a", light: false }];
const shown = (s: string) => (s.trim() || "Kinetic").slice(0, 14);

function World({ s, tick }: { s: S; tick: Tick }) {
    const room = useRef<HTMLDivElement>(null), now = useRef(s), wake = useRef(() => {}); now.current = s;
    useEffect(() => { const page = room.current!.closest<HTMLElement>(".case")!, L = LOOKS[s.look]; page.style.setProperty("--ground", L.g); page.style.setProperty("--on", L.i); page.dataset.ink = L.light ? "light" : "dark"; wake.current(); }, [s]);
    useEffect(() => {
        const el = room.current!, page = el.closest<HTMLElement>(".case")!, stage = page.querySelector<HTMLElement>(".case-stage")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, tall = matchMedia("(max-width: 959.98px)").matches, cv = document.createElement("canvas"); cv.className = "kn-air"; el.appendChild(cv); const c = cv.getContext("2d", { alpha: false })!;
        const F = 200, face = "800 200px kn-mona, 'Mona Sans', system-ui, sans-serif", box = new Map<string, { l: number; w: number; u: number; h: number }>(), ROWS = tall ? 7 : 5;
        const Fr = { a: 0, q: 0, w: innerWidth, h: innerHeight }, eye = { x: 0.3, y: 0.35, tx: 0.3, ty: 0.35, on: false }, cells: { ch: string; g: number; out: boolean }[] = []; let ready = false, dead = false, seen = true, raf = 0, last = 0, t = 0, W = 0, HH = 0, word = "", inn = 0; const rows = Array.from({ length: ROWS + 1 }, () => ({ look: now.current.look, was: now.current.look, k: 1 })); let look = now.current.look, turn = 9;
        new FontFace("kn-mona", "url(/world/case/kn-mona.woff2)").load().then((f) => document.fonts.add(f)).catch(() => {}).then(() => { box.clear(); ready = true; go(); });
        const glyph = (ch: string) => { let b = box.get(ch); if (!b) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.font = face; const m = c.measureText(ch); c.restore(); b = { l: m.actualBoundingBoxLeft, w: Math.max(18, m.actualBoundingBoxLeft + m.actualBoundingBoxRight), u: m.actualBoundingBoxAscent, h: Math.max(20, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) }; box.set(ch, b); } return b; };
        const spell = (n: string) => { const up = shown(n).toLocaleUpperCase(); if (up === word) return; const joined = /[\u0590-\u08ff\u0900-\u0dff]/.test(up), L = joined ? [up] : Array.from(up); word = up; let i = 0; const live = cells.filter((x) => !x.out); while (i < L.length && live[i]?.ch === L[i]) i++; live.slice(i).forEach((x) => (x.out = true)); let at = i ? cells.indexOf(live[i - 1]) + 1 : 0; for (const ch of L.slice(i)) cells.splice(at++, 0, { ch, g: calm || !inn ? 1 : 0, out: false }); };
        /** one line of letters. Each takes as much room as the hand gives it; the rest is squeezed */
        const line = (x0: number, y0: number, w: number, h: number, focus: number, tight: number, ink: string) => { const n = cells.length, gap = Math.min(tall ? 5 : 8, h * 0.09), room2 = w - gap * Math.max(0, cells.reduce((s2, x) => s2 + x.g, 0) - 1); let sum = 0; const wide = cells.map((x, i) => { const b = x.ch === " " ? 40 : glyph(x.ch).w, d = ((i + 0.5) / n - focus) * n, v = x.g * (0.55 + 0.45 * Math.min(1, b / 140)) * (0.30 + tight * Math.min(1, (b / 118) ** 1.6) * Math.exp(-(d * d) / 1.9)); sum += v; return v; }); let x = x0; c.fillStyle = ink; c.font = face; cells.forEach((k, i) => { const cw = (wide[i] / sum) * room2; if (k.ch !== " " && cw > 0.6) { const b = glyph(k.ch); c.save(); c.translate(x, y0); c.scale(cw / b.w, h / b.h); c.fillText(k.ch, b.l, b.u); c.restore(); } x += cw + gap * k.g; }); };
        const draw = (n: number) => {
            raf = 0; const dt = last ? Math.min(0.05, (n - last) / 1000) : 1 / 60; last = n; const { a, q, w, h } = Fr, st = now.current; if (!h || !ready) return; if (!calm) t += dt; inn = calm ? 1 : Math.min(1, inn + dt / 1.1); spell(st.name); const dpr = Math.min(devicePixelRatio || 1, 2), PW = Math.round(w * dpr), PH = Math.round(h * dpr); if (PW !== W || PH !== HH) { W = cv.width = PW; HH = cv.height = PH; } c.setTransform(dpr, 0, 0, dpr, 0, 0);
            for (let i = cells.length - 1; i >= 0; i--) { const x = cells[i], to = x.out ? 0 : 1; x.g += (to - x.g) * (1 - Math.exp(-13 * dt)); if (Math.abs(to - x.g) < 0.004) x.g = to; if (x.out && x.g < 0.02) cells.splice(i, 1); }
            if (look !== st.look) { rows.forEach((r) => { r.was = r.k > 0.5 ? r.look : r.was; r.look = st.look; r.k = 0; }); look = st.look; turn = 0; } turn += dt; rows.forEach((r, i) => { r.k = calm ? 1 : clamp((turn - i * 0.055) / 0.5); });
            // with no hand on it, the weight wanders by itself
            const idle = 0.5 + 0.42 * Math.sin(t * 0.62), idy = 0.5 + 0.4 * Math.sin(t * 0.43 + 1.2); eye.x += ((eye.on ? eye.tx : idle) - eye.x) * (1 - Math.exp(-5 * dt)); eye.y += ((eye.on ? eye.ty : idy) - eye.y) * (1 - Math.exp(-5 * dt));
            const gone = q * travel(page), go2 = step(0.12, 0.78, a), foot = tall ? 78 : 104, L = LOOKS[st.look];
            c.fillStyle = L.g; c.fillRect(0, 0, w, h);
            if (gone < h) {
                const pad = tall ? 12 : 22, X0 = mix(pad, tall ? pad : w * 0.47, go2), Y0 = mix(tall ? 226 : 98, tall ? 388 : 98, go2), X1 = mix(w - pad, tall ? w - pad : w * 0.8, go2), Y1 = mix(tall ? h - 14 : h - 196, h - pad, go2), gap = tall ? 7 : 11, H = Y1 - Y0 - gap * (ROWS - 1); let sum = 0; const hi = rows.slice(0, ROWS).map((_, r) => { const d = (r + 0.5) / ROWS - eye.y, v = 0.42 + 1.5 * Math.exp(-d * d * 11); sum += v; return v; }); let y = Y0 - gone;
                const bandX = X0 - pad - (tall ? 4 : 0); for (let r = 0; r < ROWS; r++) { const R = rows[r], hh = (hi[r] / sum) * H, e = 1 - (1 - R.k) ** 3, top = r ? y - gap / 2 : -gone, bot = r === ROWS - 1 ? h - gone : y + hh + gap / 2, A = LOOKS[R.was], B = LOOKS[R.look], enter = calm ? 1 : 1 - (1 - clamp((inn * 1.1 - r * 0.07) / 0.6)) ** 4, foc = clamp(eye.x + 0.30 * Math.sin(r * 1.15 + t * 0.35) + (1 - enter) * 1.4 * (r % 2 ? 1 : -1), -0.6, 1.6);
                    const put = (K: typeof A) => { c.fillStyle = K.g; c.fillRect(0, top, w, bot - top); line(X0, y + (1 - enter) * hh * 0.4, X1 - X0, hh * (0.35 + 0.65 * enter), foc, 2.6, K.i); }; if (R.k < 1) { put(A); c.save(); c.beginPath(); c.rect(0, top, w * e, bot - top); c.clip(); put(B); c.restore(); } else put(B); y += hh + gap; } void bandX;
            }
            if (gone > 0) { // in the story one line is left at the foot, and the scroll plays with it
                const y = h - gone, top = Math.max(0, y); c.fillStyle = L.g; c.fillRect(0, top, w, h - top); const up = step(h * 0.35, h * 1.05, gone), fy = h - (tall ? 14 : 20) - foot; if (up > 0) { c.save(); c.globalAlpha = 1; line(tall ? 12 : 22, fy + (1 - up) * (foot + 30), w - (tall ? 24 : 44), foot, 0.5 + 0.5 * Math.sin(gone * 0.0052) + 0.05 * Math.sin(t), 3.2, L.i); c.restore(); }
            }
            const moving = turn < 1 || cells.some((x) => x.g < 1); if ((!calm && seen) || (calm && moving)) go();
        };
        const go = () => { if (!raf && seen && !dead) raf = requestAnimationFrame(draw); }; wake.current = go; const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = 0; go(); } }); io.observe(el);
        let idleAt = 0; const move = (e: PointerEvent) => { if (calm) return; eye.on = true; eye.tx = clamp((e.clientX / Fr.w - (Fr.a > 0.6 && !tall ? 0.47 : 0)) / (Fr.a > 0.6 && !tall ? 0.33 : 1)); eye.ty = clamp((e.clientY - 98) / (Fr.h - 200)); clearTimeout(idleAt); idleAt = window.setTimeout(() => { eye.on = false; }, e.pointerType === "mouse" ? 2600 : 900); };
        stage.addEventListener("pointermove", move); stage.addEventListener("pointerdown", move);
        const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); Object.assign(Fr, { a, q, w: f.w, h: f.h }); go(); };
        return () => { dead = true; cancelAnimationFrame(raf); clearTimeout(idleAt); io.disconnect(); tick.current = was; wake.current = () => {}; stage.removeEventListener("pointermove", move); stage.removeEventListener("pointerdown", move); delete page.dataset.ink; cv.remove(); };
    }, [tick]);
    return <div ref={room} className="kn-room" />;
}

/** the real first screen of the template, with the visitor's own name and colours on it */
const Site = ({ name }: { name: string }) => <PhoneFront><div className="kn-site">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/world/case/kn-pics.webp" alt="" width={402} height={266} /><i /><b style={{ fontSize: `${Math.min(26, 250 / Math.max(6, shown(name).length))}px` }}>{shown(name).toLowerCase()}</b></div></PhoneFront>;
const Open = ({ s }: { s: S }) => <div className="kn-phone"><Site name={s.name} /></div>;
const Try = ({ s, set }: { s: S; set: Set<S> }) => <div className="kn-play">
    <label className="kn-name"><span>Your studio’s name</span><input type="text" value={s.name} maxLength={14} placeholder="Kinetic" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} onChange={(e) => { const name = e.target.value; set((o) => ({ ...o, name })); }} /></label>
    <div className="kn-looks" role="radiogroup" aria-label="Colours">{LOOKS.map((x, i) => <button key={x.name} type="button" role="radio" aria-checked={s.look === i} aria-label={x.name} onClick={() => set((o) => ({ ...o, look: i }))} style={{ background: `linear-gradient(135deg, ${x.g} 50%, ${x.i} 50%)` }} />)}</div>
</div>;
const life: Life<S> = { first: { name: "", look: 0 }, World, Open, Try, shots: [{ src: "/world/case/kn-a.webp", say: "Inside: a sunscreen brand." }, { src: "/world/case/kn-b.webp", say: "A noodle bar." }, { src: "/world/case/kn-c.webp", say: "An estate agent. All invented, and each one says so." }] };
export default life;
