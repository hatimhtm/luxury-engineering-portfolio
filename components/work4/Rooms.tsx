"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { roomOf } from "@/components/case/sizes";
import { useRef, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, Check } from "@phosphor-icons/react";
import { APPS, droid, screenOf } from "@/lib/apps";
import PhoneFront from "@/components/world/PhoneFront";
import { clamp } from "@/components/world/story";
import { useScrub } from "@/components/world/useScrub";
import { hrefOf } from "./Fleet";

type Room = { id: string; of: 12 | 7 | 6 | 5; line: string; /** size of the name: on a computer, on a phone */ fs: string; fsm: string; pw: string; px?: string; tip?: string; g?: [string, string]; ink?: "light" | "dark"; title?: string; behind?: ReactNode; before?: ReactNode };
const v = (o: Record<string, string | number>) => o as CSSProperties;
const STARS = [[8, 30], [19, 14], [31, 27], [43, 11], [58, 24], [70, 9], [84, 22], [94, 12]] as const;

/** the best twelve: what stands behind the device, and what passes in front of it */
const ROOMS: Room[] = [
    { id: "gopilates", of: 7, line: "Pilates at home, for a studio in France.", fs: "clamp(6rem, 10.2vw, 9.6rem)", fsm: "17.5vw", pw: "min(21rem, 23vw)", ink: "dark",
        behind: <><i className="leaf-shade" /></>, before: <><i className="move-card" style={v({ "--at": "0% 0%", "--fly": 190, "--drift": 90, "--tip": "-6deg", left: "7%", top: "42%" })} /><i className="move-card" style={v({ "--at": "100% 50%", "--fly": -190, "--drift": 150, "--tip": "5deg", right: "7%", top: "33%" })} /></> },
    { id: "sunz", of: 5, line: "Reads today's sun and says how long to stay out.", fs: "clamp(6rem, 11vw, 10.4rem)", fsm: "27vw", pw: "min(19rem, 21vw)", behind: <><i className="dusk" /><i className="sun" /></> },
    { id: "practicesync", of: 12, line: "A clinic's visits become booked appointments, without anyone typing them.", fs: "clamp(6rem, 11vw, 10.6rem)", fsm: "11.2vw", pw: "min(58rem, 62vw)",
        before: <>{[["09:00", "5.6%", "36%", -4], ["10:30", "2.6%", "50%", 2], ["11:15", "5%", "64%", -2]].map(([h, x, y, r], i) => <span key={h} className="visit" style={v({ "--i": i, "--tip": `${r}deg`, left: x as string, top: y as string })}><b><Check size={15} weight="bold" /></b>{h}, booked</span>)}</> },
    { id: "estelle", of: 5, line: "Words written for you alone, and a sky made of your answers.", fs: "clamp(6rem, 10.6vw, 10rem)", fsm: "24vw", pw: "min(19rem, 21vw)",
        behind: <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="hint star-line">{STARS.slice(1).map((q, i) => <line key={i} x1={STARS[i][0]} y1={STARS[i][1]} x2={q[0]} y2={q[1]} vectorEffect="non-scaling-stroke" style={v({ "--i": i })} />)}</svg>,
        before: <span className="hint twinkle">{STARS.map(([x, y], i) => <i key={i} style={{ position: "absolute", left: `${x}%`, top: `calc(var(--sky) + ${y} * var(--skyh) / 40)`, width: 9, height: 9, marginLeft: -4, borderRadius: 9, background: "radial-gradient(closest-side,#fff,#ffe9b0 50%,transparent)", animation: "twinkle 3.4s ease-in-out infinite", animationDelay: `${i * -0.7}s` }} />)}</span> },
    { id: "tubig", of: 7, line: "Drink a glass, and the water lifts the cat.", fs: "clamp(7rem, 13vw, 12rem)", fsm: "27vw", pw: "min(21rem, 23vw)", ink: "dark",
        before: <div className="pool"><img src="/world/cookie-neutral.svg" alt="" className="pool-cat" /><svg viewBox="0 0 2400 34" preserveAspectRatio="none"><path fill="#1492f0" d={`M0 34${Array.from({ length: 49 }, (_, i) => `L${i * 50} ${(15 + 10 * Math.sin((i / 24) * Math.PI * 2 * 3)).toFixed(1)}`).join("")}L2400 34Z`} /></svg><i /></div> },
    { id: "cloudpavilion", of: 12, line: "Private journeys through Jiangxi, in four languages.", fs: "clamp(5rem, 10.6vw, 10.6rem)", fsm: "13.2vw", pw: "min(20rem, 22vw)", px: "24vw", ink: "light", behind: <div className="hill-photo"><img src="/world/peak.webp" alt="" loading="lazy" /></div> },
    { id: "lumi", of: 6, line: "Two people choose. When both like the same film, the lights go down.", fs: "clamp(7rem, 13vw, 12rem)", fsm: "29vw", pw: "min(20rem, 22vw)", behind: <><i className="beam is-l" /><i className="beam is-r" /></> },
    { id: "nightmarket", of: 6, title: "Night Market", line: "Light the first stall, then the whole street.", fs: "clamp(3.6rem, 6.3vw, 6rem)", fsm: "13vw", pw: "min(20rem, 22vw)",
        behind: <svg viewBox="0 0 600 170" className="hint bulbs" style={{ height: "auto", width: "100%", top: "20%" }}><path d="M-10 10Q150 130 300 60T610 10" fill="none" stroke="#6c5c9c" strokeWidth="2" />{Array.from({ length: 17 }, (_, i) => { const t = i / 16, a = t < 0.5, u = a ? t * 2 : t * 2 - 1, P = a ? [[-10, 10], [150, 130], [300, 60]] : [[300, 60], [450, -10], [610, 10]], q = (k: number) => (1 - u) ** 2 * P[0][k] + 2 * u * (1 - u) * P[1][k] + u * u * P[2][k]; return <g key={i} style={v({ "--i": i })}><circle cx={q(0)} cy={q(1) + 9} r="17" fill={["#ffcf5c", "#ff7ab8", "#6ff0d0"][i % 3]} style={{ filter: "blur(7px)" }} opacity=".5" /><circle cx={q(0)} cy={q(1) + 9} r="5.500" fill={["#ffe6a6", "#ffc0de", "#c2ffee"][i % 3]} /></g>; })}</svg> },
    { id: "cloneos", of: 12, line: "One picture goes in, a whole family of pictures comes out.", fs: "clamp(7rem, 15vw, 15rem)", fsm: "18.4vw", pw: "min(66rem, 68vw)",
        before: <>{[-1.5, -0.5, 0.5, 1.5].map((n, i) => <i key={n} className="slide" style={v({ "--n": n * 1, "--at": `${((400 + i * 391.5) / (2000 - 367)) * 100}% ${(588 / (1250 - 488)) * 100}%` })} />)}</> },
    { id: "vivi", of: 7, g: ["#8f1429", "#57081a"], ink: "light", line: "Knows how far the battery still goes, alone or with someone on the back.", fs: "clamp(7rem, 13vw, 12rem)", fsm: "32vw", pw: "min(19rem, 21vw)", px: "min(12.5rem, 13.6vw)", before: <img src="/world/ride/scooter-cut.webp" alt="" className="scoot" loading="lazy" /> },
    { id: "notaparfum", of: 5, line: "Pick a scent, and the order is a WhatsApp message.", fs: "clamp(3.4rem, 5.5vw, 5.3rem)", fsm: "14vw", pw: "min(18.5rem, 20.5vw)", behind: <>{([["top", 9, 0.72, 12], ["heart", 5, 1, 30], ["base", 1, 1.3, 46]] as const).map(([n, up, sz, a]) => <i key={n} className="note-ring not-italic" style={v({ "--up": up, "--sz": sz, "--lx": `${50 + 50 * Math.cos((a * Math.PI) / 180)}%`, "--ly": `${50 - 50 * Math.sin((a * Math.PI) / 180)}%` })}><span>{n}</span></i>)}</> },
    { id: "mcallister", of: 12, title: "McAllister", line: "A painter's gallery, where every work is seen large.", fs: "clamp(6rem, 12.6vw, 12.4rem)", fsm: "17.6vw", pw: "min(20rem, 22vw)",
        behind: <><i className="lamp" />{[["the-muse", "7%", "34%", "24%", 70], ["red-bridge", "auto", "38%", "26%", -60]].map(([n, l, t, wd, d]) => <img key={n} src={`/world/art-${n}.webp`} alt="" loading="lazy" className="hang" style={v({ "--drift": d, left: l, right: l === "auto" ? "7%" : "auto", top: t, width: wd })} />)}</> },
];

export default function Rooms() {
    const box = useRef<HTMLDivElement>(null), rooms = useRef<(HTMLAnchorElement | null)[]>([]), last = useRef<string[]>([]);
    useScrub(box, 6, (e, { w, h, calm }) => {
        const boxTop = h - e * h, stack = w < 960, first = rooms.current[0]!, each = first.offsetHeight + (stack ? parseFloat(getComputedStyle(first).marginBottom) : 0), pad = stack ? parseFloat(getComputedStyle(box.current!).paddingTop) : 0;
        rooms.current.forEach((r, i) => {
            if (!r) return; const tall = r.offsetHeight, top = boxTop + (stack ? pad + i * each : r.offsetTop); if (!stack && !calm && (top > h * 1.3 || top + tall < -h * 0.4)) return; if (stack && !calm && top > h * 1.3 && last.current[i] === undefined) return;
            const k = calm ? 1 : 1 - (1 - clamp((h - top) / (h * (stack ? 0.86 : 0.92)))) ** 2, t = calm ? 0.5 : clamp((h - top) / (h + tall)), under = stack && !calm && i < rooms.current.length - 1 ? clamp((90 - top) / each) : 0, key = `${k.toFixed(3)}${t.toFixed(3)}${under.toFixed(3)}`;
            if (last.current[i] === key) return; last.current[i] = key;
            r.style.setProperty("--k", k.toFixed(4)); r.style.setProperty("--t", t.toFixed(4)); r.style.setProperty("--arc", (1 - (2 * t - 1) ** 2).toFixed(4)); if (stack) { r.style.setProperty("--under", under.toFixed(3)); r.style.visibility = under >= 1 ? "hidden" : ""; } // the next card covers it whole: nothing to draw, nothing to peek out
        });
    });
    return (
        <div ref={box} className="rooms">
            {ROOMS.map((o, i) => {
                const a = APPS.find((x) => x.id === o.id)!, g = o.g ?? a.ground;
                return (
                    <Link key={o.id} href={hrefOf(a)} ref={(l) => { rooms.current[i] = l; }} className={`room of-${o.of} is-${o.ink ?? a.ink}`} style={v({ "--g1": g[0], "--g2": g[1], "--fs": o.fs, "--fsm": o.fsm, "--pw": o.pw, "--px": o.px ?? "0px" })} aria-label={`${a.name}. ${o.line}`}
                        onPointerMove={o.id === "mcallister" ? (e) => { const b = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--lx", `${(((e.clientX - b.left) / b.width) * 100).toFixed(1)}%`); e.currentTarget.style.setProperty("--ly", `${(((e.clientY - b.top) / b.height) * 100).toFixed(1)}%`); } : undefined}>
                        <div className="room-in">
                            <div className="room-ground" data-picture>{o.behind}<h2 className={`room-name display ${o.id === "gopilates" ? "breath" : ""}`}><span data-travel="name">{o.title ?? a.name}</span></h2></div>
                            <div className="room-front">
                                {a.kind === "phone" ? <div className="room-phone" data-travel="device"><div className="room-lift"><PhoneFront droid={droid(a)}><img src={o.id === "gopilates" ? "/world/go-2.webp" : screenOf(o.id)} alt="" width={402} height={874} style={{ width: 402, height: 874 }} loading="lazy" /></PhoneFront></div></div>
                                    : <div className="room-lift hint" data-travel="device"><div className="room-window"><img src={`/world/open/${o.id}.webp`} alt="" {...roomOf(`/world/open/${o.id}.webp`)} style={{ width: "100%", height: "auto" }} loading="lazy" /></div></div>}
                                {o.before}
                            </div>
                            <div className="room-words"><p><small>{a.made}</small>{o.line}</p><span className="room-go"><ArrowRight size={24} /></span></div>
                        </div>
                    </Link>
                );
            })}
        </div>
    );
}
