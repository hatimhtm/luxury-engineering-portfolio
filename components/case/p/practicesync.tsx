"use client";
import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import type { Life, Set } from "../kit";

type S = { done: number; no: string; tries: number };
/** An invented practice. Name, day, hour, kind of visit, the codes on that therapist's list, and one that is not */
const VISITS: [string, number, number, string, string[], string][] = [
    ["Nora W.", 0, 0, "Physical therapy", ["97112"], ""], ["Sam P.", 1, 2, "Physical therapy", ["97530"], ""], ["Ada L.", 0, 3, "Occupational therapy", ["97535"], ""],
    ["Leo M.", 2, 1, "Occupational therapy", ["97530", "97535"], "12345"], ["Ines C.", 3, 0, "Speech therapy", ["92507", "92523"], "77777"], ["Theo B.", 4, 3, "Speech therapy", ["92507"], "00001"], ["Mia O.", 2, 3, "Physical therapy", ["97112", "97530"], "24680"], ["Owen H.", 4, 1, "Physical therapy", ["97530"], "10101"],
];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], HOURS = ["9:00", "10:00", "11:00", "14:00", "15:00"], FIRST = 3;
const Hand = () => <svg className="hp-hand" viewBox="0 0 24 28" aria-hidden><path d="M3 2v20l5.6-5 3.7 8.4 4-1.8-3.700-8.100H20Z" fill="#221d18" stroke="#fff" strokeWidth="1.800" strokeLinejoin="round" /></svg>;

const World = () => <div className="hp-room"><div className="hp-week">{Array.from({ length: 30 }, (_, i) => <i key={i} style={{ "--n": (i * 7) % 30 } as CSSProperties} />)}</div></div>;

/** On one side the visits of the day, on the other the calendar. A hand carries each visit across. */
function Open({ s }: { s: S }) {
    const desk = useRef<HTMLDivElement>(null), seen = useRef(FIRST);
    // how far each of the first three has to travel, measured whenever the desk changes size
    useEffect(() => {
        const d = desk.current!, fit = () => { for (let i = 0; i < FIRST; i++) { const from = d.querySelector<HTMLElement>(`[data-from="${i}"]`)!, to = d.querySelector<HTMLElement>(`[data-to="${i}"]`)!.parentElement!, o = (e: HTMLElement) => { let x = 0, y = 0, n: HTMLElement | null = e; while (n && n !== d) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent as HTMLElement; } return [x + e.offsetWidth / 2, y + e.offsetHeight / 2]; }, [a, b] = o(from), [c, e] = o(to), t = to.firstElementChild as HTMLElement; t.style.setProperty("--dx", `${(a - c).toFixed(0)}px`); t.style.setProperty("--dy", `${(b - e).toFixed(0)}px`); } };
        fit(); const ro = new ResizeObserver(fit); ro.observe(d); return () => ro.disconnect();
    }, []);
    // a visit booked by the visitor leaves the ticket and lands in its hour
    useLayoutEffect(() => {
        if (s.done <= seen.current) { seen.current = s.done; return; } seen.current = s.done; if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const to = desk.current!.querySelector<HTMLElement>(`[data-to="${s.done - 1}"]`), from = document.querySelector<HTMLElement>(".hp-ticket"); if (!to || !from) return;
        const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), x = a.left + a.width * 0.3 - b.left - b.width / 2, y = a.top + a.height / 2 - b.top - b.height / 2;
        to.classList.add("is-flying"); const go = to.animate([{ transform: `translate3d(${x}px,${y}px,0) scale(1.5)`, opacity: 0.4 }, { transform: `translate3d(${x * 0.52}px,${y * 0.5 - 46}px,0) scale(1.34) rotate(-3deg)`, opacity: 1, offset: 0.42, easing: "cubic-bezier(0.3,0,0.2,1)" }, { transform: "translate3d(0,0,0) scale(1.06)", offset: 0.86 }, { transform: "none" }], { duration: 820, easing: "cubic-bezier(0.3,0,0.4,1)" }); go.onfinish = go.oncancel = () => to.classList.remove("is-flying");
    }, [s.done]);
    return (
        <div ref={desk} className="hp-desk">
            <div className="hp-visits"><p>Today’s visits</p>{VISITS.slice(0, 5).map(([n, d, h], i) => <span key={n} data-from={i} style={{ "--i": i } as CSSProperties} className={i < FIRST ? "is-first" : ""}><b>{n}</b>{DAYS[d].slice(0, 3)} {HOURS[h]}</span>)}</div>
            <div className={`hp-cal ${s.no ? "is-no" : ""}`}>
                {DAYS.map((d) => <b key={d} className="hp-day"><span>{d.slice(0, 3)}</span></b>)}
                {HOURS.flatMap((h, y) => DAYS.map((d, x) => { const i = VISITS.findIndex((v) => v[1] === x && v[2] === y), v = VISITS[i]; return <div key={d + h} className="hp-cell">{v && i < s.done && <span data-to={i} className={i < FIRST ? "hp-event is-first" : "hp-event"} style={{ "--i": i } as CSSProperties}><b>{v[0]}</b><em>{v[4][0]}</em><Hand /></span>}</div>; }))}
            </div>
        </div>
    );
}
function Try({ s, set }: { s: S; set: Set<S> }) {
    const v = VISITS[s.done], card = useRef<HTMLDivElement>(null);
    const give = (code: string) => {
        if (v[4].includes(code)) { set((o) => ({ ...o, done: o.done + 1, no: "" })); return; }
        set((o) => ({ ...o, no: code, tries: o.tries + 1 }));
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) card.current?.animate([{ transform: "none" }, { transform: "translate3d(64px,-34px,0) rotate(2deg)", offset: 0.3, easing: "cubic-bezier(0.2,0,0.1,1)" }, { transform: "translate3d(58px,-30px,0) rotate(1deg)", offset: 0.42 }, { transform: "translate3d(-8px,4px,0) rotate(-1deg)", offset: 0.78 }, { transform: "none" }], { duration: 640, easing: "cubic-bezier(0.3,0,0.2,1)" });
    };
    if (!v) return <div className="hp-play"><p className="hp-full">The week is booked. Nobody typed it twice.</p><button type="button" className="hp-code is-again" onClick={() => set(() => ({ done: FIRST, no: "", tries: 0 }))}>Start the week again</button></div>;
    const codes = [...v[4], v[5]].sort((a, b) => ((+a * 7) % 11) - ((+b * 7) % 11));
    return (
        <div className="hp-play">
            <div ref={card} key={s.done} className={`hp-ticket ${s.no ? "is-no" : ""}`}><b>{v[0]}</b><span>{DAYS[v[1]]}, {HOURS[v[2]]}</span><span>{v[3]}</span><small>On the therapist’s list: {v[4].join(", ")}</small></div>
            <div className="hp-codes" role="group" aria-label="Choose a billing code">{codes.map((c) => <button key={c} type="button" className={`hp-code ${s.no === c ? "is-no" : ""}`} onClick={() => give(c)}>{c}</button>)}</div>
            <p className="hp-say" role="status">{s.no ? <><b>Not booked.</b> {s.no} is not on the list, so a person is told.</> : s.done === FIRST ? "Three are booked already. This one is yours." : `${s.done} of ${VISITS.length} booked.`}</p>
        </div>
    );
}
const life: Life<S> = { first: { done: FIRST, no: "", tries: 0 }, World, Open, Try, shots: [{ src: "/world/case/hope-home.webp", ph: "/world/case/hp-ph.webp", wide: true, say: "One button, or every day by itself." }, { src: "/world/case/hope-alerts.webp", ph: "/world/case/hp-ph-2.webp", wide: true, say: "What it could not book, and why. Invented names." }] };
export default life;
