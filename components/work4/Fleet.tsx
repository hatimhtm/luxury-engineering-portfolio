"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { APPS, type App } from "@/lib/apps";
import { DEVICE, placeOf } from "@/components/world/home";
import PhoneFront from "@/components/world/PhoneFront";
import { clamp, go, mix } from "@/components/world/story";
import { useCalm } from "@/components/motion/useCalm";
import { useScrub } from "@/components/world/useScrub";

const KINDS = [["all", "Everything", "All"], ["phone", "On a phone", "Phone"], ["mac", "On a Mac", "Mac"], ["web", "On the web", "Web"], ["play", "Tools and play", "Play"]] as const;
type Kind = (typeof KINDS)[number][0];
/** where a thing is used, read from what it is */
const kindOf = (a: App): Kind => (/game|tool|dashboard|3D/i.test(a.made) ? "play" : /mac/i.test(a.made) ? "mac" : /iphone|android|mobile/i.test(a.made) ? "phone" : "web");
const LIST = APPS.filter((a) => a.id !== "films");
const ROWS = Math.ceil(APPS.length / 8);
/** the picture of an icon in the sheet that holds them all */
export const iconAt = (id: string) => { const i = APPS.findIndex((a) => a.id === id); return { backgroundImage: "url(/world/icons.webp)", backgroundSize: `800% ${ROWS * 100}%`, backgroundPosition: `${((i % 8) / 7) * 100}% ${(Math.floor(i / 8) / (ROWS - 1)) * 100}%` }; };
export const hrefOf = (a: App) => a.href ?? `/work/${a.id}`;
/** a number that is always the same for the same icon, between -1 and 1 */
const odd = (i: number, s: number) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };

/** The Work page opens on the phone from Home. As the page is scrolled its icons leave the glass, cross the room and come to rest as an index; a kind is chosen, and they find new places. */
export default function Fleet() {
    const sec = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), word = useRef<HTMLHeadingElement>(null), note = useRef<HTMLParagraphElement>(null), phone = useRef<HTMLDivElement>(null), head = useRef<HTMLDivElement>(null), glow = useRef<HTMLDivElement>(null);
    const icons = useRef<(HTMLAnchorElement | null)[]>([]), [kind, setKind] = useState<Kind>("all");
    const body = useRef(LIST.map(() => ({ x: 0, y: 0, s: 1, vx: 0, vy: 0, vs: 0 }))), before = useRef(0), tint = useRef({ on: 0, to: 0, x: 0, y: 0, i: -1 });
    const order = useMemo(() => { let n = 0; return LIST.map((a) => (kind === "all" || kindOf(a) === kind ? n++ : -1)); }, [kind]), many = Math.max(...order) + 1;
    const chosen = useRef(false), now = useRef({ order, many }); now.current = { order, many };
    const [size, setSize] = useState({ rows: 5, tall: false, over: 0 });

    const calm = useCalm(); // the page is then as long as the index is, and nothing moves in it

    // the field of icons, in pixels: how many stand side by side, how large they are, and how far the index runs past the window on a phone
    const field = (w: number, h: number, tall: boolean, count: number) => {
        const cols = tall ? 4 : Math.max(6, Math.min(10, Math.floor((w - 80) / 122))), side = tall ? 16 : Math.max(40, (w - 1360) / 2 + 40), rows = Math.ceil(LIST.length / cols), top = tall ? 208 : Math.max(190, h * 0.235), room = h - top - 26;
        const py = tall ? 104 : Math.min(150, room / rows), icon = tall ? 64 : Math.min(84, py - 42);
        // a few of them stand larger, so the window is never left empty: the number side by side that fills it best
        let n = cols, large = icon, best = -1; if (count < LIST.length) for (let c = tall ? 2 : 3; c <= cols; c++) { const wide = (w - side * 2) / c, rows2 = Math.ceil(count / c), s = Math.max(icon, Math.min(wide - (tall ? 34 : 60), room / rows2 - (tall ? 40 : 52), tall ? 88 : 128)), score = s + 60 * Math.min(1, (rows2 * (s * 1.3 + 52)) / room) - 12 * Math.max(0, wide / s - 2.2); if (score > best) { best = score; large = s; n = c; } }
        const z = large / icon, step = z === 1 ? py : Math.min(room / Math.ceil(count / n), large * 1.3 + 52), run = Math.ceil(count / n) * step;
        return { cols: n, side, top, px: (w - side * 2) / n, py: step, icon, z, over: tall ? Math.max(0, run + top + 40 - h) : 0 };
    };
    useEffect(() => { const m = () => { const w = document.documentElement.clientWidth, h = calm ? window.innerHeight : stage.current!.offsetHeight, tall = w < h * 0.8, f = field(w, h, tall, many); setSize({ rows: 0, tall, over: Math.round(f.over) }); }; m(); window.addEventListener("resize", m); return () => window.removeEventListener("resize", m); }, [many, calm]);

    const again = useScrub(sec, 2.6, (e, { w, h, tall, t, calm }) => {
        const p = e - 1, dt = before.current ? clamp(t - before.current, 0, 0.05) : 1 / 60; before.current = t;
        const f = field(w, h, tall, now.current.many), pan = calm ? 0 : Math.min(f.over, Math.max(0, p - 1.45) * h), high = tall ? Math.min(h * 0.86, (w * 0.80) / 0.479) : h * 1.02, wide = high * 0.479;
        const sink = go(p, 0.42, 1.2), px = w / 2, py = mix(tall ? h * 0.315 : h * 0.37, h * 1.12, sink), tip = go(p, 0.05, 1.0);
        phone.current!.style.width = `${wide.toFixed(1)}px`; phone.current!.style.transform = `translate3d(${(px - wide / 2).toFixed(1)}px,${py.toFixed(1)}px,0) perspective(1600px) rotateX(${(tip * 34).toFixed(2)}deg)`; phone.current!.style.visibility = sink > 0.99 ? "hidden" : "";
        // the word stands large behind the phone, then becomes the title of the index
        const big = tall ? Math.min(w * 0.352, h * 0.24) : Math.min(w * 0.315, h * 0.56), small = tall ? 40 : Math.min(76, w * 0.05), k = go(p, 0.5, 1.2), fs = mix(big, small, k), W = word.current!, ww = W.offsetWidth / (parseFloat(W.style.fontSize) || 100); const at = k > 0.998 ? Math.round(small) : Math.round(big); if (W.style.fontSize !== `${at}px`) W.style.fontSize = `${at}px`; // drawn at its largest on the way, and at its own size once it stands, so its edges are always clean
        const wx = mix((w - ww * big) / 2, f.side, k), base = mix(tall ? h * 0.355 : Math.max(h * 0.505, 98 + big * 0.72), f.top - (tall ? 88 : 38), k);
        W.style.transform = `translate3d(${wx.toFixed(1)}px,${(base - fs * 0.86).toFixed(1)}px,0) scale(${(fs / at).toFixed(4)})`; W.style.zIndex = k > 0.9 ? "4" : ""; head.current!.style.setProperty("--after", `${(ww * small + 22).toFixed(0)}px`);
        const gone = clamp(p / 0.32); note.current!.style.opacity = String(1 - gone); note.current!.style.transform = `translate3d(0,${(-gone * 30).toFixed(1)}px,0)`;
        const settled = go(p, 1.02, 1.32); head.current!.style.opacity = String(settled); head.current!.style.transform = `translate3d(0,${((1 - settled) * 18).toFixed(1)}px,0)`; head.current!.style.visibility = settled < 0.02 ? "hidden" : ""; stage.current!.style.setProperty("--names", String(settled)); stage.current!.style.setProperty("--called", `${(tall ? Math.min(15.5, 13 * f.z) : Math.min(18, 15 * f.z)) / f.z}px`);

        const q = wide * 0.9265 / 402, left = px - (wide * 0.9265) / 2, topOf = py + high * 0.0176;
        LIST.forEach((_, n) => {
            const el = icons.current[n]!, i = n < 3 ? n : n + 1, shown = i < DEVICE.dock + 20, [gx, gy] = placeOf(DEVICE, shown ? i : DEVICE.dock + ((i * 7) % 20));
            const at = now.current.order[n], b = body.current[n], tx = at < 0 ? b.x : f.side + f.px * ((at % f.cols) + 0.5), ty = at < 0 ? b.y : f.top + f.py * Math.floor(at / f.cols) + (f.icon * f.z) / 2, ts = at < 0 ? 0 : f.z;
            if (!b.x || calm) { b.x = tx; b.y = ty; if (calm) b.s = ts; } // a spring of its own for each, so they arrive one after the other and never in step
            const stiff = 95 + 70 * Math.abs(odd(n, 3)), damp = 2 * Math.sqrt(stiff) * 0.86; b.vx += ((tx - b.x) * stiff - b.vx * damp) * dt; b.vy += ((ty - b.y) * stiff - b.vy * damp) * dt; b.vs += ((ts - b.s) * 170 - b.vs * 25) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.s += b.vs * dt;
            const row = Math.floor(((i - 4) % 20) / 4), late = shown ? (i < 4 ? 0.26 : row * 0.045) : 0.10 + 0.24 * Math.abs(odd(n, 7)), c = go(p, 0.16 + late, 0.92 + late), up = Math.sin(Math.PI * c);
            const sx = left + (gx + 36) * q, sy = topOf + (gy + 36) * q, x = mix(sx, b.x, c) + up * odd(n, 1) * w * (tall ? 0.28 : 0.27), y = mix(sy, b.y - pan, c) - up * h * (0.05 + 0.10 * Math.abs(odd(n, 2))), s = mix((72 * q) / f.icon, b.s, c) * (1 + up * (0.35 + 0.65 * Math.abs(odd(n, 4))));
            const seen = shown ? 1 : clamp((c - 0.03) / 0.10), edge = tall ? clamp((y - (f.icon * b.s) / 2 - f.top + 17) / 17) : 1; /* gone before it reaches the row of kinds */
            el.style.width = el.style.height = `${f.icon}px`; el.style.transform = `translate3d(${(x - f.icon / 2).toFixed(1)}px,${(y - f.icon / 2).toFixed(1)}px,0) rotate(${(up * odd(n, 5) * 26).toFixed(2)}deg) scale(${Math.max(0.001, s).toFixed(4)})`;
            el.style.opacity = String(Math.min(seen, c > 0.95 ? clamp(b.s * 1.6) * edge : 1)); el.style.visibility = (b.s < 0.05 && at < 0) || (!calm && y > h + 90) || y < -90 || (c > 0.95 && edge <= 0) ? "hidden" : ""; /* once out of sight it can no longer be pressed through the row of kinds */ el.style.zIndex = up > 0.05 ? String(3 + (n % 5)) : "2";
        });
        const g = tint.current; g.on += (g.to - g.on) * (calm ? 1 : 1 - Math.exp(-9 * dt)); if (g.i >= 0) { const b = body.current[g.i]; g.x += (b.x - g.x) * (calm || g.on < 0.05 ? 1 : 1 - Math.exp(-14 * dt)); g.y += (b.y - pan - g.y) * (calm || g.on < 0.05 ? 1 : 1 - Math.exp(-14 * dt)); }
        glow.current!.style.opacity = String(g.on * settled); glow.current!.style.transform = `translate3d(${g.x.toFixed(1)}px,${g.y.toFixed(1)}px,0)`;
    });
    const near = (n: number) => { tint.current.i = n; tint.current.to = n < 0 ? 0 : 1; if (n >= 0) glow.current!.style.setProperty("--glow", LIST[n].ground[0]); again(); };
    const room = useRef<HTMLDivElement>(null); // with less motion nothing flies: what is left is there at once, out of a short fade
    useEffect(() => { if (calm && kind !== "all" || calm && chosen.current) room.current!.animate({ opacity: [0, 1] }, { duration: 240, easing: "ease-out" }); chosen.current = kind !== "all"; }, [kind, calm]);

    return (
        <section ref={sec} className="fleet" style={{ height: `calc(${size.tall ? 245 : 255}lvh + ${size.over}px)` }} aria-labelledby="work-title">
            <div ref={stage} className="fleet-stage" style={calm && size.over ? { height: `calc(100lvh + ${size.over}px)` } : undefined}>
                <div ref={glow} aria-hidden className="fleet-glow" />
                <h1 id="work-title" ref={word} className="fleet-word display">Work</h1>
                <div ref={phone} aria-hidden className="fleet-phone"><PhoneFront screen="#3f59d8"><Wallpaper /></PhoneFront></div>
                <div ref={head} className="fleet-head">
                    <p className="fleet-say">Made since 2020. Press one.</p>
                    <div className="fleet-kinds" role="group" aria-label="Show">
                        {KINDS.map(([id, label, short]) => <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)} aria-label={label}><span className="is-long">{label}</span><span className="is-short">{short}</span></button>)}
                    </div>
                </div>
                <div ref={room} className="fleet-icons">
                    {LIST.map((a, n) => (
                        <Link key={a.id} href={hrefOf(a)} prefetch={false} ref={(l) => { icons.current[n] = l; }} className="fleet-icon" aria-label={`${a.name}. ${a.line}`} tabIndex={order[n] < 0 ? -1 : undefined} onPointerEnter={(e) => e.pointerType === "mouse" && near(n)} onPointerLeave={() => near(-1)} onFocus={() => near(n)} onBlur={() => near(-1)}>
                            <i style={iconAt(a.id)} /><span>{a.label}</span>
                        </Link>
                    ))}
                </div>
                <p ref={note} className="fleet-note">{LIST.length} apps, systems and websites, the ones for clients and the ones I made because I needed them.</p>
            </div>
        </section>
    );
}

/** the hills of light behind the icons, as on Home */
function Wallpaper() {
    const hills = [[290, 60, 0.0, 1.0], [430, 50, 1.9, 0.9], [560, 46, 3.6, 0.8], [690, 40, 5.1, 0.7]] as const;
    return (
        <svg viewBox="0 0 402 874" width="402" height="874" aria-hidden>
            <defs><linearGradient id="wk-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7d97ff" /><stop offset=".5" stopColor="#5672f4" /></linearGradient>{hills.map((_, i) => <linearGradient key={i} id={`wk-h${i}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={["#7a95ff", "#5f7cf6", "#4a66ea", "#3b56dd"][i]} /><stop offset="1" stopColor={["#4460e2", "#334fd4", "#2740c2", "#1f34ac"][i]} /></linearGradient>)}</defs>
            <rect width="402" height="874" fill="url(#wk-sky)" />
            {hills.map(([y, a, ph], i) => <path key={i} fill={`url(#wk-h${i})`} d={`M0 ${y + a * Math.sin(ph)}${Array.from({ length: 21 }, (_, n) => `L${n * 20.1} ${(y + a * Math.sin(ph + n * 0.27) + a * 0.3 * Math.sin(n * 0.55 + ph * 2)).toFixed(1)}`).join("")}L402 874L0 874Z`} />)}
            <g fill="#fff"><path d="M313 41h3v5h-3zM318.500 38h3v8h-3zM324 35h3v11h-3zM329.500 32h3v14h-3z" /><rect x="341" y="33" width="24" height="12" rx="3.600" /><text x="50" y="46" fontSize="17" fontWeight="700" fontFamily="var(--font-satoshi)">9:41</text></g>
            <rect x="14" y="752" width="374" height="100" rx="40" fill="#fff" opacity=".2" />
        </svg>
    );
}
