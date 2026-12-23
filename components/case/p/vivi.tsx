"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, type CSSProperties } from "react";
import Screen, { Rider } from "@/components/world/bike/Screen";
import { WHEEL, type Bike } from "@/components/world/bike/engine";
import { after, axle, clamp, eyeFor, mix, reach, soft, WIDE } from "@/components/world/bike/story";
import type { Frame } from "@/components/world/useScrub";
import type { Life, Set, Tick } from "../kit";
import { sized } from "../kit";
import { blind, Film } from "../film";
import "@/components/world/bike/ride.css";

type S = { two: boolean; charge: number };
const R = Math.PI / 180, START = 78, FILES = { big: "/world/ride/scooter.bin", small: "/world/ride/scooter-s.bin", ground: "/world/ride/ground.webp" };
/** the page scrolled, in pixels: the road goes by exactly as fast as the wheels turn */
const gone = (el: HTMLElement, p: number, f: Frame) => p * Math.max(1, sized(el.closest<HTMLElement>(".case")!).high - f.h);

/** on a phone the road rises under the scooter while there is something to try, so that it never hangs in the sky; in windows of height */
const lift = (a: number, q: number, tall: boolean) => (tall ? 0.455 * mix(0.26, 1, soft(a, 0, 1)) * (1 - soft(q, 0.05, 0.2)) : 0);

const World = ({ tick }: { tick: Tick }) => {
    const box = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const el = box.current!, far = el.querySelector<HTMLElement>(".vi-far")!, palms = el.querySelector<HTMLElement>(".vi-palms")!, was = tick.current;
        tick.current = (p, a, q, f) => { was?.(p, a, q, f); const d = gone(el, p, f), tall = f.tall, A = tall ? 1100 : 2000, B = tall ? 1650 : 2600, up = -lift(a, q, tall) * f.h; far.style.transform = `translate3d(${(-(d * 0.05) % A).toFixed(1)}px,${up.toFixed(1)}px,0)`; const open = tall ? 0.62 * B : Math.max(40, f.w / 2 - 680) - 60; /* the long gap between the palms opens where the words are */ palms.style.transform = `translate3d(${(((open - d * 0.3) % B) - (open - d * 0.3 > 0 ? B : 0)).toFixed(1)}px,${up.toFixed(1)}px,0)`; };
        return () => { tick.current = was; };
    }, [tick]);
    return <div ref={box} className="vi-sky"><i className="vi-dusk" /><i className="vi-sun" /><i className="vi-far" /><i className="vi-palms" /><div className="vi-road"><i className="vi-line" /></div></div>;
};

/** the road, and the scooter on it from the first line to the last */
function Front({ s, tick }: { s: S; tick: Tick }) {
    const box = useRef<HTMLDivElement>(null), bed = useRef<HTMLDivElement>(null), said = useRef<HTMLParagraphElement>(null), now = useRef(s); now.current = s;
    const wake = useRef(() => {});
    useEffect(() => { wake.current(); }, [s]);
    useEffect(() => {
        const el = box.current!, calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches, saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData, lean = window.matchMedia("(pointer: coarse)").matches, page = el.closest(".case")!, line = page.querySelector<HTMLElement>(".vi-line")!, ground = page.querySelector<HTMLElement>(".vi-road")!, pic = el.querySelector<HTMLElement>(".vi-still")!;
        let bike: Bike | null = null, film: Film | null = null, dead = false, raf = 0, last = 0, size = "", cut = 1, slow = 0, came = 0; const F = { p: 0, a: 0, q: 0, w: innerWidth, h: innerHeight, tall: innerWidth < innerHeight * 0.8 }, M = { sink: 0, sv: 0, nod: 0, nv: 0, v: 0, d: NaN };
        const frame = (t: number) => {
            raf = 0; if (dead || !F.w) return; const dt = last ? clamp((t - last) / 1000, 0.001, 0.05) : 1 / 60; last = t; const { a, q, w, h, tall } = F, u = Math.min(w, h * 1.6), d = gone(el, F.p, { w, h, tall, t: 0, calm });
            // where it stands: in front of its name, then beside the question, then small, riding under the words
            const e1 = soft(a, 0, 1), off = clamp(q / 0.075), small = q >= 0.075, back = clamp((q - 0.085) / 0.05), e2 = small ? 1 : 0, big = tall ? w * 0.55 : (u * 0.40) / 1.2, mid = tall ? w * 0.42 : (u * 0.33) / 1.2, road = h * (tall ? 0.955 : 0.94);
            // it rides off to the right, and comes back from the left, small, on the road under the words
            const ppm = small ? (tall ? 60 : 92) : mix(big, mid, e1), away = small ? 0 : off ** 1.7 * w * (tall ? 1.15 : 0.62), X = small ? mix(-ppm * 1.3, w * (tall ? 0.2 : 0.1), 1 - (1 - back) ** 2) + clamp((q - 0.1) / 0.9) * w * (tall ? 0.62 : 0.76) : mix(w * (tall ? 0.52 : 0.53), w * (tall ? 0.57 : 0.755), e1) + away, Y = small ? road : mix(h * (tall ? 0.815 : 0.905), h * (tall ? 0.468 : 0.905), e1);
            const v = Number.isNaN(M.d) ? 0 : (d - M.d) / ppm / dt, acc = clamp((v - M.v) / dt, -40, 40); M.d = d; M.v = mix(M.v, v, 1 - Math.exp(-12 * dt));
            const spring = (x: number, s0: number, aim: number, wn: number, z: number) => s0 + (wn * wn * (aim - x) - 2 * z * wn * s0) * dt, two = now.current.two && q < 0.2;
            M.sv = spring(M.sink, M.sv, two ? 0.030 : 0, 14, 0.32); M.sink += M.sv * dt; M.nv = spring(M.nod, M.nv, clamp(-acc * 0.0009, -0.03, 0.03) - (two ? 0.024 : 0), 13, 0.42); M.nod += M.nv * dt;
            came = calm ? 1 : Math.min(1, came + dt / 1.15); const c = 1 - (1 - came) ** 3, slip = (1 - c) * w * 0.9, heading = mix(mix(-34, -30, e1), -9, small ? 1 : soft(off, 0, 0.7)) * R * mix(0.35, 1, c), at = axle(0, 0, heading), roll = (d + (small ? X : away) - slip) / ppm / WHEEL;
            if (bike) {
                const dpr = Math.min(window.devicePixelRatio || 1, lean ? 2.5 : 2, Math.sqrt((lean ? 2.4e6 : 7.4e6) / (w * h))) * cut, z = `${w}x${h}x${dpr.toFixed(3)}`; if (z !== size) { size = z; bike.resize(w, h, dpr); }
                slow = dt > 0.024 ? slow + 1 : Math.max(0, slow - 0.3); if (slow > 9 && cut > 0.6) { cut *= 0.8; slow = 0; }
                bike.draw({ ...at, heading, lean: 0, steer: 14 * R * (1 - Math.max(e2, off)) * c, pitch: M.nod, sink: M.sink, roll, stand: 0, lamp: mix(0.35, 1, soft(q, 0, 0.12)), shade: 1 }, eyeFor(WIDE, X - slip, Y, ppm, w, h));
            } else if (film && !film.lost) { /* without 3D: its pictures, each cut out and measured from the place where the wheels stand */ const turn = roll / (Math.PI * 2), riding = small, leaving = !small && off > 0; film.show(w, h, a, 0, t / 1000, { how: "low", box: [X - slip, Y, ppm, ppm] }, riding ? "ride" : leaving ? "off" : "", false, riding ? Math.floor((turn - Math.floor(turn)) * 12) : leaving ? Math.round(off * 11) : -1); }
            else { if (film) el.classList.add("is-still"); const W = ppm * 1.86; pic.style.width = `${W.toFixed(1)}px`; pic.style.transform = `translate3d(${(X - W / 2).toFixed(1)}px,${(Y - W * 1.03).toFixed(1)}px,0)`; }
            if (process.env.NODE_ENV !== "production") Object.assign(window, { __bike: { X: X - slip, Y, ppm, roll, off, small } });
            ground.style.transform = `translate3d(0,${(-lift(a, q, tall) * h).toFixed(1)}px,0)`; line.style.transform = `translate3d(${(-(d % 160)).toFixed(1)}px,0,0)`;
            const all = reach(START, false), km = all * soft(q, 0.02, 1) * 0.5 + all * q * 0.5, left = after(START, km, false), P = said.current!; P.style.transform = `translate3d(${clamp(X, 92, w - 92).toFixed(1)}px,${(Y - ppm * 1.34 - 14).toFixed(1)}px,0) translate(-50%,-100%)`; P.style.opacity = (soft(q, 0.12, 0.16) * (1 - soft(q, tall ? 0.86 : 0.985, tall ? 0.9 : 1))).toFixed(3); const txt = `${km.toFixed(1)} km, ${Math.round(left)}%`; if (P.textContent !== txt) P.textContent = txt;
            const live = came < 1 || Math.abs(M.sv) > 0.002 || Math.abs(M.nv) > 0.002 || Math.abs(M.v) > 0.05; if (live && !calm) raf = requestAnimationFrame(frame); else last = 0;
        };
        const go = () => { if (!raf && !dead) raf = requestAnimationFrame(frame); }; wake.current = go;
        const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); Object.assign(F, { p, a, q, w: f.w, h: f.h, tall: f.tall }); go(); };
        const still = () => { if (dead || film) return; const v = document.createElement("canvas"); bed.current!.appendChild(v); let first = !calm; film = new Film(v, "vivi", () => { if (first && film?.roll) { first = false; came = 0; last = 0; } go(); }, !calm); film.fade = 0; go(); }, probe = document.createElement("canvas").getContext("webgl2"), none = blind(probe); probe?.getExtension("WEBGL_lose_context")?.loseContext();
        if (!calm && !saver && !none && "DecompressionStream" in window) void (async () => {
            const c = document.createElement("canvas"); bed.current!.appendChild(c); const lost = () => { c.remove(); if (dead) return; bike = null; still(); }; c.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost(); });
            const b = await import("@/components/world/bike/engine").then((m) => m.createBike(c, { mesh: lean || window.innerWidth < 768 ? FILES.small : FILES.big, ground: FILES.ground })).catch(() => null);
            if (dead) { b?.destroy(); c.remove(); return; } if (!b) { lost(); return; } bike = b; came = 0; last = 0; go();
        })(); else still();
        return () => { dead = true; cancelAnimationFrame(raf); tick.current = was; wake.current = () => {}; bike?.destroy(); film?.free(); el.querySelectorAll("canvas").forEach((x) => x.remove()); };
    }, [tick]);
    return <div ref={box} className="vi-front"><div ref={bed} className="vi-bed"><img className="vi-still" src="/world/ride/scooter-cut.webp" alt="" /></div><p ref={said} className="vi-said" /></div>;
}

function Try({ s, set }: { s: S; set: Set<S> }) {
    const km = reach(s.charge, s.two), most = reach(100, false), shown = useRef(km), num = useRef<HTMLElement>(null);
    useEffect(() => { let raf = 0; const from = shown.current, t0 = performance.now(), run = (t: number) => { const k = clamp((t - t0) / 420), e = 1 - (1 - k) ** 3; shown.current = mix(from, km, e); num.current!.textContent = String(Math.round(shown.current)); if (k < 1) raf = requestAnimationFrame(run); }; raf = requestAnimationFrame(run); return () => cancelAnimationFrame(raf); }, [km]);
    return (
        <div className="vi-play">
            <p className="vi-km"><b ref={num as never}>{Math.round(km)}</b> km left</p>
            <div className="vi-reach" aria-hidden><i style={{ transform: `scaleX(${(km / most).toFixed(4)})` }} /><b style={{ left: `${((km / most) * 100).toFixed(2)}%` }} /></div>
            <Rider two={s.two} onTwo={(v) => set((o) => ({ ...o, two: v }))} name="Who is on the scooter" />
            <label className="vi-charge"><span>Battery <b>{s.charge}%</b></span><input type="range" min={0} max={100} step={1} value={s.charge} onChange={(e) => { const c = Math.max(20, +e.target.value); set((o) => ({ ...o, charge: c })); }} style={{ "--at": `calc(17px + (100% - 34px) * ${s.charge / 100})` } as CSSProperties} /></label>
        </div>
    );
}
function Riding() {
    const box = useRef<HTMLDivElement>(null);
    useEffect(() => { const km = 3.4, now = after(START, km, false), v: Record<string, string> = { km: `${km} km`, min: "8 min", up: "31 m", speed: "26", pc: String(Math.round(now)), left: String(Math.round(reach(now, false))) }; for (const k in v) box.current!.querySelectorAll(`[data-v="${k}"]`).forEach((n) => { n.textContent = v[k]; }); box.current!.querySelector<HTMLElement>("[data-bar]")!.style.transform = `translateX(${(now - 100).toFixed(1)}%)`; }, []);
    return <div ref={box} className="vi-app"><Screen two={false} onTwo={() => {}} /></div>;
}
const life: Life<S> = { first: { two: false, charge: START }, World, Front, Try, Open: () => null, shots: [{ src: "/world/open/vivi.webp", say: "Parked: what is left, and since when." }, { node: <Riding />, say: "Riding: the road, and how far it still goes." }] };

export default life;
