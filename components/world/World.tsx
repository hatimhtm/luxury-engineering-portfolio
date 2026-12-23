"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "@phosphor-icons/react";
import SplitReveal from "@/components/motion/SplitReveal";
import { useTheme } from "@/components/ui/ThemeProvider";
import { APPS, type App } from "@/lib/apps";
import { BOOK_CALL } from "@/lib/site";
import Cookie from "./Cookie";
import { DEVICE, ownGrid, pageOf, pagesOf, placeOf, PT, type Grid } from "./home";
import { over } from "./over";
import Still from "./Still";
import { pacer } from "./pacer";
import { beStill, shared, useStill } from "./shared";
import { beats, between, clamp, go, mix, SCENES, tell, tellGuest, wordAt, type Layout, type Scene, type State } from "./story";

export const PAPER = [246 / 255, 245 / 255, 241 / 255], INK = [18 / 255, 19 / 255, 21 / 255];
export const paper = (dark: number) => [0, 1, 2].map((i) => PAPER[i] + (INK[i] - PAPER[i]) * dark) as [number, number, number];
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
const isScene = (id: string): id is Scene => (SCENES as string[]).includes(id);
const STILLS = ["home", "gopilates", "estelle", "tubig", "films"] as const;
/** what the page's own controls do with the phone; filled in once it is drawn */
type Hands = { open: (i: number) => void; close: () => void; hot: (i: number, on: boolean) => void; press: (i: number, on: boolean) => void; show: (i: number) => void; flip: (by: number) => void; drag: { start: () => void; move: (dx: number) => void; end: (v: number) => void }; near: (i: number) => void };

/** the lines beside an open app: they rise one after the other and leave upwards. The large name itself is drawn with the scene. */
function Lines({ beat, title, wide, short, href, ghost = false }: { beat: Scene; title: string; wide: string; short: string; href?: string; ghost?: boolean }) {
    return (
        <div data-beat={beat} data-ghost={ghost ? "" : undefined} aria-hidden={ghost || undefined} className={`world-lines on-${beat}`}>
            {!ghost && <h2 className="sr-only">{title}</h2>}
            <p data-line><span className="wide-only">{wide}</span><span className="tall-only">{short}</span></p>
            {href && ghost && <p data-line className="world-more"><span className="link !text-current">How I built it</span></p>}
            {href && !ghost && <p data-line className="world-more"><Link href={href} className="link !text-current wide-only">How I built it</Link><Link href={href} aria-label={`How I built ${title}`} className="round tall-only"><ArrowRight size={20} weight="bold" /></Link></p>}
        </div>
    );
}
const TUBIG = { wide: "A water reminder with a cat who is watching. Each glass you drink lifts her a little higher. My own app, for Android.", short: "A water reminder, with a cat who is watching. My own app, for Android.", href: "/work/tubig" };

/** an app that is not part of the story, open: its sentence, where it leads, and the way back. On a phone it is a sheet that can be pulled down. */
function Panel({ app, close, panel }: { app: App | null; close: () => void; panel: React.RefObject<HTMLDivElement> }) {
    const pull = useRef<{ y: number; t: number; d: number } | null>(null);
    const drop = (e: React.PointerEvent) => { const p = pull.current, el = panel.current; pull.current = null; if (!p || !el) return; const v = p.d / Math.max(1, e.timeStamp - p.t); el.style.transition = ""; el.style.removeProperty("--pull"); if (p.d > 90 || (p.d > 24 && v > 0.5)) close(); };
    return (
        <div ref={panel} className={`world-panel ${app ? "is-on" : ""} ${app?.ink === "light" ? "is-light" : "is-dark"}`} role="dialog" aria-modal="false" aria-label={app?.name} aria-hidden={!app}
            onPointerDown={(e) => { if (window.innerWidth > window.innerHeight * 0.8 || (e.target as HTMLElement).closest("a,button")) return; pull.current = { y: e.clientY, t: e.timeStamp, d: 0 }; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={(e) => { const p = pull.current; if (!p) return; p.d = Math.max(0, e.clientY - p.y); e.currentTarget.style.transition = "none"; e.currentTarget.style.setProperty("--pull", `${p.d}px`); }} onPointerUp={drop} onPointerCancel={drop}>
            {app && (
                <div key={app.id} className="world-panel-in">
                    <i aria-hidden className="grab" />
                    <h2 className="display panel-name">{app.name}</h2>
                    <p className="panel-made">{app.made}</p>
                    <p className="panel-line">{app.line}</p>
                    <div className="panel-ways">
                        {app.href && (app.href.startsWith("/") ? <Link href={app.href} className="btn panel-go">{app.more} <span className="dot"><ArrowRight size={15} weight="bold" /></span></Link> : <a href={app.href} target="_blank" rel="noopener noreferrer" className="btn panel-go">{app.more} <span className="dot"><ArrowUpRight size={15} weight="bold" /></span></a>)}
                        <button type="button" onClick={close} className="btn panel-back"><ArrowLeft size={17} weight="bold" /> All the apps</button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default function World() {
    const box = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), slab = useRef<HTMLDivElement>(null), hero = useRef<HTMLDivElement>(null), call = useRef<HTMLDivElement>(null), desk = useRef<HTMLDivElement>(null), track = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null);
    const cat = useRef<HTMLDivElement>(null), scrim = useRef<HTMLDivElement>(null), veil = useRef<HTMLDivElement>(null), hands = useRef<Hands | null>(null);
    const { theme } = useTheme(), dark = useRef(theme === "dark"); dark.current = theme === "dark";
    const [live, setLive] = useState(false), [guest, setGuest] = useState<App | null>(null), [grid, setGrid] = useState<Grid>(DEVICE);
    const calm = useStill(), /** when the 3D has to stop half way: the scene the reader was at */ kept = useRef(0);

    useEffect(() => {
        const sec = box.current, st = stage.current, bed = slab.current;
        if (!bed || !sec || !st) return;
        const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || saver) { beStill(); return; }
        let gone = false, raf = 0, stop = () => {};
        const el = document.createElement("canvas"); el.className = "absolute inset-0 h-full w-full"; bed.appendChild(el); // a fresh one each time: a canvas that was given back cannot be used again
        void import("./engine").then(async ({ createWorld, waveAt, widthIn }) => {
            const probe = getComputedStyle(hero.current!.querySelector(".display")!), face = { family: probe.fontFamily, weight: probe.fontWeight, tight: -0.02 };
            await document.fonts.load(`${face.weight} 100px ${face.family.split(",")[0]}`).catch(() => {});
            const coarse = window.matchMedia("(pointer: coarse)").matches, small = window.innerWidth < 768 || coarse;
            const world = await createWorld(el, small, face).catch((e) => { console.error("world", String(e)); return null; });
            if (gone) { world?.destroy(); return; }
            if (!world) { beStill(); return; }
            shared.world = world; shared.canvas = el;
            const L: Layout = { w: 1, h: 1, sh: 1, tall: false, left: 40, nav: 76, foot: 1, em: widthIn(face) };
            let home: Grid = DEVICE, top = 0, run = 1, tone = dark.current ? 1 : 0, p = -1, begun = 0, last = 0, seen = true, filmed = false, state: State | null = null;
            const lean: [number, number] = [0, 0], aim: [number, number] = [0, 0], count = APPS.length;
            // the home screens: which page, what is under the pointer, and the hint that there is more to the side
            const d = { page: 0, to: 0, v: 0, held: false, from: 0, touched: false, hot: -1, hotTo: 0, hotK: 0, press: 0, pressTo: 0, open: 0 };
            // an app that is open over the first scene, and a leap from one scene to another
            const g = { app: null as App | null, i: 0, q: 0, on: false }; let trip: { from: State; at: number; ms: number; own: boolean } | null = null;
            const lines = Array.from(st.querySelectorAll<HTMLElement>("[data-beat]")).map((w) => ({ w, name: w.dataset.beat as Scene, ghost: w.dataset.ghost !== undefined, parts: Array.from(w.querySelectorAll<HTMLElement>("[data-line]")), on: true, y: 0, h: 0, x: 0 }));
            const most = (w: number, h: number) => Math.min(window.devicePixelRatio || 1, 2, Math.sqrt((small ? 1.7e6 : 5.2e6) / (w * h))), pace = pacer();
            const measure = () => {
                if (gone) return; const w = st.clientWidth, h = st.clientHeight, sh = Math.min(h, hero.current!.parentElement!.clientHeight); if (!w || !h) return;
                if (w !== L.w || h !== L.h) world.resize(w, h, most(w, h) * shared.ease);
                L.w = w; L.h = h; L.sh = sh; L.tall = w < h * 0.8; L.left = parseFloat(getComputedStyle(hero.current!).left) + hero.current!.parentElement!.offsetLeft; L.nav = L.tall ? (w < 768 ? 74 : 100) : 90;
                top = sec.getBoundingClientRect().top + window.scrollY; run = Math.max(1, sec.offsetHeight - h * 2); // the last window of it is held while the next part comes up over it
                if (!L.tall) for (const o of lines) if (o.name !== "films") { const word = wordAt(L, SCENE_NAME[o.name], 0.69 * L.w - 0.194 * L.h); o.w.style.top = `${(word.base + word.size * (o.name === "tubig" ? 0.24 : 0.05) + Math.min(30, L.h * 0.028)).toFixed(0)}px`; } else o.w.style.top = ""; else for (const o of lines) o.w.style.top = "";
                for (const o of lines) { const r = o.w.getBoundingClientRect(), s = st.getBoundingClientRect(); o.y = r.top - s.top; o.h = r.height; o.x = r.left - s.left; }
                L.foot = L.tall ? Math.min(...lines.filter((o) => o.name !== "films" && !o.ghost).map((o) => o.y)) : h;
                const next = L.tall ? ownGrid(w, hero.current!.offsetTop + hero.current!.offsetHeight + 24, call.current!.offsetTop - 14) : DEVICE;
                if (JSON.stringify(next) !== JSON.stringify(home)) { home = next; setGrid(next); d.to = Math.min(d.to, pagesOf(home, count) - 1); d.page = d.to; }
            };
            measure();
            const ro = new ResizeObserver(measure); ro.observe(st); ro.observe(document.body);
            const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) { over("stage", ""); document.documentElement.removeAttribute("data-bar-away"); } if (seen && !raf) { last = 0; raf = requestAnimationFrame(frame); } }, { rootMargin: "80px" }); io.observe(st);
            const mouse = (e: PointerEvent) => { if (e.pointerType === "mouse") { aim[0] = (e.clientX / L.w) * 2 - 1; aim[1] = (e.clientY / L.h) * 2 - 1; } };
            window.addEventListener("pointermove", mouse, { passive: true });
            const lost = (e?: Event) => { e?.preventDefault(); const at = beats(L.tall).at; kept.current = STILLS.reduce((k, n, i) => (n !== "home" && p > at[n] - 0.5 ? i : k), 0); gone = true; cancelAnimationFrame(raf); setLive(false); beStill(); };
            el.addEventListener("webglcontextlost", lost);

            const placeFor = (name: Scene) => top + (beats(L.tall).at[name] / beats(L.tall).length) * run, now0 = () => performance.now();
            const leap = (y: number, ms: number) => { const was = p, next = clamp((y - top) / run) * beats(L.tall).length; if (state) trip = { from: state, at: now0(), ms, own: L.tall && Math.min(was, next) < 0.3 }; window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior }); p = next; };
            /** one more step in the browser's history, so that its Back button leads to the icons again */
            let stepped = false; const step = () => { if (!stepped) { stepped = true; window.history.pushState(null, "", window.location.href); } };
            const shut = () => { g.on = false; setGuest(null); };
            const back = () => { stepped = false; if (g.on) { shut(); return; } const y = window.scrollY - top; if (y > 40 && y < run) leap(top, 900); };
            const leave = () => { if (stepped) window.history.back(); else back(); };
            hands.current = {
                open: (i) => { const a = APPS[i]; d.touched = true; d.open = i; if (isScene(a.id)) { step(); leap(placeFor(a.id), a.id === "films" ? 1300 : 950); return; } world.picture(a.id); g.app = a; g.i = i; g.q = 0; g.on = true; step(); setGuest(a); if (window.scrollY > top + 4) window.scrollTo({ top, behavior: "smooth" }); },
                close: leave, near: (i) => { if (!isScene(APPS[i].id)) world.picture(APPS[i].id); },
                hot: (i, on) => { if (on) { if (d.hot !== i) d.hotK *= 0.25; d.hot = i; d.hotTo = 1; if (!isScene(APPS[i].id)) world.picture(APPS[i].id); } else if (d.hot === i) d.hotTo = 0; },
                press: (i, on) => { if (on) { d.hot = i; d.pressTo = 1; d.press = Math.max(d.press, 0.45); } else d.pressTo = 0; },
                show: (i) => { const n = pageOf(home, i); if (n >= 0) { d.to = n; d.touched = true; } }, flip: (by) => { d.touched = true; d.to = clamp(Math.round(d.to) + by, 0, pagesOf(home, count) - 1); },
                drag: { start: () => { d.held = true; d.touched = true; d.from = d.page; d.v = 0; }, move: (dx) => { const n = pagesOf(home, count) - 1, raw = d.from - dx; d.page = raw < 0 ? raw * 0.32 : raw > n ? n + (raw - n) * 0.32 : raw; }, end: (v) => { d.held = false; d.v = -v; const flick = Math.abs(v) > 0.4 && Math.sign(-v) === Math.sign(d.page - d.from); d.to = clamp(flick ? Math.round(d.from) + Math.sign(-v) : Math.round(d.page), 0, pagesOf(home, count) - 1); } },
            };
            const keys = (e: KeyboardEvent) => { if (e.key === "Escape" && (g.on || (stepped && window.scrollY < top + run))) leave(); else if (!g.on && p < 0.3 && desk.current?.contains(document.activeElement)) { if (e.key === "ArrowRight" && e.altKey === false) hands.current!.flip(1); else if (e.key === "ArrowLeft" && e.altKey === false) hands.current!.flip(-1); } };
            window.addEventListener("keydown", keys); window.addEventListener("popstate", back);

            let tucked = false; const bar = (on: boolean) => { if (on !== tucked) { tucked = on; document.documentElement.toggleAttribute("data-bar-away", on); } };
            let sunk = 0, pose = -1, cream = 0, usable: boolean | null = null, matrix = "", shift = "";
            const frame = (now: number) => {
                raf = 0; if (gone) return; if (!seen) return; raf = requestAnimationFrame(frame);
                if (el.parentNode !== bed) { bed.appendChild(el); L.w = 0; measure(); } // back from the last scene
                const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; last = now; if (!begun) begun = now;
                // a phone that cannot keep up gets a slightly softer picture, never a slower one
                if (now - begun > 1200) { const m = most(L.w, L.h), k = pace(L.w, m) / m; if (Math.abs(k - shared.ease) > 0.01) { shared.ease = k; world.resize(L.w, L.h, m * k); } if (pace.lost) { lost(); return; } }
                const B = beats(L.tall), want = clamp((window.scrollY - top) / run) * B.length;
                // the wheel moves in steps, the scene does not: it follows closely and settles in a fifth of a second
                p = p < 0 ? want : Math.abs(want - p) < 0.0005 ? want : p + (want - p) * (1 - Math.exp(-(coarse ? 18 : 10) * dt));
                const t = (now - begun) / 1000 + 4; tone += ((dark.current ? 1 : 0) - tone) * (1 - Math.exp(-9 * dt));
                for (const i of [0, 1]) lean[i] += (aim[i] - lean[i]) * (1 - Math.exp(-4 * dt));

                // pages turn on a spring that keeps the finger's speed; once, early on, they lean aside to show there are more
                const calmly = p > 0.25 ? 0 : d.to, peek = !d.touched && p < 0.05 ? Math.sin(Math.PI * clamp((t - 6.6) / 0.95)) ** 2 * 0.13 * (1 - clamp(d.hotK * 1.6)) : 0;
                if (!d.held) { const w2 = 15, a = (calmly - d.page) * w2 * w2 - d.v * 2 * w2 * 0.92; d.v += a * dt; d.page += d.v * dt; if (Math.abs(calmly - d.page) < 0.0004 && Math.abs(d.v) < 0.002) { d.page = calmly; d.v = 0; } }
                d.hotK += (d.hotTo - d.hotK) * (1 - Math.exp(-(d.hotTo ? 20 : 13) * dt)); d.press += (d.pressTo - d.press) * (1 - Math.exp(-(d.pressTo ? 34 : 14) * dt));

                let s = tell(p, L); if (g.on && Math.abs(window.scrollY - top) > L.h * 0.16 && window.scrollY > top) { shut(); stepped = false; }
                if (trip) { const k = clamp((now - trip.at) / trip.ms); s = between(trip.from, s, go(k, -0.12, 1)); if (k >= 1) trip = null; }
                if (g.app) { g.q = clamp(g.q + (g.on ? dt / 0.72 : -dt / 0.5)); if (!g.on && g.q <= 0) g.app = null; }
                const a = g.app, k = a ? go(g.q, 0, 1) : 0, windowed = a?.kind === "window", leaving = a ? k : 0; state = s;
                if (a) { s = tellGuest(s, L, a.id, a.kind, k); if (!L.tall) s.word = { ...wordAt(L, a.name, windowed ? 0.437 * L.w : (0.5 + s.phone.x) * L.w - 0.166 * L.h * 1.2), rise: clamp(g.q * 1.9 - 0.65), gone: 0, ink: a.ink === "light" ? [0.97, 0.97, 0.98] : [0.07, 0.075, 0.1], afloat: 0 }; }
                if (!filmed && p > B.taps[0] - 1.5) { filmed = true; const [clip, still] = L.tall ? ["mona-lisa-loop.mp4", "mona-lisa-poster.jpg"] : ["alcatraz-home.mp4", "alcatraz-home.jpg"]; world.film(`/work/film-${clip}`, `/work/film-${still}`); }
                const own = L.tall && (trip ? trip.own : s.zoom > 0.02 && s.app !== "films" && p < 2), sheet = own ? home : DEVICE, tint = rgb(a ? a.ground[dark.current ? 1 : 0] : trip ? "#121110" : "#1a1c2c"), openNow = a ? g.i : Math.max(0, APPS.findIndex((x) => x.id === s.app));
                const { screen, at } = world.draw(s, { page: paper(tone), tint, dark: tone }, { grid: sheet, count, page: d.page + peek, hot: d.hot, hotK: d.hotK * (1 - k), press: d.press, open: openNow }, { t, intro: clamp((now - begun) / 1500), lean, guest: a ? { kind: a.kind, k, w: a.w, h: a.h, to: L.tall ? (() => { /* a wide window shows its first part, large enough to read, and runs off the side */ const ww = Math.max(L.w * 0.94, Math.min(L.w * 1.8, ((L.sh - 250 - L.nav) * a.w) / a.h)); return { x: ww > L.w ? L.w * 0.045 + ww / 2 : L.w / 2, y: Math.max(L.nav + 14 + (ww * a.h) / a.w / 2, (L.nav + L.sh - 236) / 2), w: ww }; })() : { x: L.w * 0.695, y: L.h * 0.52, w: Math.min(L.w * 0.53, (L.h * 0.70 * a.w) / a.h) } } : null });

                // the first words, and the buttons that lie exactly on the icons
                const h = hero.current!, away = Math.max(go(p, B.hero[0], B.hero[1]), clamp(leaving * 4.5), trip ? 1 - clamp((p < 0.2 ? (now - trip.at) / trip.ms : 0) * 2 - 1) : 0), rest = 1 - away;
                h.style.opacity = String(rest); h.style.transform = `translate3d(0,${(-away * (L.tall ? 40 : 80)).toFixed(1)}px,0)`; const off = rest < 0.02; if (h.inert !== off) { h.inert = off; h.style.visibility = off ? "hidden" : ""; }
                const c2 = call.current!; c2.style.opacity = String(rest); c2.style.transform = `translate3d(0,${(away * 40).toFixed(1)}px,0)`; c2.style.visibility = off ? "hidden" : "";
                const ds = desk.current!, shown = !a && !trip && p < 0.12; if (shown !== usable) { usable = shown; ds.inert = !shown; ds.style.visibility = shown ? "visible" : "hidden"; }
                if (shown) { const o = at(0, 0), x = at(1, 0), y = at(0, 1), q = L.w / PT.w, m = L.tall ? `matrix(${q},0,0,${q},0,0)` : `matrix(${[(x[0] - o[0]) / PT.w, (x[1] - o[1]) / PT.w, (y[0] - o[0]) / PT.h, (y[1] - o[1]) / PT.h, o[0], o[1]].map((v) => v.toFixed(4)).join(",")})`; if (m !== matrix) { matrix = m; ds.style.transform = m; } const z = `translate3d(${(-(d.page + peek) * PT.w).toFixed(2)}px,0,0)`; if (z !== shift) { shift = z; track.current!.style.transform = z; } }

                // the lines of each scene. Tubig's change colour exactly at the water's edge.
                const levelPx = s.sea, waves = Math.min(3, s.wave * (L.tall ? 7 : 10)) * 1.05 + 0.001;
                for (const o of lines) {
                    const [from, to] = B.text[o.name], q = trip ? clamp(((now - trip.at) / trip.ms) * (o.name === "films" ? 3.2 : 1.5) - (o.name === "films" ? 2.2 : 0.5)) : 1, i0 = clamp((p - from) / 0.42) * q, b = to > 90 ? 0 : clamp((p - to) / 0.24), on = i0 > 0 && b < 1 && !a;
                    if (on !== o.on) { o.on = on; o.w.style.visibility = on ? "visible" : "hidden"; if (!o.ghost) o.w.inert = !on; }
                    if (!on) continue;
                    o.parts.forEach((f, i) => { const v = clamp(i0 * 1.5 - i * 0.28), e = 1 - (1 - v) ** 3; f.style.opacity = String(e * (1 - b)); f.style.transform = `translate3d(0,${((1 - e) * 28 - b * b * 24).toFixed(1)}px,0)`; });
                    if (o.name === "tubig" && !L.tall) { const dry = !s.flood || levelPx > L.h * 1.05; let line = ""; if (!dry) for (let i = 0; i <= 14; i++) { const x = (i / 14) * 660 - 20; line += `${x.toFixed(0)}px ${(levelPx - o.y + waveAt(o.x + x, t, waves)).toFixed(1)}px,`; }
                        o.w.style.clipPath = dry ? (o.ghost ? "inset(0 0 100% 0)" : "none") : o.ghost ? `polygon(${line}640px 1200px,-20px 1200px)` : `polygon(-20px -300px,640px -300px,${line.split(",").filter(Boolean).reverse().join(",")})`; }
                }
                over("stage", window.scrollY > top + run + L.h - 56 ? "" : a && k > 0.5 ? (a.ink === "light" && (!L.tall || windowed) ? "dark" : "light") : L.tall && p < B.back[1] ? (dark.current && s.open < 0.5 ? "dark" : "light") : (s.dusk > 0.62 && s.dawn < 0.72) || s.deep > 0.55 || (trip && s.dark > 0.5) ? "dark" : s.day > 0.5 || s.white ? "light" : "");
                bar(L.tall && window.scrollY < top + run && ((a?.kind === "phone" && k > 0.4) || (p < 2 && s.zoom > 0.5 && s.open > 0.45)));
                if (scrim.current) scrim.current.style.opacity = String(clamp((p - B.zoom[1] + 0.35) / 0.4) * (trip ? clamp(((now - trip.at) / trip.ms) * 2 - 1) : 1));
                const under = clamp((window.scrollY - top - run) / L.h); if (under !== sunk) { sunk = under; st.style.transform = under ? `translate3d(0,${(-under * L.h * 0.16).toFixed(1)}px,0)` : ""; if (veil.current) veil.current.style.opacity = String(under * 0.6); }

                // Cookie floats: first on the phone's water, then on the page's
                const c = cat.current!, on = s.cookie.in > 0.001;
                if (on) {
                    const f = s.cookie.free, opened = p < B.taps[0] ? s.open : 1, bw = screen.w, k0 = bw / 393, k1 = L.tall ? Math.min(0.84, (L.w * 0.78) / 393, (L.h * 0.26) / 290) : Math.min((L.h * 0.37) / 290, (L.h * 0.53 - L.nav - 8) / 290, 1.5), inside = clamp((opened - 0.55) / 0.4);
                    const x0 = screen.x - bw / 2 + (158 - 24 * clamp((p - B.taps[0] - 0.1) / 0.3)) * k0, x1 = L.w * (L.tall ? 0.30 : 0.665), lift = Math.sin(Math.PI * f) * L.h * (L.tall ? 0.10 : 0.13);
                    const x = x0 + (x1 - x0) * f, size = k0 + (k1 - k0) * f, under = mix(s.levelIn, Math.min(levelPx, L.h * 1.3), f * f), w = waveAt(x, t, waves), slope = (waveAt(x + 60, t, waves) - waveAt(x - 60, t, waves)) / 120, y = under + w - lift + 2, spin = Math.sin(Math.PI * clamp(f * 1.15)) * -9;
                    c.style.opacity = String(clamp(s.cookie.in * 1.4) * inside); c.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${(Math.atan(slope) * 38 + Math.sin(t * 1.1) * 1.2 + spin).toFixed(2)}deg) scale(${(size / 2).toFixed(4)})`;
                    if (pose !== s.cookie.awake) { pose = s.cookie.awake; c.dataset.pose = String(pose); } const quiet = f > 0.01 && f < 0.96 ? "" : undefined; if (c.dataset.quiet !== quiet) { if (quiet === undefined) delete c.dataset.quiet; else c.dataset.quiet = quiet; }
                    // the water in front of her float: she is cut along the wave itself
                    const turn = (Math.atan(slope) * 38 + Math.sin(t * 1.1) * 1.2 + spin) * (Math.PI / 180), cs = Math.cos(turn), sn = Math.sin(turn), z = 2 / size; let edge = "-1600px -1800px,1600px -1800px"; for (let i = 12; i >= 0; i--) { const dx = (i / 6 - 1) * 170 * size, dy = under + waveAt(x + dx, t, waves) + 5 * size - y; edge += `,${((dx * cs + dy * sn) * z + (i === 12 ? 1400 : i ? 0 : -1400)).toFixed(1)}px ${((dy * cs - dx * sn) * z).toFixed(1)}px`; }
                    c.style.clipPath = lift > 4 ? "none" : `polygon(${edge})`;
                    cream = 1;
                } else if (cream) { c.style.opacity = "0"; cream = 0; }
            };
            raf = requestAnimationFrame(frame); setLive(true);
            stop = () => { over("stage", ""); bar(false); ro.disconnect(); io.disconnect(); window.removeEventListener("pointermove", mouse); window.removeEventListener("keydown", keys); window.removeEventListener("popstate", back); el.removeEventListener("webglcontextlost", lost); hands.current = null; shared.world = null; shared.canvas = null; world.destroy(); };
        });
        return () => { gone = true; cancelAnimationFrame(raf); stop(); el.remove(); };
    }, []);

    // a finger or a pointer on the home screens: sideways it turns the pages, up and down it scrolls the page
    const began = useRef({ i: -1, at: 0 }), hand = useRef<{ x: number; y: number; t: number; w: number; on: boolean; lx: number; lt: number; v: number } | null>(null), moved = useRef(0), wheel = useRef({ sum: 0, timer: 0 });
    useEffect(() => {
        const el = desk.current; if (!el) return;
        const turn = (e: WheelEvent) => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); const w = wheel.current; if (!w.timer && Math.abs(e.deltaX) > 6) { hands.current?.flip(Math.sign(e.deltaX)); } window.clearTimeout(w.timer); w.timer = window.setTimeout(() => { w.timer = 0; }, 140); };
        el.addEventListener("wheel", turn, { passive: false }); return () => el.removeEventListener("wheel", turn);
    }, [calm]);
    const deskHands = {
        onPointerDown: (e: React.PointerEvent) => { if (e.button) return; moved.current = 0; hand.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, w: e.currentTarget.getBoundingClientRect().width || 1, on: false, lx: e.clientX, lt: e.timeStamp, v: 0 }; },
        onPointerMove: (e: React.PointerEvent) => { const m = hand.current; if (!m) return; const dx = e.clientX - m.x, dy = e.clientY - m.y; if (!m.on) { if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(dy)) return; m.on = true; moved.current = 1; m.x = e.clientX; hands.current?.drag.start(); if (hands.current) APPS.forEach((_, i) => hands.current!.press(i, false)); e.currentTarget.setPointerCapture(e.pointerId); return; } const dt = Math.max(1, e.timeStamp - m.lt); m.v = m.v * 0.4 + ((e.clientX - m.lx) / dt) * 0.6; m.lx = e.clientX; m.lt = e.timeStamp; hands.current?.drag.move(dx / m.w); },
        onPointerUp: (e: React.PointerEvent) => { const m = hand.current, b = began.current; hand.current = null; if (m && !m.on && b.i >= 0 && Math.hypot(e.clientX - m.x, e.clientY - m.y) < 12) { const i = b.i; b.i = -1; b.at = performance.now(); hands.current?.press(i, false); hands.current?.open(i); } b.i = -1; if (m?.on) hands.current?.drag.end(e.timeStamp - m.lt > 90 ? 0 : (m.v * 1000) / m.w); }, onPointerCancel: () => { const m = hand.current; hand.current = null; began.current.i = -1; if (m?.on) hands.current?.drag.end(0); },
    };
    const icons = useMemo(() => { const pages: number[][] = Array.from({ length: pagesOf(grid, APPS.length) }, () => []), dock: number[] = []; APPS.forEach((_, i) => { const n = pageOf(grid, i); if (n < 0) dock.push(i); else pages[n].push(i); }); return { pages, dock }; }, [grid]);
    const icon = (i: number) => { const [x, y] = placeOf(grid, i), a = APPS[i]; return (
        <button key={a.id} type="button" aria-label={`${a.name}. ${a.line}`} style={{ left: x, top: y, width: grid.size, height: grid.size + (i < grid.dock ? 0 : 22) }}
            onClick={() => { if (moved.current) { moved.current = 0; return; } if (performance.now() - began.current.at < 700) return; /* its press has opened it already */ hands.current?.press(i, false); hands.current?.open(i); }} onFocus={(e) => { if (!e.currentTarget.matches(":focus-visible")) return; hands.current?.show(i); hands.current?.hot(i, true); }} onBlur={() => hands.current?.hot(i, false)}
            onPointerEnter={(e) => { if (e.pointerType === "mouse") hands.current?.hot(i, true); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") hands.current?.hot(i, false); hands.current?.press(i, false); }} onPointerDown={() => { began.current.i = i; hands.current?.press(i, true); hands.current?.near(i); }} onPointerUp={() => hands.current?.press(i, false)} onPointerCancel={() => hands.current?.press(i, false)} />
    ); };
    // when an app closes, the keyboard goes back to its icon
    const lastOpen = useRef<App | null>(null);
    useEffect(() => { if (guest) { lastOpen.current = guest; const id = window.setTimeout(() => panel.current?.querySelector<HTMLElement>("a,button")?.focus({ preventScroll: true }), 420); return () => window.clearTimeout(id); } const was = lastOpen.current; lastOpen.current = null; if (was && document.activeElement === document.body) { const id = window.setTimeout(() => desk.current?.querySelectorAll<HTMLElement>("button")[0] && desk.current.querySelector<HTMLElement>(`[aria-label^="${was.name}."]`)?.focus({ preventScroll: true }), 620); return () => window.clearTimeout(id); } }, [guest]);

    const first = (
        <>
            <SplitReveal as="h1" text="I build apps. Open a few." delay={0.1} className="display max-w-[6.9em] text-[clamp(2.9rem,13.4vw,3.8rem)] leading-[0.96] tab:text-[5.6rem] desk:text-[clamp(4.4rem,8.1vw,8.2rem)] side:text-[2.9rem]" />
            <p className="rise-late mt-3 max-w-[27rem] text-[17px] leading-[1.45] text-ink2 tab:text-[21px] desk:mt-7 desk:text-[21px] desk:leading-[1.5] side:mt-2 side:text-[15px]" style={{ animationDelay: "0.55s" }}><span className="wide-only">Real ones, for iPhone, Android, the Mac and the web. Press any icon, or just scroll.</span><span className="tall-only">Real ones. Press any icon, or scroll.</span></p>
            <div className="rise-late mt-6 hidden flex-wrap items-center gap-3 desk:mt-9 desk:flex side:mt-4 side:flex" style={{ animationDelay: "0.7s" }}>
                <a href={BOOK_CALL} target="_blank" rel="noopener noreferrer" className="btn btn-accent">Book a call <span className="dot"><ArrowUpRight size={15} weight="bold" /></span></a>
                <Link href="/work" className="btn btn-quiet">See all the work</Link>
            </div>
        </>
    );
    const said = {
        gopilates: <Lines beat="gopilates" title="GoPilates" wide="Pilates at home, for a studio in France. On iPhone, Apple Watch and Android, and rated 4.4 in France." short="Pilates at home, for a studio in France. Rated 4.4 there." href="/work/gopilates" />,
        estelle: <Lines beat="estelle" title="Estelle" wide="You answer a few questions. It writes words for you alone, and your answers become your sky. My own app, on the App Store." short="You answer a few questions. It writes words for you alone." href="/work/estelle" />,
        tubig: <Lines beat="tubig" title="Tubig" {...TUBIG} />,
        films: (
            <div data-beat="films" className="world-lines on-films">
                <h2 data-line className="display text-[3.2rem] leading-[0.98] tab:text-[4.8rem] side:text-[3rem] desk:text-[clamp(4.2rem,7vw,7.4rem)]">I make films too.</h2>
                <p data-line>Launch films for apps, and true stories rebuilt in 3D.</p>
                <p data-line className="mt-6"><Link href="/reel" className="btn btn-white">Watch the films <span className="dot"><ArrowUpRight size={15} weight="bold" /></span></Link></p>
            </div>
        ),
    };

    if (calm) return (
        <section className="world is-live is-still relative" aria-label="Apps and films">
            {STILLS.map((n, i) => (
                <div key={n} className="world-still" ref={i ? (el) => { if (el && kept.current === i) { kept.current = 0; el.scrollIntoView({ block: "start", behavior: "instant" }); } } : undefined}>
                    <Still name={n} dark={n === "home"} />
                    <div className="absolute inset-0 mx-auto max-w-[1360px] px-5 md:px-10">{n === "home" ? <div className="world-first text-ink">{first}</div> : said[n]}</div>
                </div>
            ))}
        </section>
    );
    return (
        <section ref={box} className={`world relative ${live ? "is-live" : ""}`}>
            <div ref={stage} className="world-stage">
                <div ref={slab} aria-hidden className={`absolute inset-0 transition-opacity duration-500 ${live ? "opacity-100" : "opacity-0"}`} />
                <div ref={scrim} aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-black/75 via-black/35 to-transparent opacity-0" />
                <Cookie ref={cat} />

                <div ref={desk} role="group" aria-label="All the apps. The arrow keys turn the pages." className="world-desk" style={{ visibility: "hidden" }} {...deskHands}>
                    <div ref={track} className="world-track">{icons.pages.map((list, n) => <div key={n} className="world-page" style={{ left: n * PT.w }}>{list.map(icon)}</div>)}</div>
                    <div className="world-dock">{icons.dock.map(icon)}</div>
                </div>
                <div className="pointer-events-none absolute inset-0 z-[3] mx-auto h-svh max-w-[1360px] px-5 md:px-10">
                    <div ref={hero} className="world-first text-ink">{first}</div>
                    <div ref={call} className="rise-late pointer-events-auto absolute inset-x-5 bottom-4 flex justify-center md:inset-x-10 desk:hidden side:hidden" style={{ animationDelay: "0.7s" }}>
                        <a href={BOOK_CALL} target="_blank" rel="noopener noreferrer" className="btn btn-white w-full max-w-[22rem] justify-center shadow-[0_10px_30px_rgb(10_16_60/0.28)]">Book a call <span className="dot"><ArrowUpRight size={15} weight="bold" /></span></a>
                    </div>
                    {said.gopilates}{said.estelle}{said.tubig}<Lines beat="tubig" ghost title="Tubig" {...TUBIG} />{said.films}
                </div>
                <div ref={veil} aria-hidden className="pointer-events-none absolute inset-0 z-[4] bg-black opacity-0" />
                <Panel app={guest} close={() => hands.current?.close()} panel={panel} />
            </div>
        </section>
    );
}
const SCENE_NAME: Record<Scene, string> = { gopilates: "GoPilates", estelle: "Estelle", tubig: "Tubig", films: "Films" };
