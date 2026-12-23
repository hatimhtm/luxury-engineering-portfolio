"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const v = (o: Record<string, string | number>) => o as CSSProperties, still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** walks through the beats of a toy each time it is pressed: at[i] is when beat i + 1 starts, in ms */
function useBeats(n: number, at: number[]) { const [b, go] = useState(0), key = at.join(); useEffect(() => { if (!n) return; const list = key.split(",").map(Number); if (still()) { go(list.length); return; } go(0); const ids = list.map((ms, i) => setTimeout(() => go(i + 1), ms)); return () => ids.forEach(clearTimeout); }, [n, key]); return b; }

/** a voice: the bars speak, lie down as lines, and become the notes */
const NOTES = [["Sara", "send the new dates by Friday"], ["Omar", "book the meeting room"], ["Everyone", "read the plan before Monday"]];
export function Voice({ n }: { n: number }) {
    const b = useBeats(n, [30, 1650, 2300]);
    return <div className={`toy-voice is-${b}`}>{Array.from({ length: 36 }, (_, i) => { const r = i % 3, k = Math.floor(i / 3), h = 0.24 + 0.76 * Math.abs(Math.sin(i * 1.31) * Math.cos(i * 0.47 + 1)); return <i key={i} style={v({ "--x": `${((i - 17.5) * 0.66).toFixed(2)}em`, "--lx": `${(k * 1.82 - 9.4).toFixed(2)}em`, "--ly": `${(r - 1) * 4.3 + 0.55}em`, "--h": h.toFixed(2), "--d": `${-((i * 137) % 700)}ms`, "--s": `${380 + ((i * 53) % 260)}ms`, "--o": `${(i * 9)}ms` })} />; })}<ul>{NOTES.map(([w, t], i) => <li key={w} style={v({ "--o": `${i * 170}ms` })}><b>{w}</b>{t}</li>)}</ul></div>;
}

/** the post: a letter comes out, is read, and goes to its tray */
const POST = [["Water is coming through my ceiling.", 0], ["Can I paint my balcony?", 1], ["It is happening again.", 2]] as const, TRAY = ["Urgent", "Question", "Not sure"];
export function Letters({ n }: { n: number }) {
    const b = useBeats(n, [40, 1500, 2150]), i = Math.max(0, n - 1) % 3, [t, k] = POST[i], had = Math.max(0, n - (b > 2 ? 0 : 1));
    return <div className={`toy-post is-${b}`} style={v({ "--k": k })}><div className="tp-env"><i /></div><p key={n} className="tp-letter"><span>{t}</span></p><div className="tp-flap" />{TRAY.map((x, j) => { const full = Math.floor(had / 3) + (had % 3 > j ? 1 : 0); return <div key={x} className={`tp-tray${b > 2 && j === k ? " is-hit" : ""}`} style={v({ "--j": j })}>{Array.from({ length: Math.min(3, full) }, (_, q) => <s key={q} style={v({ "--q": q })} />)}<b>{x}</b></div>; })}</div>;
}

/** a lock with eight wheels; the characters are really random, and they never leave the page */
const SET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789#$%&*+?@";
export function Lock({ n }: { n: number }) {
    const [c, put] = useState(() => Array.from("Workshop")), b = useBeats(n, [20, 1250]);
    useEffect(() => { if (!n) return; const pick = () => { const x = new Uint32Array(8); crypto.getRandomValues(x); return Array.from(x, (y) => SET[y % SET.length]); }, end = pick(); if (still()) { put(end); return; } let k = 0; const id = setInterval(() => { k++; const r = pick(); put(end.map((e, i) => (k > 7 + i * 2 ? e : r[i]))); if (k > 22) clearInterval(id); }, 52); return () => clearInterval(id); }, [n]);
    return <div className={`toy-lock is-${b}`}><svg viewBox="0 0 200 150"><path d="M42 150V88a58 58 0 0 1 116 0v62" /></svg><div><p>{c.map((x, i) => <span key={i}>{x}</span>)}</p></div></div>;
}

/** a sentence that sorts itself: its words fly to their places */
const SAID = [[["Water the plants", 0], ["tomorrow", 1], ["for", -1], ["10 minutes", 2]], [["Call the dentist", 0], ["on Friday,", 1], ["about", -1], ["5 minutes", 2]], [["Fix the shelf", 0], ["this weekend,", 1], ["it takes", -1], ["an hour", 2]]] as const, SLOT = ["Task", "When", "How long"];
export function Tasks({ n }: { n: number }) {
    const el = useRef<HTMLDivElement>(null), i = Math.max(0, n - 1) % 3, said = SAID[i], [on, put] = useState(false);
    useEffect(() => { if (!n) return; if (still()) { put(true); return; } put(false); const id = setTimeout(() => put(true), 520); return () => clearTimeout(id); }, [n]);
    useEffect(() => { if (!on || still()) return; const box = el.current!, z = box.getBoundingClientRect().width / box.offsetWidth || 1; box.querySelectorAll<HTMLElement>("[data-to]").forEach((w) => { const k = w.dataset.to!, t = box.querySelector<HTMLElement>(`[data-slot="${k}"]`); if (!t) return; const a = w.getBoundingClientRect(), b = t.getBoundingClientRect(); t.animate([{ transform: `translate(${(a.left - b.left) / z}px, ${(a.top - b.top) / z}px) scale(1.36)`, opacity: 0 }, { opacity: 1, offset: 0.06 }, { transform: "none", opacity: 1 }], { duration: 560, delay: +k * 210, easing: "cubic-bezier(0.32, 0.72, 0, 1)", fill: "backwards" }); /* the label steps aside while its word lands */ t.closest("div")!.querySelector("dt")!.animate([{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }], { duration: 560 + +k * 210, fill: "backwards" }); }); }, [on, n]);
    const put2 = (x: string) => { const y = x.replace(/,$/, "").replace(/^on /, ""); return y[0].toUpperCase() + y.slice(1); };
    return <div ref={el} className={`toy-task${on ? " is-on" : ""}`}><p key={n}>{said.map(([w, k]) => <span key={w} data-to={k < 0 ? undefined : k} style={v({ "--o": `${Math.max(0, k) * 210}ms` })}>{w} </span>)}</p><dl>{SLOT.map((x, k) => <div key={x}><dt>{x}</dt><dd>{on && <b data-slot={k}>{put2(said.find((q) => q[1] === k)![0])}</b>}</dd></div>)}</dl></div>;
}

/** the caller speaks, and the right card comes up */
const CALL = [["How do I know this is real?", "I can send you our references right now."], ["I need to ask my team first.", "Would a one-page summary help you share it?"], ["We already use someone else.", "What would you change about them?"]];
export function Cards({ n }: { n: number }) {
    const b = useBeats(n, [30, 900]), i = Math.max(0, n - 1) % 3; return <div className={`toy-card is-${b}`}><p key={n} className="tc-say">{CALL[i][0]}</p>{[-2, -1, 1, 2].map((k) => <s key={k} style={v({ "--k": k })} />)}<p key={`a${n}`} className="tc-card"><small>Say this</small>{CALL[i][1]}</p></div>;
}

/** the plug comes out, and the lesson goes on */
const STEPS = ["Warm-up", "Vocabulary", "Grammar", "Speaking", "Wrap-up"];
export function Lesson({ n }: { n: number }) {
    const out = n % 2 === 1, done = n ? ((n - 1) % 5) + 1 : 0;
    return <div className={`toy-plug${out ? " is-out" : ""}`}><ol>{STEPS.map((x, i) => <li key={x} className={i < done ? "is-done" : ""}><svg viewBox="0 0 24 24"><path d="M5 12.6 10 17.4 19.4 7" /></svg>{x}</li>)}</ol><div className="tg-plug"><i /><i /><svg viewBox="0 0 200 90"><path d="M8 0C8 52 40 66 200 62" /></svg></div><div className="tg-wall"><i /><i /></div><p key={String(out)}>{out ? "No internet" : "Internet"}</p></div>;
}

/** one needle for each project */
const JOBS = [["Shop website", 72, "14,200"], ["Phone app", 45, "31,500"], ["Spring film", 90, "2,800"]] as const;
export function Dial({ n }: { n: number }) {
    const i = Math.max(0, n - 1) % 3, [name, p, left] = JOBS[i], to = n ? p : 0, [x, put] = useState(0), at = useRef(0);
    useEffect(() => { if (still()) { put(to); return; } let raf = 0, t0 = 0; const from = at.current; const run = (t: number) => { t0 ||= t; const k = Math.min(1, (t - t0) / 900), e = 1 - (1 - k) ** 4; at.current = from + (to - from) * e; put(Math.round(at.current)); if (k < 1) raf = requestAnimationFrame(run); }; raf = requestAnimationFrame(run); return () => cancelAnimationFrame(raf); }, [to]);
    return <div className="toy-dial" style={v({ "--v": to / 100 })}><svg viewBox="0 0 300 172"><path d="M24 156a126 126 0 0 1 252 0" /><path d="M24 156a126 126 0 0 1 252 0" pathLength={100} />{Array.from({ length: 11 }, (_, k) => <line key={k} x1="150" x2="150" y1="54" y2="64" transform={`rotate(${k * 18 - 90} 150 156)`} />)}<g><path d="M145 156 149 46h2l4 110z" /><circle cx="150" cy="156" r="13" /></g></svg><b>{x}%</b><p key={i}>{name}<small>${left} left</small></p></div>;
}

/** four languages on four sides */
const SAY = [["Hello", "en"], ["Bonjour", "fr"], ["مرحبا", "ar"], ["你好", "zh"]];
export function Cube({ n }: { n: number }) { return <div className="toy-cube" style={v({ "--n": n })}><div>{SAY.map(([x, l], i) => <b key={l} lang={l} style={v({ "--i": i })}>{x}</b>)}<i /><i /></div></div>; }

/** a small drawing of each tool, for the board */
const D: Record<string, ReactNode> = {
    voice: <><rect x="36" y="8" width="28" height="50" rx="14" fill="#ff8f6d" /><path d="M24 44a26 26 0 0 0 52 0M50 70v20M34 91h32" fill="none" stroke="#2a211b" strokeWidth="7" strokeLinecap="round" /></>,
    letters: <><rect x="8" y="22" width="84" height="58" rx="8" fill="#fffaf0" /><path d="M10 27 50 57 90 27" fill="none" stroke="#1f4d3f" strokeWidth="6" strokeLinejoin="round" /><circle cx="80" cy="24" r="12" fill="#e4472f" /></>,
    lock: <><path d="M28 48V32a22 22 0 0 1 44 0v16" fill="none" stroke="#8b929c" strokeWidth="9" /><rect x="15" y="44" width="70" height="48" rx="11" fill="#ffc93c" /><circle cx="50" cy="64" r="7" fill="#2a211b" /><path d="M50 66v12" stroke="#2a211b" strokeWidth="6" strokeLinecap="round" /></>,
    tasks: <><rect x="14" y="12" width="72" height="78" rx="12" fill="#7a4bd6" /><path d="M27 34l6 6 11-12M27 60l6 6 11-12" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /><path d="M54 36h20M54 62h20" stroke="#fff" strokeWidth="6" strokeLinecap="round" /></>,
    calls: <><path d="M16 26c0-9 9-13 15-10l10 5c4 2 4 7 2 11l-5 9c5 10 12 16 21 21l9-5c4-2 9-2 11 2l5 10c3 6-1 15-10 15C42 84 16 58 16 26z" fill="#2f6bff" /></>,
    lessons: <><path d="M50 24C38 14 22 14 10 18v62c12-4 28-4 40 6 12-10 28-10 40-6V18c-12-4-28-4-40 6z" fill="#ff7ea2" /><path d="M50 24v62" stroke="#2a211b" strokeWidth="5" /></>,
    numbers: <><path d="M10 74a40 40 0 0 1 80 0z" fill="#2a211b" /><path d="M50 72 68 44" stroke="#d7ec6a" strokeWidth="7" strokeLinecap="round" /><circle cx="50" cy="72" r="8" fill="#d7ec6a" /></>,
    languages: <><path d="M50 8 88 28v42L50 92 12 70V28z" fill="#d9432f" /><path d="M12 28 50 49 88 28M50 49v43" fill="none" stroke="#fff" strokeWidth="5" strokeLinejoin="round" /></>,
};
export const Glyph = ({ id }: { id: string }) => <svg viewBox="0 0 100 100" aria-hidden>{D[id]}</svg>;
