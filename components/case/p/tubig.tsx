"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef } from "react";
import type { Life, Set, Tick } from "../kit";

/** glasses drunk on this page, 0 to 4: the same number moves the phone, the page and the cat */
type S = { drunk: number; drop: number };
const LEVEL = [0.12, 0.33, 0.55, 0.77, 1], /** where the water stands on the phone, as in the app */ TOP = [477, 420, 362, 305, 247], wave = (up: number, n: number, ph = 0) => `M0 60${Array.from({ length: 97 }, (_, i) => `L${i * 25} ${(up + up * 0.8 * Math.sin((i / 96) * Math.PI * 2 * n + ph)).toFixed(1)}`).join("")}L2400 60Z`;

function World({ s, tick }: { s: S; tick: Tick }) {
    const sea = useRef<HTMLDivElement>(null), cat = useRef<HTMLDivElement>(null), drunk = useRef(0), now = useRef({ y: 0, v: 0, p: 0, at: 0, h: 800, w: 1200, x: 0, dx: 0, duck: 1, dd: 1, q: 0 }); drunk.current = s.drunk;
    useEffect(() => {
        const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; let raf = 0, last = 0; const n = now.current, words = Array.from(document.querySelectorAll<HTMLElement>(".case-story section, .case-call, .case-shots")), spot: { top: number; bottom: number; left: number }[] = [], find = () => words.forEach((q, i) => { const b = q.getBoundingClientRect(); spot[i] = { top: b.top + scrollY, bottom: b.bottom + scrollY, left: b.left }; }), shape = new ResizeObserver(find); find(); shape.observe(document.body);
        const run = (t: number) => { raf = 0; const dt = last ? Math.min(0.033, (t - last) / 1000) : 0.016; last = t; const want = Math.min(1, 0.05 + n.p * 0.62 + LEVEL[drunk.current] * 0.33 - 0.04); // read a little, drink a little: both fill the page
            if (calm) { n.y = want; n.v = 0; } else { n.v += ((want - n.y) * 46 - n.v * 8.5) * dt; n.y += n.v * dt; }
            const top = (1 - n.y * 0.93) * n.h, tall = n.w < 960, high = tall ? 140 : 220; n.dx = 0; n.dd = calm || n.q > 0.05 ? 0 : 1; /* while the phone is on the page she is in it: she dives there and comes up here */
            for (const [r, dive] of words.map((q, i) => [spot[i], tall || q.className === "case-shots"] as const)) if (r.top - scrollY < top + 30 && r.bottom - scrollY > top - high) { if (dive) n.dd = 1; else n.dx = r.left > n.w * 0.2 ? 1 : 0; } // she never sits on the words: she swims to the free side, and where there is no free side she dives
            const e = calm ? 1 : 1 - Math.exp(-(tall ? 9 : 3.4) * dt); n.x += (n.dx - n.x) * e; n.duck += (n.dd - n.duck) * e; sea.current!.style.transform = `translate3d(0,${top.toFixed(1)}px,0)`; cat.current!.style.transform = `translate3d(${(-n.x * (n.w - high * 1.55)).toFixed(1)}px,${(top + n.duck * high).toFixed(1)}px,0) rotate(${(n.v * -16 + (n.dx - n.x) * -9).toFixed(2)}deg)`; const pose = n.y < 0.3 ? "sleepy" : n.y < 0.86 ? "neutral" : "delighted"; if (cat.current!.dataset.pose !== pose) cat.current!.dataset.pose = pose;
            if (Math.abs(want - n.y) > 0.0004 || Math.abs(n.v) > 0.002 || Math.abs(n.dx - n.x) > 0.002 || Math.abs(n.dd - n.duck) > 0.002) raf = requestAnimationFrame(run); else last = 0; };
        const go = () => { if (!raf) raf = requestAnimationFrame(run); }; tick.current = (p, a, q, f) => { n.p = p; n.q = q; n.h = f.h; n.w = f.w; go(); }; n.y = 0.05; go();
        const more = () => go(); window.addEventListener("tubig", more); return () => { shape.disconnect(); cancelAnimationFrame(raf); tick.current = null; window.removeEventListener("tubig", more); };
    }, [tick]);
    useEffect(() => { window.dispatchEvent(new Event("tubig")); }, [s.drunk]);
    return (
        <div className="tb-room">
            <div ref={cat} className="tb-cat" data-pose="sleepy"><div>{["sleepy", "neutral", "delighted"].map((m) => <img key={m} src={`/world/cookie-${m}.svg`} alt="" className={`is-${m}`} />)}<i className="tb-float" /></div></div>
            <div ref={sea} className="tb-sea"><svg className="is-back" viewBox="0 0 2400 60" preserveAspectRatio="none"><path d={wave(17, 5, 2)} /></svg><svg viewBox="0 0 2400 60" preserveAspectRatio="none"><path d={wave(15, 4)} /></svg><b />{Array.from({ length: 12 }, (_, i) => <i key={i} className="tb-bubble" style={{ left: `${(i * 37 + 9) % 97}%`, width: 8 + ((i * 7) % 5) * 5, animationDelay: `${-i * 1.9}s`, animationDuration: `${9 + (i % 4) * 3}s` }} />)}</div>
        </div>
    );
}

/** what the app itself says over her head */
const SAYS = ["Cookie is waiting for your first glass.", "Cookie has noticed your glass.", "Cookie has noticed your glass.", "Nearly there.", "Goal reached. Cookie is unbearable now."];

function Screen({ s, set }: { s: S; set: Set<S> }) {
    return (
        <div className="tb-app">
            {[["sleepy", 0, 1], ["neutral", 2, 2], ["delighted", 3, 4]].map(([m, a, b]) => <img key={m} src={`/world/cookie-${m}.svg`} alt="" className="tb-inner is-hers" style={{ top: TOP[s.drunk] - 196, opacity: s.drunk >= +a && s.drunk <= +b ? 1 : 0 }} />)}
            <p className="tb-inner-say" key={`w${SAYS[s.drunk]}`} style={{ top: TOP[s.drunk] < 340 ? 84 : TOP[s.drunk] - 262 }}>{SAYS[s.drunk]}</p>
            <div className="tb-in" style={{ transform: `translate3d(0,${TOP[s.drunk]}px,0)` }}><svg className="is-back" viewBox="0 0 2400 60" preserveAspectRatio="none"><path d={wave(17, 5, 2)} /></svg><svg viewBox="0 0 2400 60" preserveAspectRatio="none"><path d={wave(15, 4)} /></svg><b /></div>
            <i className="tb-status" /><img src="/world/tubig-ui.webp" alt="Tubig: drink sizes to tap" width={402} height={874} />
            <div className="tb-num" key={`n${s.drunk}`} style={{ WebkitMaskPosition: `0 ${s.drunk * 25}%`, maskPosition: `0 ${s.drunk * 25}%` }} />
            {s.drop > 0 && <i key={`d${s.drop}`} className="tb-drop" />}
            <button type="button" aria-label={s.drunk < 4 ? "Drink a tumbler of water" : "Start the day again"} onClick={() => set((o) => ({ drunk: o.drunk < 4 ? o.drunk + 1 : 0, drop: o.drop + 1 }))} />
        </div>
    );
}
const Try = ({ s }: { s: S }) => <p className="tb-say" role="status" key={s.drunk}>{["She is asleep. The day is dry.", "One eye opens.", "She has noticed your glass.", "Nearly there. She is pretending not to look.", "Goal reached. Cookie is unbearable now."][s.drunk]}</p>;
/** the phone at one moment of the day, with Cookie on the water */
const Moment = ({ drunk, mood, say }: { drunk: number; mood: string; say: string }) => { const top = TOP[drunk]; return (
    <div className="tb-app"><img src={`/world/cookie-${mood}.svg`} alt="" className="tb-inner" style={{ top: top - 196 }} /><p className="tb-inner-say" style={{ top: top < 340 ? 84 : top - 262 }}>{say}</p>
        <div className="tb-in" style={{ transform: `translate3d(0,${top.toFixed(0)}px,0)` }}><svg className="is-back" viewBox="0 0 2400 60" preserveAspectRatio="none"><path d={wave(17, 5, 2)} /></svg><svg viewBox="0 0 2400 60" preserveAspectRatio="none"><path d={wave(15, 4)} /></svg><b /></div>
        <i className="tb-status" /><img src="/world/tubig-ui.webp" alt="" width={402} height={874} loading="lazy" /><div className="tb-num" style={{ WebkitMaskPosition: `0 ${drunk * 25}%`, maskPosition: `0 ${drunk * 25}%` }} /></div>); };
const life: Life<S> = { first: { drunk: 0, drop: 0 }, World, Screen, Try, shots: [{ node: <Moment drunk={0} mood="sleepy" say="Cookie is waiting for your first glass." />, say: "Morning. Nothing yet, so she sleeps." }, { node: <Moment drunk={2} mood="neutral" say="Cookie has noticed your glass." />, say: "Noon. She has noticed." }, { node: <Moment drunk={3} mood="delighted" say="Nearly there." />, say: "Evening. One glass left, and she knows it." }] };
export default life;
