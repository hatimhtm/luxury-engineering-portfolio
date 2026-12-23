"use client";

import Link from "next/link";
import { ratioOf, roomOf } from "./sizes";
import { nameOf, nearOf, wideOf } from "./next";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight } from "@phosphor-icons/react";
import { APPS, droid, screenOf } from "@/lib/apps";
import type { Case as Text } from "@/lib/cases";
import { BOOK_CALL } from "@/lib/site";
import PhoneFront from "@/components/world/PhoneFront";
import { over } from "@/components/world/over";
import { clamp } from "@/components/world/story";
import { useScrub, type Frame } from "@/components/world/useScrub";
import { iconAt } from "@/components/work4/Fleet";
import { fitted, knobs, measured, type Life } from "./kit";

const v = (o: Record<string, string | number>) => o as CSSProperties;
/** words that light up one after the other as they rise through the window */
const Say = ({ text }: { text: string }) => { const w = text.split(" "); return <p className="case-say" data-k aria-label={text}>{w.map((x, i) => <span key={i} aria-hidden style={v({ "--i": (i / w.length).toFixed(3) })}>{x}</span>).flatMap((e, i) => (i ? [" ", e] : [e]))}</p>; };

/** A project page. The skeleton is the same everywhere, so nobody gets lost: the name, the thing to try, the story, the next one. Everything seen and felt comes from the project's own Life. */
export default function Case<S>({ text, next, life }: { text: Text; next: Text; life: Life<S> }) {
    const root = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), world = useRef<HTMLDivElement>(null), front = useRef<HTMLDivElement>(null), /** the sizes the scroll needs, read when the page changes shape and never while it moves */ box = useRef({ H: 1, st: 1, top: 0, sheet: 0 }), tick = useRef<((p: number, a: number, q: number, f: Frame) => void) | null>(null);
    const [s, setS] = useState<S>(life.first), set = useCallback((f: (s: S) => S) => setS(f), []), last = useRef(""), floor = useRef(1), sheet = useRef<HTMLAnchorElement>(null), /** with less motion the opening does not travel: it is there, then what can be tried is there */ calm = useRef(false);
    const marks = useRef<{ el: HTMLElement; top: number; tall: number; was: string }[]>([]);
    const a = APPS.find((x) => x.id === text.app)!, n = APPS.find((x) => x.id === next.app)!, g = text.ground ?? a.ground, ng = next.ground ?? n.ground;
    const nn = nameOf(next.title ?? n.name), near = nearOf(n.id);
    const ink = text.ink ?? a.ink, nink = next.ink ?? n.ink, bar = (i: string) => (i === "light" ? "dark" as const : "light" as const);
    useEffect(() => { calm.current = matchMedia("(prefers-reduced-motion: reduce)").matches; return () => { last.current = ""; over("case", ""); }; }, []);
    useEffect(() => knobs(root.current!), []);
    useEffect(() => {
        const el = root.current!, tray = el.querySelector<HTMLElement>(".case-try"), find = () => { fitted(tray, window.innerWidth < 960); const y = window.scrollY; floor.current = parseFloat(getComputedStyle(el).getPropertyValue("--floor")) || 1; box.current = { H: el.offsetHeight, st: stage.current!.offsetHeight, top: el.offsetTop, sheet: sheet.current!.offsetHeight }; measured(el, box.current.H - box.current.st); marks.current = Array.from(el.querySelectorAll<HTMLElement>("[data-k]")).map((m) => { const r = m.getBoundingClientRect(); return { el: m, top: r.top + y, tall: r.height, was: "" }; }); };
        find(); const ro = new ResizeObserver(find); ro.observe(el); if (tray) ro.observe(tray); window.addEventListener("resize", find); document.fonts?.ready.then(find); /* a picture that arrives late moves its caption without changing the size of the page */ el.addEventListener("load", find, true); return () => { ro.disconnect(); window.removeEventListener("resize", find); el.removeEventListener("load", find, true); };
    }, []);
    // a button can be seen before its scene has quite arrived: pressing it brings the page there, then plays
    const here = useRef(0);
    useEffect(() => {
        const st = stage.current!; let raf = 0, own = false;
        const press = (e: MouseEvent) => {
            const b = (e.target as Element).closest<HTMLButtonElement>("button"); if (!b || own || calm.current || here.current >= 0.985 || here.current < 0.5) return;
            e.stopPropagation(); e.preventDefault(); window.scrollTo({ top: box.current.top + window.innerHeight * 0.85 + 4, behavior: "smooth" }); const from = performance.now(); cancelAnimationFrame(raf);
            const wait = () => { if (here.current < 0.999 && performance.now() - from < 1100) { raf = requestAnimationFrame(wait); return; } own = true; b.click(); own = false; }; raf = requestAnimationFrame(wait);
        };
        st.addEventListener("click", press, true); return () => { cancelAnimationFrame(raf); st.removeEventListener("click", press, true); };
    }, []);
    useScrub(root, 1, (e, f) => {
        const { h } = f, y = Math.max(0, (e - 1) * h), { H, st } = box.current, at = calm.current ? (y > h * 0.4 ? 1 : 0) : clamp(y / (h * 0.85)), p = clamp(y / Math.max(1, H - h)), q = clamp((y - st + h) / Math.max(1, H - st)), key = `${at.toFixed(4)}${p.toFixed(4)}|${f.w}x${h}`;
        here.current = at; if (key !== last.current) { last.current = key;
            // only the parts that follow the scroll are told, each only what it uses: a value set on the whole page makes the browser restyle all of it, every frame
            const A = at.toFixed(4), Q = q.toFixed(4), z = stage.current!.style; z.setProperty("--a", A); z.setProperty("--q", Math.min(q, 0.3).toFixed(4)); for (const o of [world.current, front.current]) if (o) { o.style.setProperty("--a", A); o.style.setProperty("--p", p.toFixed(4)); o.style.setProperty("--q", Q); }
            tick.current?.(p, at, q, f); const on = at > 0.55; if (on !== ("try" in root.current!.dataset)) { if (on) root.current!.dataset.try = ""; else delete root.current!.dataset.try; } }
        // the menu takes the light of what is under it: this page, then the sheet of the next one
        const under = box.current.top + H - y - box.current.sheet; over("case", H - y < 40 ? "" : under < 44 ? bar(nink) : bar(root.current!.dataset.ink ?? ink));
        for (const m of marks.current) {
            const top = m.top - y; if (top > h * 1.2 && m.was) continue; if (top + m.tall < -h * 0.3 && m.was) continue;
            const k = clamp((h * 0.96 - top) / (h * 0.62)), t = clamp((h - top) / (h + m.tall)), u = clamp(((f.tall ? 92 : 108) - top) / m.tall), w = floor.current < 1 ? clamp((h * floor.current - top) / m.tall, 0, 1.4) : 1.4, was = k.toFixed(3) + t.toFixed(3) + u.toFixed(3) + w.toFixed(3); if (was === m.was) continue; m.was = was; m.el.style.setProperty("--k", k.toFixed(4)); m.el.style.setProperty("--t", t.toFixed(4)); m.el.style.setProperty("--u", u.toFixed(4)); if (floor.current < 1) m.el.style.setProperty("--w", w.toFixed(4));
        }
    }, true);
    const { World, Screen, Open, Front, Try } = life;
    return (
        <article ref={root} className={`case case-${text.slug} is-${ink}`} style={v({ "--g1": g[0], "--g2": g[1], "--fs": text.fs, "--fsm": text.fsm })}>
            <div ref={world} className="case-world" data-lead aria-hidden><World s={s} tick={tick} /></div>
            {Front && <div ref={front} className="case-front" aria-hidden={!life.frontLive}><Front s={s} set={set} tick={tick} /></div>}
            <div ref={stage} className="case-stage">
                <div className="case-held">
                    <h1 className="case-name display"><span data-travel="name">{text.title ?? a.name}</span></h1>
                    {Open ? <div className="case-open"><Open s={s} set={set} tick={tick} /></div> : <div className="case-device" data-travel="device">{a.kind === "phone" ? <PhoneFront droid={droid(a)}>{Screen ? <Screen s={s} set={set} /> : (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={screenOf(a.id)} alt={`${a.name} on a phone`} width={402} height={874} style={{ width: 402, height: 874 }} />)}</PhoneFront>
                        /* eslint-disable-next-line @next/next/no-img-element */
                        : <img className="case-window" {...roomOf(life.Window ?? screenOf(a.id))} src={life.Window ?? screenOf(a.id)} alt={`${a.name} in its window`} />}</div>}
                    <div className="case-lead"><p><i className="case-icon" style={iconAt(a.id)} />{text.is ?? a.made}</p><p>{text.lead}</p></div>
                    <div className="case-try"><h2 className="display">{text.tryTitle}</h2><p>{text.trySay}</p>{Try && <Try s={s} set={set} />}</div>
                </div>
            </div>
            {life.Body ? <life.Body /> : <div className="case-story">
                <section><h2 data-k>What was hard</h2><Say text={text.before} /></section>
                <section><h2 data-k>What I made</h2><Say text={text.made} /></section>
                {life.shots && <div className="case-shots" data-k style={v({ "--n": life.shots.length })}>{life.shots.map((x, i) => <figure key={i} className={x.wide ? "is-wide" : ""} style={v({ "--i": i })}>{x.wide ? <picture>{x.ph && <source media="(max-width: 959.98px)" srcSet={x.ph} {...roomOf(x.ph)} />}{/* eslint-disable-next-line @next/next/no-img-element */}<img className="case-window" {...roomOf(x.src)} style={ratioOf(x.ph ?? x.src)} src={x.src} alt="" loading="lazy" /></picture> : <PhoneFront droid={droid(a)}>{x.node ?? /* eslint-disable-next-line @next/next/no-img-element */ <img src={x.src} alt="" loading="lazy" width={402} height={874} style={{ width: 402, height: 874 }} />}</PhoneFront>}<figcaption data-k>{x.say}</figcaption></figure>)}</div>}
                <section><h2 data-k>Today</h2><Say text={text.now} />
                    {text.links && <p className="case-links" data-k>{text.links.map(([l, u]) => <a key={u} href={u} target="_blank" rel="noopener noreferrer">{l}<ArrowUpRight size={20} weight="bold" /></a>)}</p>}
                    {text.note && <p className="case-note" data-k>{text.note}</p>}
                </section>
            </div>}
            <div className="case-end">
                <p className="case-call" data-k><span className="display">Need something like it?</span><a href={BOOK_CALL} target="_blank" rel="noopener noreferrer">Book a call<ArrowUpRight size={20} weight="bold" /></a></p>
                <Link ref={sheet} href={`/work/${next.slug}`} className={`case-next is-${nink}${n.kind === "phone" ? "" : " is-window"}`} data-k style={v({ "--g1": ng[0], "--g2": ng[1], "--fs": next.fs, "--em": nn.em, "--emp": nn.emPhone, "--ln": nn.lines, "--dip": nn.dip, "--dipm": nn.dipPhone, "--ws": wideOf(n.id) })}>
                    <span className="case-next-ground" data-picture><small>Next</small><b className="display"><span data-travel="name">{nn.halves ? <>{nn.halves[0]} <br />{nn.halves[1]}</> : next.title ?? n.name}</span></b></span>
                    <span className="case-next-device" data-travel="device">{n.kind === "phone" ? <PhoneFront droid={droid(n)}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={screenOf(n.id)} alt="" loading="lazy" style={{ width: 402, height: 874 }} />{n.id === "tubig" && /* eslint-disable-next-line @next/next/no-img-element */ <img className="case-next-cat" src="/world/cookie-delighted.svg" alt="" loading="lazy" />}</PhoneFront> : <picture>{near && <source media="(max-width: 959.98px)" srcSet={near} {...roomOf(near)} />}{/* eslint-disable-next-line @next/next/no-img-element */}<img className="case-window" {...roomOf(screenOf(n.id))} style={ratioOf(near ?? screenOf(n.id))} src={screenOf(n.id)} alt="" loading="lazy" /></picture>}</span>
                </Link>
            </div>
        </article>
    );
}
