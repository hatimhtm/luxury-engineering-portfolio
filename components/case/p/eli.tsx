"use client";

import { useEffect, useRef } from "react";
import { clamp } from "@/components/world/story";
import type { Life, Set, Tick } from "../kit";
import { sized, travel } from "../kit";

const mix = (a: number, b: number, t: number) => a + (b - a) * t, step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** on: the sentence that has the light. en: which ones already read in English. paper: the page's colour */
type S = { on: number; en: boolean[]; paper: number };
/** the app's own papers, from its theme list */
const PAPERS = [{ n: "Cream", bg: "#fbf8f1", ink: "#3a3a38", pen: "#a3203f" }, { n: "Sepia", bg: "#f4ecd8", ink: "#5b4636", pen: "#a3203f" }, { n: "Mist", bg: "#eaeef2", ink: "#33404a", pen: "#a3203f" }, { n: "Midnight", bg: "#14181f", ink: "#c9d1d9", pen: "#f0849d" }, { n: "Burgundy", bg: "#2a1118", ink: "#e9d7c7", pen: "#f0849d" }];
const TL = ["Umaga pa lamang nang marating ni Maria ang dalampasigan. Mahinahon ang alon, parang humihinga ang dagat sa kanyang harapan.", "Naalala niya ang mga kuwento ng kanyang lola, ang mga liham na itinatapon sa tubig, dala ng pag-asa na may makababasa sa kabilang ibayo.", "“Hindi lahat ng nawawala ay tuluyang naglalaho,” bulong niya sa hangin."];
const EN = ["It was barely morning when Maria reached the shore. The waves were gentle, as if the sea were breathing before her.", "She remembered her grandmother’s stories, the letters thrown into the water, carried by the hope that someone on the far shore might read them.", "“Not everything that is lost disappears for good,” she whispered to the wind."];
const RUN = EN.join(" ") + "   ";
const live = { over: -1, x: 0, y: 0 };
type Word = { t: string; x: number; l: number; n: number; w: number }; type Laid = { w: Word[]; lines: number; len: number };

function World({ s, tick }: { s: S; tick: Tick }) {
    const room = useRef<HTMLDivElement>(null), now = useRef(s), wake = useRef(() => {}); now.current = s;
    useEffect(() => { wake.current(); }, [s]);
    useEffect(() => { const page = room.current!.closest<HTMLElement>(".case")!, p = PAPERS[s.paper], dark = s.paper > 2; page.dataset.ink = dark ? "light" : "dark"; page.style.setProperty("--on", p.ink); page.style.setProperty("--ground", p.bg); page.style.setProperty("--pen", p.pen); page.style.setProperty("--soft", dark ? "rgb(255 255 255 / 0.12)" : "rgb(40 30 20 / 0.09)"); window.dispatchEvent(new Event("scroll")); }, [s.paper]);
    useEffect(() => {
        const el = room.current!, page = el.closest<HTMLElement>(".case")!, stage = page.querySelector<HTMLElement>(".case-stage")!, tray = page.querySelector<HTMLElement>(".case-try")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, cv = document.createElement("canvas"); cv.className = "el-air"; el.appendChild(cv); const c = cv.getContext("2d", { alpha: false })!, Fr = { a: 0, q: 0, w: innerWidth, h: innerHeight };
        let ready = false, dead = false, seen = true, raf = 0, timer = 0, last = 0, born = 0, W = 0, HH = 0, key = "", grain: CanvasPattern | null = null, base = now.current.paper, want = base; const blots: { p: number; x: number; y: number; k: number }[] = [], light = [1, 1, 1], turn = now.current.en.map(Number);
        let G = { x: 0, w: 0, fs: 28, lh: 45, ts: 60, ty: 0, y: [0, 0, 0], tl: [] as Laid[], en: [] as Laid[], h: [0, 0, 0], tw: 0, N: 0 };
        const load = (n: string) => new FontFace(n, `url(/world/case/${n}.woff2)`).load().then((f) => { document.fonts.add(f); }).catch(() => {}); Promise.all([load("el-text"), load("el-big")]).then(() => { ready = true; key = ""; go(); });
        const text = (px: number) => `${px}px el-text, Georgia, serif`, big = (px: number) => `${px}px el-big, Georgia, serif`;
        const lay = (t: string, w: number, fs: number): Laid => { c.font = text(fs); const sp = c.measureText(" ").width, out: Word[] = []; let x = 0, l = 0, n = 0; for (const t1 of t.split(" ")) { const ww = c.measureText(t1).width; if (x + ww > w && x) { x = 0; l++; } out.push({ t: t1, x, l, n, w: ww }); x += ww + sp; n += t1.length + 1; } return { w: out, lines: l + 1, len: n }; };
        // where everything stands on the paper, once it is written and read from a normal distance
        const place = (w: number, h: number, tall: boolean) => { const side = tall ? 20 : Math.max(40, (w - 1360) / 2), pw = tall ? w - side * 2 : Math.min(640, w * 0.41), x = w - side - pw, ts = tall ? 44 : 66, top = tall ? sized(tray).top + sized(tray).high + 34 : 0, room = tall ? h - top - 34 : h * 0.6; let fs = tall ? 23 : 31, tl: Laid[] = [], en: Laid[] = [], H: number[] = [], sum = 0, gap = 0, lh = 0; for (; fs > 15; fs -= 0.5) { lh = fs * (tall ? 1.45 : 1.56); gap = fs * (tall ? 0.8 : 0.9); tl = TL.map((t) => lay(t, pw, fs)); en = EN.map((t) => lay(t, pw, fs)); H = tl.map((t, i) => Math.max(t.lines, en[i].lines) * lh); sum = H[0] + H[1] + H[2] + gap * 2; if (sum <= room) break; } let y = tall ? top + fs : (h + 90 - (sum + ts * 1.1)) / 2 + ts * 1.1 + fs; const ty = tall ? y - fs * 1.9 : y - fs * 2.1, Y = H.map((k) => { const v = y; y += k + gap; return v; }); c.font = big(ts); G = { x, w: pw, fs, lh, ts, ty, y: Y, tl, en, h: H, tw: c.measureText("Eli").width, N: tl[0].len + tl[1].len + tl[2].len }; Y.forEach((v, i) => { page.style.setProperty(`--y${i}`, `${(v - fs * 1.05).toFixed(0)}px`); page.style.setProperty(`--h${i}`, `${(H[i] + fs * 0.1).toFixed(0)}px`); }); page.style.setProperty("--x", `${x.toFixed(0)}px`); page.style.setProperty("--w0", `${pw.toFixed(0)}px`); };
        /** where the pen stands after n letters */
        const pen = (n: number) => { let k = clamp(n, 0, G.N - 0.001); for (let i = 0; i < 3; i++) { const L = G.tl[i]; if (k >= L.len) { k -= L.len; continue; } for (let j = L.w.length - 1; j >= 0; j--) { const o = L.w[j]; if (k >= o.n) return { x: G.x + o.x + (o.w * Math.min(k - o.n, o.t.length)) / o.t.length, y: G.y[i] + o.l * G.lh }; } } return { x: G.x, y: G.y[0] }; };
        const draw = (n: number) => {
            raf = 0; clearTimeout(timer); const dt = last ? Math.min(0.045, (n - last) / 1000) : 1 / 60; last = n; const { a: a0, q, w, h } = Fr; if (!h || !ready) return; const a = calm ? (a0 > 0.5 ? 1 : 0) : a0, tall = w < 960, st = now.current, gone = q * travel(page), foot = step(0, h * 0.8, gone); let busy = false;
            const dpr = Math.min(devicePixelRatio || 1, 2), PW = Math.round(w * dpr), PH = Math.round(h * dpr); if (PW !== W || PH !== HH) { W = cv.width = PW; HH = cv.height = PH; key = ""; } const k0 = `${w}x${h}x${tall ? sized(tray).high : 0}`; if (k0 !== key) { key = k0; place(w, h, tall); }
            if (!grain) { const g = document.createElement("canvas"); g.width = g.height = 180; const x = g.getContext("2d")!, d = x.createImageData(180, 180); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 9; } x.putImageData(d, 0, 0); grain = c.createPattern(g, "repeat"); }
            if (born < 1) { born = calm ? 1 : Math.min(1, born + dt / 1.15); busy = true; }
            if (st.paper !== want) { want = st.paper; if (calm) base = want; else blots.push({ p: want, x: live.x || w / 2, y: live.y || h / 2, k: 0 }); }
            for (const b of blots) b.k = Math.min(1, b.k + dt / 1.05); if (blots.length) busy = true;
            const at = step(0.9, 1, a), lit = live.over >= 0 ? live.over : st.on; for (let i = 0; i < 3; i++) { const to = mix(1, i === lit ? 1 : 0.3, at * (1 - foot)), d = to - light[i]; light[i] = Math.abs(d) < 0.003 || calm ? to : light[i] + d * (1 - Math.exp(-9 * dt)); if (light[i] !== to) busy = true; const e = +st.en[i]; if (turn[i] !== e) { turn[i] = calm ? e : e ? Math.min(1, turn[i] + dt / 1.25) : Math.max(0, turn[i] - dt / 1.25); busy = true; } }
            // the camera: on the name, then behind the pen, then back until the whole page is there
            const title = { x: G.x + (G.tw + G.ts * 0.13) / 2, y: G.ty - G.ts * 0.34 }, Z0 = Math.min((w * (tall ? 0.88 : 0.66)) / (G.tw + G.ts * 0.13), (h * 0.82) / G.ts), Z1 = Math.min(2.4, (w * 0.88) / G.w), /* close, but every line whole */ N = Math.floor(clamp((a - 0.2) / 0.68) * G.N), Z = Math.exp(mix(mix(Math.log(Z0), Math.log(Z1), step(0.05, 0.27, a)), 0, step(0.4, 0.93, a))), s = step(0.46, 0.93, a), f = { x: 0, y: 0 }; for (let k = -16; k <= 16; k += 2) { const o = pen(N + k); f.x += o.x / 17; f.y += o.y / 17; } const m = step(0.07, 0.25, a), F = { x: mix(title.x, G.x + G.w / 2, m), y: mix(title.y, f.y, m) }, C = { x: w * 0.5, y: h * mix(tall ? 0.56 : 0.49, 0.5, m) }, ox0 = (1 - s) * (C.x - Z * F.x), ox = ox0 - step(0.2, 0.32, a) * Math.max(0, Z * (G.x + G.w) + ox0 - (w - (tall ? 16 : 28))), oy = (1 - s) * (C.y - Z * F.y) - gone;
            const typed = Math.min(3, Math.floor(born * 4)), steady = busy || (a > 0.02 && a < 0.98) || foot > 0.02, on = calm || steady || Math.floor(n / 560) % 2 === 0;
            const scene = (p: number) => {
                const P = PAPERS[p]; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; c.fillStyle = P.bg; c.fillRect(0, 0, w, h); c.fillStyle = grain!; c.fillRect(0, 0, w, h); c.textAlign = "left"; c.fillStyle = P.ink;
                if (gone < h * 1.4) {
                    c.setTransform(dpr * Z, 0, 0, dpr * Z, dpr * ox, dpr * oy); const nm = tall ? 1 - step(0.3, 0.46, a) : mix(1, 0.24 + 0.76 * (1 - at), at); if (nm > 0) { c.globalAlpha = nm; c.font = big(G.ts); c.fillText("Eli".slice(0, typed), G.x, G.ty); }
                    let left = N; c.font = text(G.fs); for (let i = 0; i < 3; i++) { const A = G.tl[i], B = G.en[i], k = turn[i], reach = k * 1.22; for (const o of A.w) { const nn = left - o.n; if (nn <= 0) break; const u = (o.l + o.x / G.w) / Math.max(A.lines, B.lines), g = k ? clamp((reach - u) / 0.09) : 0; if (g >= 1) continue; c.globalAlpha = light[i] * (1 - g); c.fillText(nn < o.t.length ? o.t.slice(0, nn) : o.t, G.x + o.x, G.y[i] + o.l * G.lh - g * 9); } if (k) for (const o of B.w) { const u = (o.l + o.x / G.w) / Math.max(A.lines, B.lines), g = clamp((reach - u - 0.05) / 0.1); if (g <= 0) break; c.globalAlpha = light[i] * g; c.fillText(o.t, G.x + o.x, G.y[i] + o.l * G.lh + (1 - g) * 11); }
                        if (k > 0 && k < 1) { const L = Math.max(A.lines, B.lines), v = clamp(reach, 0, 0.9999) * L, l = Math.floor(v); c.globalAlpha = 1; c.fillStyle = P.pen; c.fillRect(G.x + (v - l) * G.w, G.y[i] + l * G.lh - G.fs * 0.92, 3, G.fs * 1.22); c.fillStyle = P.ink; } left -= A.len; }
                    // the caret: after the name, then wherever the last letter was written
                    const t = step(0.1, 0.2, a), o = pen(N), L = G.tl[lit < 0 ? 2 : lit], E = turn[lit < 0 ? 2 : lit] > 0.5 ? G.en[lit < 0 ? 2 : lit] : L, z = E.w[E.w.length - 1], rest = { x: G.x + z.x + z.w + 5, y: G.y[lit < 0 ? 2 : lit] + z.l * G.lh }, stay = at > 0.5, quiet = turn.some((k) => k > 0 && k < 1); c.font = big(G.ts); const tx = G.x + c.measureText("Eli".slice(0, typed)).width + G.ts * 0.07; if (on && !quiet) { const H = mix(G.ts * 0.82, G.fs * 1.22, t); c.globalAlpha = 1; c.fillStyle = P.pen; c.fillRect(stay ? rest.x : mix(tx, o.x + 2, t), (stay ? rest.y : mix(G.ty, o.y, t)) - H * mix(0.93, 0.77, t), mix(G.ts * 0.055, 2.6, t), H); }
                }
                // at the foot the paper moves and the pen stays, as on a typewriter
                if (foot > 0.01) { c.setTransform(dpr, 0, 0, dpr, 0, 0); const fs = tall ? 33 : 58, y = h - (tall ? 34 : 44) + (1 - foot) * 90, v = (gone / (tall ? 8 : 9)) % RUN.length, i = Math.floor(v), fr = v - i, px = w * (tall ? 0.76 : 0.66); c.font = text(fs); const all = RUN + RUN, ch = all[i + RUN.length], cw = c.measureText(ch).width; c.textAlign = "right"; c.fillStyle = P.ink; c.globalAlpha = 0.5 * foot; c.fillText(all.slice(i + RUN.length - 70, i + RUN.length), px - cw * fr, y); c.textAlign = "left"; c.globalAlpha = 0.5 * foot * fr; c.fillText(ch, px - cw * fr, y); c.globalAlpha = foot; c.fillStyle = P.pen; c.fillRect(px + 3, y - fs * 0.86, tall ? 3 : 4, fs * 1.14); }
                c.globalAlpha = 1;
            };
            scene(base); for (const b of blots) { const far = Math.hypot(Math.max(b.x, w - b.x), Math.max(b.y, h - b.y)) * 1.14, e = 1 - (1 - b.k) ** 2.4, R = 26 + far * e; c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.beginPath(); for (let i = 0; i <= 120; i++) { const g = (i / 120) * Math.PI * 2, r = R * (1 + 0.05 * Math.sin(g * 3 + b.x) + 0.035 * Math.sin(g * 7 + b.y + e * 2) + 0.018 * Math.sin(g * 17 - e * 3)); c.lineTo(b.x + Math.cos(g) * r, b.y + Math.sin(g) * r); } c.clip(); scene(b.p); c.restore(); }
            while (blots.length && blots[0].k >= 1) base = blots.shift()!.p;
            if (busy) go(); else if (!calm && gone < h) timer = window.setTimeout(go, 560 - (n % 560) + 8);
        };
        const go = () => { if (!raf && seen && !dead) raf = requestAnimationFrame(draw); }; wake.current = go; const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = 0; go(); } else clearTimeout(timer); }); io.observe(el);
        const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); Object.assign(Fr, { a, q, w: f.w, h: f.h }); go(); };
        return () => { dead = true; cancelAnimationFrame(raf); clearTimeout(timer); io.disconnect(); tick.current = was; wake.current = () => {}; delete page.dataset.ink; cv.remove(); };
    }, [tick]);
    return <div ref={room} className="el-room" />;
}

/** the three paragraphs can be pressed. What they say is drawn behind them */
function Open({ s, set }: { s: S; set: Set<S> }) {
    const over = (i: number) => { live.over = i; window.dispatchEvent(new Event("scroll")); set((o) => ({ ...o })); };
    return <>{TL.map((t, i) => <button key={i} type="button" className="el-line" lang={s.en[i] ? "en" : "tl"} aria-label={s.en[i] ? EN[i] : t} style={{ left: "var(--x)", width: "var(--w0)", top: `var(--y${i})`, height: `var(--h${i})` }} onPointerEnter={(e) => { if (e.pointerType === "mouse") over(i); }} onPointerLeave={() => { if (live.over === i) over(-1); }} onFocus={() => set((o) => ({ ...o, on: i }))} onClick={() => set((o) => ({ ...o, on: i, en: o.en.map((x, k) => (k === i ? !x : x)) }))} />)}</>;
}
function Try({ s, set }: { s: S; set: Set<S> }) {
    const n = s.en.filter(Boolean).length;
    return (
        <div className="el-play">
            <p className="el-say" aria-live="polite">{n === 3 ? "The whole page now reads in English. Press one again to go back." : n ? "Try the next one. The rest of the page steps back while you read." : "The rest of the page steps back, and Tagalog turns into English."}</p>
            <p className="el-paper">Paper: {PAPERS[s.paper].n}</p>
            <div className="el-papers">{PAPERS.map((p, i) => <button key={p.n} type="button" aria-label={p.n} aria-pressed={s.paper === i} style={{ background: p.bg, color: p.ink }} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); live.x = r.left + r.width / 2; live.y = r.top + r.height / 2; set((o) => ({ ...o, paper: i })); }}><span aria-hidden>a</span></button>)}</div>
        </div>
    );
}
const life: Life<S> = { first: { on: 0, en: [false, false, false], paper: 0 }, World, Open, Try, shots: [{ src: "/world/open/eli.webp", ph: "/world/case/el-ph.webp", say: "The real app: the chapter as it was written, and the same chapter in English.", wide: true }] };
export default life;
