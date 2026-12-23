"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import type { Life, Set } from "../kit";
import { gently } from "../kit";

/** which of the five moves is chosen, and how many breaths were taken with it */
type S = { move: number; breaths: number };
const MOVES = [["Roll Up", "Unroll your back, one bone at a time.", "0% 89.9%"], ["Hundred", "Lift, and beat the air a hundred times.", "0% 0%"], ["Teaser", "Balance in a V, long and still.", "100% 0%"], ["Swan", "Open the chest, let the back arch.", "0% 45%"], ["Saw", "Sit tall, turn, reach past the foot.", "100% 45%"]] as const;

const World = () => <div className="go-room"><i className="go-air" /><i className="go-leaves" /><i className="go-leaves is-near" /></div>;
/** her day first; as the page is scrolled the app opens the exercise */
const Screen = ({ s }: { s: S }) => <div className="go-app"><img src="/world/go-1.webp" alt="GoPilates: the day" width={402} height={874} /><div className="go-second"><img src="/world/go-2.webp" alt="GoPilates: an exercise" width={402} height={874} />{["hundred", "teaser", "swan", "saw"].map((n, i) => <img key={n} src={`/world/case/go-${n}.webp`} alt="" width={402} height={458} className="go-move" style={{ opacity: s.move === i + 1 ? 1 : 0 }} />)}</div></div>;

function Try({ s, set }: { s: S; set: Set<S> }) {
    const btn = useRef<HTMLButtonElement>(null), ring = useRef<SVGCircleElement>(null), held = useRef(false), [say, setSay] = useState("Hold to breathe in");
    useEffect(() => {
        const page = btn.current!.closest<HTMLElement>(".case")!; let raf = 0, last = 0, air = 0, full = false, idle = true;
        // four seconds in, five seconds out: the light of the page is the breath
        const run = (t: number) => { const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016; last = t; air = Math.max(0, Math.min(1, air + (held.current ? dt / 4 : -dt / 5))); const e = air * air * (3 - 2 * air);
            page.style.setProperty("--air", e.toFixed(4)); ring.current!.style.strokeDashoffset = String(1 - air); if (held.current && air >= 1) full = true;
            setSay(held.current ? (air >= 1 ? "Now let go" : "Breathe in") : air > 0.02 ? "Breathe out" : "Hold to breathe in");
            if (!held.current && air === 0) { if (full) { full = false; set((o) => ({ ...o, breaths: o.breaths + 1 })); } raf = 0; last = 0; idle = true; return; } raf = requestAnimationFrame(run); };
        const b = btn.current!, down = (e: Event) => { if (e instanceof KeyboardEvent && (e.key !== " " && e.key !== "Enter")) return; e.preventDefault(); held.current = true; if (idle) { idle = false; raf = requestAnimationFrame(run); } }, up = () => { held.current = false; }, stop = (e: Event) => e.preventDefault();
        b.addEventListener("pointerdown", down); b.addEventListener("keydown", down); b.addEventListener("keyup", up); b.addEventListener("blur", up); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up); b.addEventListener("contextmenu", stop); const free = gently(b);
        return () => { free(); cancelAnimationFrame(raf); b.removeEventListener("pointerdown", down); b.removeEventListener("keydown", down); b.removeEventListener("keyup", up); b.removeEventListener("blur", up); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); b.removeEventListener("contextmenu", stop); };
    }, [set]);
    const m = MOVES[s.move];
    return (
        <div className="go-play">
            <div className="go-big"><div className="go-photo" key={s.move} role="img" aria-label={m[0]} style={{ backgroundPosition: m[2] }} />
                <button ref={btn} type="button" className="go-breath" aria-label="Hold to breathe in, let go to breathe out"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="55" /><circle ref={ring} cx="60" cy="60" r="55" pathLength={1} strokeDasharray="1" style={{ strokeDashoffset: 1 }} /></svg><span role="status">{say}</span></button></div>
            <p className="go-say"><b>{m[0]}</b> {s.breaths ? `${s.breaths} ${s.breaths > 1 ? "breaths" : "breath"}. ${s.breaths > 2 ? "You look calmer already." : "Again."}` : m[1]}</p>
            <div className="go-moves" role="group" aria-label="Choose a move">{MOVES.map((x, i) => <button key={x[0]} type="button" aria-pressed={i === s.move} aria-label={x[0]} onClick={() => set(() => ({ move: i, breaths: 0 }))} ><i style={{ backgroundPosition: x[2] }} /></button>)}</div>
        </div>
    );
}
const life: Life<S> = { first: { move: 0, breaths: 0 }, World, Screen, Try, shots: [{ node: <Still src="/world/go-1.webp" />, say: "Thirty days, one small goal at a time." }, { node: <Still src="/world/go-2.webp" />, say: "One movement, one clock, nothing else." }] };
function Still({ src }: { src: string }) { return <div className="go-app"><img src={src} alt="" width={402} height={874} loading="lazy" /></div>; }
export default life;
