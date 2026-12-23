"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "@phosphor-icons/react/ssr";
import { useTone } from "@/components/world/useTone";
import { BOOK_CALL } from "@/lib/site";

const HOME = "Asia/Manila", SKY: [number, string, string, boolean][] = [[0, "#0e1433", "#1b2354", true], [4.6, "#141b45", "#3a2f6e", true], [6.2, "#ff9f7c", "#ffd6a0", false], [8, "#8fd2ff", "#d8f0ff", false], [16, "#7cc6ff", "#cfeaff", false], [18.2, "#ff7d57", "#ffc27a", false], [19.6, "#2a2a66", "#7a3f78", true], [21.5, "#0e1433", "#1b2354", true], [24, "#0e1433", "#1b2354", true]];
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mix = (a: string, b: string, t: number) => `rgb(${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t)).join()})`;
/** minutes this place is ahead of world time, today */
const ahead = (z: string, d: Date) => { const f = new Intl.DateTimeFormat("en-US", { timeZone: z, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(d), n = (t: string) => +f.find((p) => p.type === t)!.value; return Math.round((Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute")) - Math.floor(d.getTime() / 60000) * 60000) / 60000); };
const clock = (m: number) => { const t = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };

const PART = (h: number) => (h < 5 ? "night" : h < 12 ? "morning" : h < 17 ? "afternoon" : h < 22 ? "evening" : "night");

/** Your day and mine: drag the sun across your day and see what time it is on my side, and whether I am live. */
export default function Clock() {
    const [m, set] = useState(570), [zone, put] = useState({ name: "Paris", off: 420 }), touched = useRef(false), root = useRef<HTMLElement>(null);
    useEffect(() => { const now = new Date(); let z = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Paris"; if (ahead(z, now) === ahead(HOME, now)) z = "Europe/Paris"; put({ name: z.split("/").pop()!.replace(/_/g, " "), off: ahead(HOME, now) - ahead(z, now) }); if (!touched.current) set(Math.round((((Math.floor(now.getTime() / 60000) + ahead(z, now)) % 1440) + 1440) % 1440)); }, []);
    const h = m / 60, i = Math.max(0, SKY.findIndex((s) => s[0] > h) - 1), a = SKY[i], b = SKY[i + 1], t = (h - a[0]) / (b[0] - a[0]), mine = m + zone.off, my = (((mine % 1440) + 1440) % 1440) / 60, live = my >= 15 && my < 19, night = t < 0.5 ? a[3] : b[3], day = Math.floor(mine / 1440), p = m / 1440, from = (((900 - zone.off) % 1440) + 1440) % 1440;
    const ask = useTone(root, "clock", () => (night ? "dark" : "light")); useEffect(() => ask.current(), [night, ask]);
    return (
        <section ref={root} className={`clock${night ? " is-night" : ""}`} aria-labelledby="clock-title" style={{ background: `linear-gradient(${mix(a[1], b[1], t)}, ${mix(a[2], b[2], t)})` }}>
            <div className="clock-in">
                <h2 id="clock-title" className="display">{PART(h) === PART(my) ? <>It&rsquo;s {PART(h)}<br />for both of us.</> : <>Your {PART(h)}<br />is my {PART(my)}.</>}</h2>
                <div className="clock-two"><p><b className="display">{clock(m)}</b><span>{zone.name}, you</span></p><p><b className="display">{clock(mine)}</b><span>Manila, me{day === 1 ? ", tomorrow" : day === -1 ? ", yesterday" : ""}</span></p></div>
                <p className={`clock-say${live ? " is-live" : ""}`}>{live ? <>I&rsquo;m live right then. <a href={BOOK_CALL} target="_blank" rel="noopener noreferrer">Book a call <ArrowUpRight size={18} weight="bold" aria-hidden /></a></> : my >= 23 || my < 7 ? "I'm asleep then. Leave a note and you have an answer the same day." : "I'm building then. Leave a note and you have an answer the same day."}</p>
            </div>
            <div className="clock-sky" style={{ ["--p" as string]: p }}><div className="clock-stars" aria-hidden /><div className="clock-arc" aria-hidden>{[0, 6, 12, 18, 24].map((x) => <i key={x} style={{ left: `${(x / 24) * 100}%` }}>{x === 24 ? "" : clock(x * 60)}</i>)}<div>{[from, from - 1440].map((x) => <em key={x < 0 ? "b" : "a"} style={{ ["--a" as string]: x / 1440 }} />)}</div>{!live && <u style={{ ["--a" as string]: Math.min(from, 1240) / 1440 }}>I&rsquo;m live</u>}</div><p className="clock-hint" aria-hidden>Drag the {night ? "moon" : "sun"}</p><div className="clock-sun" aria-hidden><span /></div>
                <input type="range" min={0} max={1435} step={5} value={Math.min(1435, m)} onChange={(e) => { touched.current = true; set(+e.target.value); }} aria-label="The time where you are" aria-valuetext={`${clock(m)} where you are, ${clock(mine)} in Manila`} />
            </div>
        </section>
    );
}
