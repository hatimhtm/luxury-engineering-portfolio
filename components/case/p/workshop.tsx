"use client";

import { useEffect, useRef, useState, type ComponentType, type CSSProperties } from "react";
import { ArrowUpRight } from "@phosphor-icons/react";
import type { Life, Set, Tick } from "../kit";
import { Cards, Cube, Dial, Glyph, Lesson, Letters, Lock, Tasks, Voice } from "./toys";

const v = (o: Record<string, string | number>) => o as CSSProperties;
type S = { go: string };
type Tool = { id: string; g: string; word: string; name: string; line: string; tap: string; bg: string; ink: string; Toy: ComponentType<{ n: number }>; link: [string, string] };
const TOOLS: Tool[] = [
    { id: "echoscribe", g: "voice", word: "Voice", name: "EchoScribe", line: "Turns a recorded meeting into a summary, with what each person promised to do.", tap: "Play the meeting", bg: "#ff9b7d", ink: "#2b1009", Toy: Voice, link: ["See the code", "https://github.com/hatimhtm/EchoScribe"] },
    { id: "strata", g: "letters", word: "Letters", name: "Strata Triage", line: "Reads each letter to a building manager and sorts it. When it is not sure, a person decides.", tap: "Open a letter", bg: "#1f4d3f", ink: "#f6f0df", Toy: Letters, link: ["Open the site", "https://hatimhtm.github.io/strata-enquiry-triage/"] },
    { id: "fortress", g: "lock", word: "Lock", name: "Fortress", line: "Makes strong passwords, and checks whether one has already leaked.", tap: "Turn the wheels", bg: "#262a33", ink: "#f4f1e8", Toy: Lock, link: ["See the code", "https://github.com/hatimhtm/Fortress"] },
    { id: "together", g: "tasks", word: "Tasks", name: "Together Tasks", line: "A task list for two people. You say it in one sentence, and it sorts itself.", tap: "Say a task", bg: "#6c3fcb", ink: "#fbf8ff", Toy: Tasks, link: ["See the code", "https://github.com/hatimhtm/together-tasks"] },
    { id: "scriptdeck", g: "calls", word: "Calls", name: "ScriptDeck", line: "Walks you through a phone call, with a ready answer for each question.", tap: "Take the call", bg: "#1d55ea", ink: "#ffffff", Toy: Cards, link: ["Open the site", "https://hatimhtm.github.io/ScriptDeck/"] },
    { id: "lessonforge", g: "lessons", word: "Lessons", name: "LessonForge", line: "Prepares and keeps a language teacher’s lessons, even with no internet.", tap: "Pull the plug", bg: "#ffc2d1", ink: "#3a0f1f", Toy: Lesson, link: ["Open the site", "https://hatimhtm.github.io/LessonForge/"] },
    { id: "rudratek", g: "numbers", word: "Numbers", name: "Rudratek", line: "Shows a team’s projects, progress and money on one clear page.", tap: "Next project", bg: "#d7ec6a", ink: "#1d230a", Toy: Dial, link: ["Open the site", "https://hatimhtm.github.io/rudratek-dashboard/"] },
    { id: "cgslanguage", g: "languages", word: "Languages", name: "CGS Language Services", line: "A translation service’s website in four languages, for students applying to China.", tap: "Turn the cube", bg: "#c43523", ink: "#fff6ee", Toy: Cube, link: ["Open the site", "https://cgs-language-services.vercel.app"] },
];

function World({ }: { s: S; tick: Tick }) { return <div className="ws-room" />; }

/** the shutter rolls up as the page goes, and it rattles when it is pressed */
function Open({ tick }: { s: S; set: Set<S>; tick: Tick }) {
    const root = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const el = root.current!, page = el.closest<HTMLElement>(".case")!, sh = el.querySelector<HTMLElement>(".ws-shut")!, held = el.closest<HTMLElement>(".case-held")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches; let y = 0, was = -1;
        const prev = tick.current; tick.current = (p, a, q, f) => { prev?.(p, a, q, f); const k = calm ? (a > 0.5 ? 1 : 0) : Math.min(1, a / 0.9), e = k * k * (3 - 2 * k); if (e === was) return; const d = calm ? 0 : Math.sin(e * 74) * Math.min(1, Math.abs(e - Math.max(0, was)) * 40) * 0.22; was = e; y = e * 106; sh.style.transform = `translate3d(0, ${(-y).toFixed(2)}%, 0) rotate(${d.toFixed(3)}deg)`; sh.style.visibility = e >= 1 ? "hidden" : ""; el.style.setProperty("--up", e.toFixed(3)); page.dataset.ink = e > 0.93 ? "dark" : "light"; };
        const tap = (ev: PointerEvent) => { if (calm || y > 40 || (ev.target as Element).closest("a,button")) return; sh.animate([0, -5, 3, -2, 1, 0].map((d) => ({ transform: `translate3d(0, calc(${-y}% + ${d}px), 0)` })), { duration: 340, easing: "ease-out" }); }; held.addEventListener("pointerdown", tap); return () => { tick.current = prev; held.removeEventListener("pointerdown", tap); };
    }, [tick]);
    const jump = (id: string) => { const t = document.getElementById(id); if (!t) return; let at = 0; for (let e: HTMLElement | null = t; e; e = e.offsetParent as HTMLElement | null) at += e.offsetTop; const bar = innerWidth < 960 ? 86 : 96; /* whole, and clear of the menu */ window.scrollTo({ top: at - Math.max(bar, (bar + innerHeight - t.offsetHeight) / 2), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
    return <div ref={root} className="ws-front"><div className="ws-board">{TOOLS.map((t, i) => <button key={t.id} type="button" style={v({ "--i": i })} onClick={() => jump(t.id)} aria-label={`Go to ${t.name}`}><i /><Glyph id={t.g} /><b>{t.word}</b></button>)}</div><div className="ws-shut" aria-hidden><p className="display"><span>The </span><span>workshop</span></p><i /></div><div className="ws-drum" aria-hidden /></div>;
}

function Tile({ t, i }: { t: Tool; i: number }) {
    const el = useRef<HTMLElement>(null), [n, run] = useState(0);
    useEffect(() => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); run((x) => x || 1); } }, { threshold: 0.7 }); io.observe(el.current!); return () => io.disconnect(); }, []);
    return <section ref={el} id={t.id} className={`ws-tile is-${t.g}`} data-k style={v({ "--bg": t.bg, "--ink": t.ink, "--side": i % 2 ? 1 : -1 })}><button type="button" className="ws-press" onClick={() => run((x) => x + 1)}><span className="ws-toy" aria-hidden><t.Toy n={n} /></span><span className="ws-tap">{t.tap}</span></button><div className="ws-words"><h2 className="display">{t.name}</h2><p>{t.line}</p><a href={t.link[1]} target="_blank" rel="noopener noreferrer">{t.link[0]}<ArrowUpRight size={19} weight="bold" /></a></div></section>;
}
const Body = () => <div className="ws-tiles">{TOOLS.map((t, i) => <Tile key={t.id} t={t} i={i} />)}</div>;
const life: Life<S> = { first: { go: "" }, World, Open, Body };
export default life;
