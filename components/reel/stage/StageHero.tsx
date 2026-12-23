"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTheme } from "@/components/ui/ThemeProvider";
import { useTheater } from "@/components/reel/Theater";
import { PlayMark } from "@/components/reel/Player";
import type { Film } from "@/lib/films";
import type { Stage } from "./engine";

type Saver = Navigator & { connection?: { saveData?: boolean } };
type Layout = "wide" | "tall";

/** The props on the set, in the engine's order, each with the film it comes from and where it stands on the still (left, top, width, height in %). */
const PROPS: { film: string; wide: number[]; tall: number[]; under?: boolean }[] = [
    { film: "antwerp", wide: [14, 55.6, 4.5, 6.9], tall: [29.7, 52.4, 5.9, 4.5] },
    { film: "el-chapo", wide: [79.3, 56.4, 10.6, 11.6], tall: [62.3, 65.7, 14.6, 8.5] },
    { film: "mona-lisa", wide: [43.1, 45.4, 6.8, 11.3], tall: [19.8, 59.5, 9, 5.6] },
    { film: "cooper", wide: [56.8, 29.7, 14.3, 5.3], tall: [25.9, 34.1, 23, 3], under: true },
];

/** What is written on the screen itself: a press plays that film with sound. */
function OnScreen({ film }: { film: Film }) {
    return (
        <span className="absolute inset-0 flex items-end bg-gradient-to-t from-black/60 via-black/0 via-40% to-black/0 p-4 text-left">
            <PlayMark seconds={film.seconds} />
        </span>
    );
}

const say = (film: Film) => `Play ${film.name}, ${film.seconds} seconds`;

/**
 * The top of the Films page: the word FILMS as a set, its "I" a screen that plays the shorts, and four props that each open their own film.
 * A still of the same frame shows first; the live stage takes over and the set opens: the vault, the hole, the ladder. With reduced motion,
 * data saver or no WebGL 2 the still stays, already open, and the screen and the props on it can still be pressed.
 */
export default function StageHero({ films, children }: { films: Film[]; children: ReactNode }) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const button = useRef<HTMLDivElement>(null);
    const one = useRef<HTMLVideoElement>(null);
    const two = useRef<HTMLVideoElement>(null);
    const root = useRef<HTMLElement>(null);
    const props = useRef<(HTMLDivElement | null)[]>([]);
    const stage = useRef<Stage | null>(null);
    const wait = useRef(0);
    const theater = useTheater();
    const { theme } = useTheme();
    const [layout, setLayout] = useState<Layout | null>(null);
    const [ready, setReady] = useState(false);
    const [calm, setCalm] = useState(false);
    const [index, setIndex] = useState(0);
    const film = films[index];

    useEffect(() => {
        const q = window.matchMedia("(max-aspect-ratio: 4/5)");
        const on = () => setLayout(q.matches ? "tall" : "wide");
        on();
        q.addEventListener("change", on);
        return () => q.removeEventListener("change", on);
    }, []);

    useEffect(() => {
        if (!layout || !canvas.current || !button.current || !one.current || !two.current || !root.current) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator as Saver).connection?.saveData) return setCalm(true);
        const el = canvas.current, btn = button.current, videos: [HTMLVideoElement, HTMLVideoElement] = [one.current, two.current], host = root.current;
        let gone = false, inView = true, playing = false, own: Stage | null = null;
        const go = () => own?.run(inView && !playing);
        const seen = new IntersectionObserver(([e]) => { inView = e.isIntersecting; go(); });
        const film = (e: Event) => { playing = (e as CustomEvent<boolean>).detail; go(); };
        const rest = () => { if (!gone) { setReady(false); setIndex(0); setCalm(true); } };
        import("./engine").then(({ createStage }) => {
            if (gone) return;
            own = createStage({
                canvas: el, layout, videos, button: btn, props: props.current as HTMLElement[],
                films: films.map((f) => ({ loop: `/work/film-${f.file}-loop.mp4`, poster: `/work/film-${f.file}-poster.jpg` })),
                dark: document.documentElement.getAttribute("data-theme") === "dark",
                onReady: () => !gone && setReady(true),
                onFilm: (i) => !gone && setIndex(i),
                onLost: rest,
            });
            if (!own) return rest();
            stage.current = own;
            seen.observe(host);
            window.addEventListener("theater", film);
        }).catch(rest);
        return () => {
            gone = true;
            seen.disconnect();
            window.removeEventListener("theater", film);
            own?.destroy();
            stage.current = null;
            setReady(false);
            setIndex(0);
        };
    }, [layout, films]);

    useEffect(() => stage.current?.setDark(theme === "dark"), [theme]);

    const play = (f: Film, host: HTMLElement | null) => host && f.full && theater(f, host, `/work/film-${f.file}-loop.mp4`, f.full);
    /** a prop answers at once; the screen turns to its film if the pointer stays a moment */
    const touch = (prop: number | null, f?: Film) => {
        window.clearTimeout(wait.current);
        stage.current?.touch(prop);
        if (prop !== null && f) wait.current = window.setTimeout(() => stage.current?.touch(prop, films.indexOf(f)), 180);
    };
    const still = (l: Layout, when: "day" | "night", open = calm) => `/work/stage/still-${l}-${when}${open ? "-open" : ""}.webp`;

    const prop = (p: (typeof PROPS)[number], i: number, live: boolean) => {
        const f = films.find((x) => x.file === p.film);
        if (!f) return null;
        return (
            <button
                type="button"
                aria-label={say(f)}
                tabIndex={p.film === "cooper" && live ? -1 : 0} // the airliner leaves the picture; its film is also in the row below
                onClick={(e) => play(f, e.currentTarget.querySelector<HTMLElement>("[data-prop]"))}
                onPointerEnter={(e) => e.pointerType === "mouse" && touch(i, f)}
                onPointerLeave={(e) => e.pointerType === "mouse" && touch(null)}
                onPointerDown={(e) => e.pointerType !== "mouse" && stage.current?.touch(i)}
                onPointerCancel={() => touch(null)}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && touch(i, f)}
                onBlur={() => touch(null)}
                className="absolute inset-0"
            >
                {/* the film grows out of the prop, in its own shape */}
                <span data-prop="1" aria-hidden className="absolute left-1/2 top-1/2 aspect-[9/16] h-full -translate-x-1/2 -translate-y-1/2" />
                <span aria-hidden className={`stage-name ${p.under ? "top-[calc(100%+6px)]" : "bottom-[calc(100%+10px)]"}`}>{f.name}</span>
            </button>
        );
    };

    return (
        <section ref={root} className="stage-hero">
            <div className="stage-still" aria-hidden>
                {(["day", "night"] as const).map((when) => (
                    <picture key={when} className={when === "day" ? "theme-day" : "theme-night"}>
                        <source media="(prefers-reduced-motion: reduce) and (max-aspect-ratio: 4/5)" srcSet={still("tall", when, true)} />
                        <source media="(prefers-reduced-motion: reduce)" srcSet={still("wide", when, true)} />
                        <source media="(max-aspect-ratio: 4/5)" srcSet={still("tall", when)} />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={still("wide", when)} alt="" loading={when === "day" ? "eager" : "lazy"} fetchPriority={when === "day" ? "high" : "auto"} className="h-full w-full" />
                    </picture>
                ))}
            </div>
            {/* before the stage is ready (or without it) the screen and the props on the still are the buttons */}
            {!ready && (
                <div className="stage-still">
                    <button type="button" aria-label={say(film)} onClick={(e) => play(film, e.currentTarget)} className="stage-screen group/play"><OnScreen film={film} /></button>
                    {layout && PROPS.map((p, i) => {
                        const [left, top, width, height] = p[layout];
                        return <div key={p.film} className="stage-prop" style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}>{prop(p, i, false)}</div>;
                    })}
                </div>
            )}
            <canvas key={layout ?? "none"} ref={canvas} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`} />
            <div className={ready ? "" : "invisible"}>
                {[3, 0, 1, 2].map((i) => <div key={PROPS[i].film} ref={(el) => { props.current[i] = el; }} className="stage-prop left-0 top-0">{prop(PROPS[i], i, true)}</div>)}
            </div>
            <div ref={button} onPointerEnter={(e) => e.pointerType === "mouse" && touch(9)} onPointerLeave={(e) => e.pointerType === "mouse" && touch(null)} className={`group/play absolute left-0 top-0 ${ready ? "" : "invisible"}`}>
                <video ref={one} muted loop playsInline preload="none" aria-hidden className="absolute inset-0 h-full w-full opacity-0" />
                <video ref={two} muted loop playsInline preload="none" aria-hidden className="absolute inset-0 h-full w-full opacity-0" />
                <button type="button" aria-label={say(film)} onClick={() => play(film, button.current)} className="absolute inset-0"><OnScreen film={film} /></button>
            </div>
            <div aria-hidden className="stage-fade" />
            <div className="absolute inset-x-0 bottom-0">{children}</div>
        </section>
    );
}
