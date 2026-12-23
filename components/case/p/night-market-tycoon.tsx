"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Life, Set } from "../kit";

/** lit: stalls open. cash: what the street has earned */
type S = { lit: number; cash: number; tap: number };
const STALLS = [["bench", "Snack Bench", 0, 4], ["coffee-cup", "Coffee Stand", 30, 12], ["table", "Food Table", 120, 40], ["booth", "Market Booth", 420, 130], ["food-cart", "Food Cart", 1400, 420], ["food-stall", "Food Stall", 4600, 1300]] as const;
const BULB = ["#ffd772", "#ff8fc4", "#7df3d6"], money = (n: number) => (n >= 1000 ? `$${(n / 1000).toFixed(1)}K` : `$${Math.floor(n)}`);

/** a cord hung from four hooks */
const sag = (t: number) => { const k = (t * 3) % 1; return 14 + 92 * (1 - (2 * k - 1) ** 2); };

const Lights = () => <><i className="nm-glow" />{[0, 1].map((r) => <svg key={r} viewBox="0 0 1200 190" preserveAspectRatio="xMidYMin slice" className={`nm-string is-${r}`}><path d={`M${Array.from({ length: 63 }, (_, i) => `${Math.round(-20 + (i / 62) * 1240)} ${sag(i / 62).toFixed(1)}`).join("L")}`} />{Array.from({ length: 22 }, (_, i) => { const t = i / 21, x = Math.round(-20 + t * 1240), y = Math.round(sag(t) + 11); return <g key={i} className="nm-bulb" style={{ "--n": (i * 5 + r * 3) % 7 } as CSSProperties}><circle cx={x} cy={y} r="19" fill={BULB[i % 3]} opacity=".22" /><circle cx={x} cy={y} r="11" fill={BULB[i % 3]} opacity=".35" /><circle cx={x} cy={y} r="6" fill="#fff4d6" /></g>; })}</svg>)}</>;
const World = ({ s }: { s: S }) => <div className="nm-street" style={{ "--lit": s.lit } as CSSProperties}><i className="nm-glow" /></div>;
/** the street stands in front of the story, which rises from behind the stalls and goes out under the string of lights: nothing is ever written over them */
function Front({ s }: { s: S }) {
    const street = useRef<HTMLDivElement>(null);
    // when the phones come by, the street steps down and lets them pass whole
    useEffect(() => { const phones = document.querySelector(".case-shots"); if (!phones) return; const o = new IntersectionObserver(([e]) => { street.current?.toggleAttribute("data-low", e.isIntersecting); }, { rootMargin: "-22% 0px -34% 0px" }); o.observe(phones); return () => o.disconnect(); }, []);
    return <div ref={street} className="nm-street" style={{ "--lit": s.lit } as CSSProperties}><div className="nm-top"><div className="nm-sky"><Lights /></div></div><div className="nm-rest">{STALLS.map(([img], i) => <span key={img} style={{ "--n": i } as CSSProperties}><img src={`/world/stalls/${img}.webp`} alt="" /></span>)}</div></div>;
}
function Try({ s, set }: { s: S; set: Set<S> }) {
    const [pop, setPop] = useState<{ id: number; i: number; n: number }[]>([]), id = useRef(0);
    useEffect(() => { if (!s.lit) return; const each = STALLS.slice(0, s.lit).reduce((t, x) => t + x[3], 0) * 0.35, t = window.setInterval(() => { if (!document.hidden) set((o) => ({ ...o, cash: o.cash + each })); }, 700); return () => clearInterval(t); }, [s.lit, set]);
    const press = (i: number) => { const open = i < s.lit, [, , cost, earn] = STALLS[i]; if (!open && (i > s.lit || s.cash < cost)) return; const n = id.current++; if (open) { setPop((p) => [...p.slice(-8), { id: n, i, n: earn }]); window.setTimeout(() => setPop((p) => p.filter((x) => x.id !== n)), 900); } set((o) => (open ? { ...o, cash: o.cash + earn, tap: o.tap + 1 } : { ...o, lit: o.lit + 1, cash: o.cash - cost })); };
    return (
        <div className="nm-play">
            <p className="nm-cash display" role="status" aria-live="off">{money(s.cash)}</p>
            <div className="nm-row">{STALLS.map(([img, name, cost, earn], i) => { const open = i < s.lit, next = i === s.lit, can = next && s.cash >= cost; return (
                <button key={img} type="button" style={{ "--n": i } as CSSProperties} className={`nm-stall ${open ? "is-open" : next ? "is-next" : "is-dark"} ${can ? "is-ready" : ""}`} onClick={() => press(i)} aria-label={open ? `${name}: serve` : next ? `Open ${name} for ${money(cost)}` : `${name}, still closed`} aria-disabled={!open && !can}>
                    <span className="nm-lamp" /><img src={`/world/stalls/${img}.webp`} alt="" draggable={false} /><b>{open ? `+${money(earn)}` : next ? (cost ? money(cost) : "Open") : ""}</b>{next && cost > 0 && <u><i style={{ transform: `scaleX(${Math.min(1, s.cash / cost)})` }} /></u>}{pop.filter((x) => x.i === i).map((x) => <em key={x.id} style={{ "--x": `${((x.id * 37) % 90) - 45}%` } as CSSProperties}>+{money(x.n)}</em>)}
                </button>); })}</div>
            <small>{s.lit === 0 ? "Everything is closed." : s.lit < 6 ? "Tap an open stall to serve faster." : "The whole street is open."}</small>
        </div>
    );
}
const life: Life<S> = { first: { lit: 0, cash: 0, tap: 0 }, World, Front, Try, shots: [{ src: "/world/open/nightmarket.webp", say: "Every stall has its own rhythm." }, { src: "/world/shot/night-managers.webp", say: "A manager keeps one going without you." }, { src: "/world/shot/night-achievements.webp", say: "Thirteen things to reach, most of them secret." }] };
export default life;
