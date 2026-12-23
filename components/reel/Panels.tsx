"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight } from "@phosphor-icons/react/ssr";
import { PlayMark } from "@/components/reel/Player";
import { useTheater } from "@/components/reel/Theater";
import type { Film } from "@/lib/films";

type Saver = Navigator & { connection?: { saveData?: boolean } };

/**
 * Films side by side from edge to edge, all moving. On a computer the one that is pointed at opens and the others make room,
 * sliding over each other. On a phone each one fills the screen and the next comes up over it. A press plays the whole film.
 */
export default function Panels({ films, tall = false, label }: { films: Film[]; tall?: boolean; label: string }) {
    const list = useRef<HTMLUListElement>(null), vids = useRef<(HTMLVideoElement | null)[]>([]), hosts = useRef<(HTMLSpanElement | null)[]>([]), theater = useTheater();
    const [open, set] = useState(0), [phone, setPhone] = useState(false), n = films.length;
    useEffect(() => { const q = matchMedia("(max-width: 959.98px)"), on = () => setPhone(q.matches); on(); q.addEventListener("change", on); return () => q.removeEventListener("change", on); }, []);
    const cut = (f: Film) => { const c = phone ? f.phoneCut : undefined; return c ? { loop: `/work/film-${c.file}-loop.mp4`, full: c.full } : { loop: (phone && f.loopPhone) || `/work/film-${f.file}-loop.mp4`, full: (phone && f.fullPhone) || f.full }; };
    useEffect(() => {
        if (matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator as Saver).connection?.saveData) return;
        const items = Array.from(list.current!.children), v = vids.current, on = new Set<number>();
        const near = new IntersectionObserver((l) => { if (!l.some((e) => e.isIntersecting)) return; near.disconnect(); items.forEach((_, i) => { const s = cut(films[i]).loop; if (v[i] && v[i]!.getAttribute("src") !== s) v[i]!.src = s; }); }, { rootMargin: "700px 0px" }); near.observe(list.current!);
        // on a phone only the film on top plays; on a computer all of them do while they are on screen
        const top = new IntersectionObserver((l) => { l.forEach((e) => { const i = items.indexOf(e.target); if (e.isIntersecting) on.add(i); else on.delete(i); }); const last = Math.max(-1, ...Array.from(on)); v.forEach((x, i) => { if (!x) return; if (phone ? i === last : on.has(i)) x.play().catch(() => {}); else x.pause(); }); }, phone ? { rootMargin: "-55% 0px -44% 0px" } : { threshold: 0.12 }); items.forEach((x) => top.observe(x));
        return () => { near.disconnect(); top.disconnect(); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [phone, films]);
    return (
        <ul ref={list} aria-label={label} className={`panels is-${tall ? "tall" : "wide"}`} style={{ ["--n" as string]: n, ["--k" as string]: open } as CSSProperties}>
            {films.map((f, i) => { const c = cut(f); return (
                <li key={f.file} className={`panel${i === open ? " is-open" : ""}${f.phoneCut ? " has-cut" : ""}`} style={{ ["--i" as string]: i, ["--past" as string]: i > open ? 1 : 0, ["--look" as string]: f.look ?? 0.5 } as CSSProperties} onPointerEnter={(e) => { if (e.pointerType === "mouse") set(i); }}>
                    <div className="panel-pic"><picture>{f.phoneCut && <source media="(max-width: 959.98px)" srcSet={`/work/film-${f.phoneCut.file}-poster.jpg`} />}{/* eslint-disable-next-line @next/next/no-img-element */}<img src={`/work/film-${f.file}-poster.jpg`} alt="" loading="lazy" /></picture><video ref={(x) => { vids.current[i] = x; }} muted loop playsInline preload="none" aria-hidden /></div>
                    {c.full && <button type="button" className="group/play" onFocus={() => set(i)} onClick={() => hosts.current[i] && theater(f, hosts.current[i]!, c.loop, c.full!)} aria-label={`Play ${f.name}${f.seconds ? `, ${f.seconds} seconds` : ""}`}><span ref={(x) => { hosts.current[i] = x; }} className="panel-frame" data-prop="1" aria-hidden /></button>}
                    <div className="panel-words"><h3 className="display">{f.name}</h3><div><p>{f.note}</p>{f.href && <Link href={f.href} className="panel-link">{f.hrefLabel} <ArrowUpRight size={18} weight="bold" aria-hidden /></Link>}</div></div>{c.full && <span className="panel-play" aria-hidden><PlayMark seconds={f.seconds} large /></span>}
                </li>); })}
        </ul>
    );
}
