"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef } from "react";
import { clamp } from "@/components/world/story";
import type { Life, Set, Tick } from "../kit";

/** pull: hours the visitor moved the sun by. skin: one of six kinds of skin */
type S = { pull: number; skin: number };
const SKINS = [["Very fair", "#f7dccb", 200], ["Fair", "#efc7a8", 250], ["Light brown", "#dba57c", 350], ["Olive", "#b97f55", 450], ["Brown", "#875436", 600], ["Deep", "#4a2c1e", 1000]] as const;
/** what the room and the panel share: the hour the page has scrolled to */
const day = { hour: 7.2, tell: new Set<() => void>() as globalThis.Set<() => void> };
const uvAt = (h: number) => 8.2 * Math.exp(-(((h - 13.4) / 3.2) ** 2));

function World({ s, tick }: { s: S; tick: Tick }) {
    const sun = useRef<HTMLElement>(null), sky = useRef<HTMLDivElement>(null), pull = useRef(0), was = useRef([0, 0, 0, 1, 1] as number[]), draw = useRef(() => {}); pull.current = s.pull;
    useEffect(() => {
        let raf = 0, x = -1; const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const run = () => { raf = 0; const [, a, q, w, h] = was.current, want = clamp((7.2 + a * 4.85 + q * 9 + pull.current * (1 - q)), 6, 21); x = x < 0 || calm ? want : x + (want - x) * 0.2; day.hour = x; day.tell.forEach((f) => f());
            const t = (x - 6) / 15, up = Math.sin(Math.PI * clamp(t)), tall = w < h * 0.8, s1 = clamp((q - 0.02) / 0.12), side = s1 * s1 * (3 - 2 * s1); /* it rises and sets behind the phone; beside the sentences it keeps to the edge of the page */
            const mix = (m: number, n: number) => m + (n - m) * side; sun.current!.style.transform = `translate3d(${(mix(0.02 + t * 0.96, tall ? 1.01 : 0.945) * w).toFixed(1)}px,${(h * (tall ? mix(0.82 - up * 0.235, 0.9 - up * 0.62) : 0.94 - up * 0.76)).toFixed(1)}px,0)`;
            const lit = clamp((up - 0.22) / 0.62); sky.current!.style.setProperty("--gold", clamp(lit * 2.6).toFixed(3)); sky.current!.style.setProperty("--noon", clamp((lit - 0.3) / 0.7).toFixed(3)); sky.current!.style.setProperty("--dusk", clamp((x - 16.8) / 2.6).toFixed(3)); if (Math.abs(want - x) > 0.004) raf = requestAnimationFrame(run); };
        draw.current = () => { if (!raf) raf = requestAnimationFrame(run); }; tick.current = (p, a, q, f) => { was.current = [p, a, q, f.w, f.h]; draw.current(); }; return () => { cancelAnimationFrame(raf); tick.current = null; };
    }, [tick]);
    useEffect(() => { draw.current(); }, [s.pull]);
    return <div ref={sky} className="sz-sky"><i className="is-gold" /><i className="is-noon" /><i className="is-dusk" /><b ref={sun} className="sz-sun" /><svg className="sz-sea" viewBox="0 0 1200 200" preserveAspectRatio="none"><path d="M0 60Q150 30 300 52T620 46T920 58T1200 40V200H0Z" /></svg></div>;
}
function Try({ s, set }: { s: S; set: Set<S> }) {
    const range = useRef<HTMLInputElement>(null), uv = useRef<HTMLElement>(null), safe = useRef<HTMLElement>(null), clock = useRef<HTMLElement>(null), skin = useRef(s.skin), own = useRef(false); skin.current = s.skin;
    useEffect(() => {
        const say = () => { const u = uvAt(day.hour), m = SKINS[skin.current][2] / (u * 0.025 * 60), hh = Math.floor(day.hour), mm = Math.floor(((day.hour - hh) * 60) / 5) * 5, put = (e: HTMLElement | null, x: string) => { if (e && e.textContent !== x) e.textContent = x; };
            put(uv.current, String(Math.round(u))); put(safe.current, u < 1 ? "No rush" : m >= 100 ? `${(m / 60).toFixed(1)} h` : `${Math.round(m / 5) * 5 || 5} min`); put(clock.current, `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`); if (range.current && !own.current) range.current.value = day.hour.toFixed(2); };
        day.tell.add(say); say(); return () => { day.tell.delete(say); };
    }, [s.skin]);
    return (
        <div className="sz-panel">
            <dl><div><dt>UV index</dt><dd className="display"><b ref={uv}>3</b></dd></div><div><dt>Before this skin reddens</dt><dd className="display"><b ref={safe}>40 min</b></dd></div></dl>
            <label className="sz-day"><span>Time of day <b ref={clock}>07:00</b></span><input ref={range} type="range" min={6} max={21} step={0.05} defaultValue={7.2} aria-label="Time of day" onPointerDown={() => { own.current = true; }} onPointerUp={() => { own.current = false; }} onPointerCancel={() => { own.current = false; }} onInput={(e) => { const at = Number(e.currentTarget.value); set((o) => ({ ...o, pull: o.pull + at - (day.hour + 0) })); }} /></label>
            <div className="sz-skins" role="group" aria-label="Kind of skin">{SKINS.map(([n, c], i) => <button key={n} type="button" aria-pressed={i === s.skin} aria-label={n} style={{ background: c }} onClick={() => set((o) => ({ ...o, skin: i }))} />)}</div>
            <small>A made-up day, no sunscreen. Not medical advice.</small>
        </div>
    );
}
/** the app on the phone reads the same sun as the page */
function Screen() {
    const num = useRef<HTMLElement>(null), word = useRef<HTMLSpanElement>(null), arc = useRef<SVGCircleElement>(null);
    useEffect(() => { let was = -1; const say = () => { const u = uvAt(day.hour), n = Math.round(u); arc.current!.style.strokeDashoffset = (1 - Math.max(0.004, u / 11)).toFixed(4); if (n === was) return; was = n; num.current!.textContent = String(n); word.current!.textContent = n < 3 ? "Faible" : n < 6 ? "Modéré" : n < 8 ? "Élevé" : "Très élevé"; }; day.tell.add(say); say(); return () => { day.tell.delete(say); }; }, []);
    return <div className="sz-app"><img src="/world/case/sz-app.webp" alt="Sunz: the sun above you now" width={402} height={874} /><svg viewBox="0 0 402 874" aria-hidden><circle cx="201" cy="349.6" r="82" /><circle ref={arc} cx="201" cy="349.6" r="82" pathLength={1} strokeDasharray="1" /></svg><p aria-hidden><b ref={num}>7</b><span ref={word}>Élevé</span></p></div>;
}
const life: Life<S> = { first: { pull: 0, skin: 2 }, World, Screen, Try, shots: [{ src: "/world/shot/sunz-4.webp", say: "It learns your kind of skin first." }, { src: "/world/open/sunz.webp", say: "Then it reads the sun above you." }, { src: "/world/shot/sunz-2.webp", say: "And it counts, until it is time to go in." }] };
export default life;
