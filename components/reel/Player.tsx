"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as Press, type RefObject } from "react";
import { ArrowCounterClockwise, CornersIn, CornersOut, Pause, Play, SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";
import { clock } from "@/lib/films";

type FullVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };
type LockScreen = ScreenOrientation & { lock?: (o: string) => Promise<void> };

/** Fills the screen with `box`, so our own controls come along. An iPhone only allows its system player there. */
export async function fillScreen(box: HTMLElement | null, v: HTMLVideoElement | null) {
    if (!box || !v) return;
    try {
        if (document.fullscreenElement) return await document.exitFullscreen();
        if (!box.requestFullscreen) return (v as FullVideo).webkitEnterFullscreen?.();
        await box.requestFullscreen();
        if (v.videoWidth > v.videoHeight) await (screen.orientation as LockScreen | undefined)?.lock?.("landscape").catch(() => {});
    } catch {}
}

/** The mark on a film that is waiting to be pressed: a plain triangle and its length. */
export function PlayMark({ seconds, large = false }: { seconds?: number; large?: boolean }) {
    return (
        <span className={`flex items-center gap-2 font-semibold tabular-nums leading-none text-white [filter:drop-shadow(0_1px_6px_rgb(0_0_0/0.45))] ${large ? "text-[16px] md:gap-3 md:text-[20px]" : "text-[15px] md:text-[16px]"}`}>
            <Play weight="fill" className={`transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-active/play:scale-90 [@media(hover:hover)]:group-hover/play:scale-[1.18] ${large ? "h-6 w-6 md:h-9 md:w-9" : "h-[22px] w-[22px] md:h-6 md:w-6"}`} />
            {seconds !== undefined && clock(seconds)}
        </span>
    );
}

const KEY = "grid h-11 w-11 shrink-0 place-items-center rounded-xl text-white/90 transition-[color,transform] duration-150 active:scale-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white [@media(hover:hover)]:hover:text-white";

/**
 * The controls over a film. They lie on the picture itself, leave while it plays and come back with the pointer or a touch.
 * `on` is false until the film really plays, so nothing shows over the first frames.
 */
export default function Player({ film, box, on, start }: { film: RefObject<HTMLVideoElement>; box: RefObject<HTMLElement>; on: boolean; start?: RefObject<HTMLButtonElement> }) {
    const fill = useRef<HTMLSpanElement>(null);
    const track = useRef<HTMLDivElement>(null);
    const rest = useRef(0);
    const touch = useRef(false);
    const drag = useRef<boolean | null>(null); // while a finger is on the line: was the film playing?
    const [paused, setPaused] = useState(false);
    const [ended, setEnded] = useState(false);
    const [muted, setMuted] = useState(false);
    const [busy, setBusy] = useState(false);
    const [full, setFull] = useState(false);
    const [awake, setAwake] = useState(true);
    const [held, setHeld] = useState(false);
    const [at, setAt] = useState(0);
    const [length, setLength] = useState(0);

    const paint = useCallback(() => {
        const v = film.current;
        if (!v || !v.duration) return;
        if (fill.current) fill.current.style.transform = `scaleX(${v.currentTime / v.duration})`;
        setAt(Math.floor(v.currentTime));
    }, [film]);

    const wake = useCallback((ms = 2200) => {
        setAwake(true);
        window.clearTimeout(rest.current);
        rest.current = window.setTimeout(() => setAwake(false), ms);
    }, []);

    const toggle = useCallback(() => {
        const v = film.current;
        if (!v) return;
        if (v.paused) v.play().catch(() => {});
        else v.pause();
        wake();
    }, [film, wake]);

    const seek = useCallback((t: number) => {
        const v = film.current;
        if (!v || !v.duration) return;
        v.currentTime = Math.max(0, Math.min(v.duration - 0.05, t));
        paint();
        wake();
    }, [film, paint, wake]);

    const hush = useCallback(() => {
        const v = film.current;
        if (v) v.muted = !v.muted;
        wake();
    }, [film, wake]);

    useEffect(() => {
        const v = film.current;
        if (!v) return;
        const read = () => {
            setPaused(v.paused); setEnded(v.ended); setMuted(v.muted); setLength(v.duration || 0);
            paint();
        };
        const wait = () => setBusy(true), go = () => { setBusy(false); read(); };
        const names = ["play", "pause", "ended", "volumechange", "loadedmetadata", "seeked"];
        names.forEach((n) => v.addEventListener(n, read));
        v.addEventListener("waiting", wait);
        v.addEventListener("playing", go);
        const screenful = () => setFull(document.fullscreenElement === box.current);
        document.addEventListener("fullscreenchange", screenful);
        read();
        return () => {
            names.forEach((n) => v.removeEventListener(n, read));
            v.removeEventListener("waiting", wait);
            v.removeEventListener("playing", go);
            document.removeEventListener("fullscreenchange", screenful);
            window.clearTimeout(rest.current);
        };
    }, [film, box, paint]);

    // the line moves with every frame, not four times a second
    useEffect(() => {
        if (!on || paused) return;
        let raf = 0;
        const step = () => { paint(); raf = requestAnimationFrame(step); };
        raf = requestAnimationFrame(step);
        return () => cancelAnimationFrame(raf);
    }, [on, paused, paint]);

    useEffect(() => {
        if (!on) return;
        wake();
        const el = box.current;
        const moved = (e: PointerEvent) => e.pointerType === "mouse" && wake();
        const key = (e: KeyboardEvent) => {
            if (e.metaKey || e.ctrlKey || e.altKey) return;
            const v = film.current, onKey = (e.target as HTMLElement | null)?.closest?.("button, a");
            if (!v) return;
            if (e.key === "k" || (e.key === " " && !onKey)) toggle();
            else if (e.key === "ArrowRight") seek(v.currentTime + 5);
            else if (e.key === "ArrowLeft") seek(v.currentTime - 5);
            else if (e.key === "Home") seek(0);
            else if (e.key === "m") hush();
            else if (e.key === "f") fillScreen(el, v);
            else return void (e.key === "Tab" && wake(4000));
            e.preventDefault();
        };
        el?.addEventListener("pointermove", moved);
        window.addEventListener("keydown", key);
        return () => { el?.removeEventListener("pointermove", moved); window.removeEventListener("keydown", key); };
    }, [on, box, film, wake, toggle, seek, hush]);

    const to = (e: Press) => {
        const r = track.current!.getBoundingClientRect();
        seek(((e.clientX - r.left) / r.width) * (film.current?.duration || 0));
    };
    const grab = (e: Press<HTMLDivElement>) => {
        if (e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = !film.current?.paused;
        film.current?.pause();
        setHeld(true);
        to(e);
    };
    const drop = () => {
        if (drag.current === null) return;
        if (drag.current) film.current?.play().catch(() => {});
        drag.current = null;
        setHeld(false);
    };

    const shown = on && (awake || held || (paused && !busy));
    return (
        <div
            className={`absolute inset-0 select-none ${shown ? "" : on ? "cursor-none" : "pointer-events-none"}`}
            onPointerDown={(e) => { touch.current = e.pointerType !== "mouse"; }}
            onClick={() => { if (!touch.current) toggle(); else if (shown && !paused) setAwake(false); else wake(3200); }}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                onFocus={() => on && wake(4000)}
                className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3 pb-1.5 pt-14 transition-opacity duration-300 ease-out md:px-4 md:pb-2.5 ${shown ? "opacity-100" : "pointer-events-none opacity-0"}`}
            >
                <div
                    ref={track}
                    role="slider"
                    tabIndex={on ? 0 : -1}
                    aria-label="Place in the film"
                    aria-valuemin={0}
                    aria-valuemax={Math.round(length)}
                    aria-valuenow={at}
                    aria-valuetext={`${clock(at)} of ${clock(Math.round(length))}`}
                    onPointerDown={grab}
                    onPointerMove={(e) => drag.current !== null && to(e)}
                    onPointerUp={drop}
                    onPointerCancel={drop}
                    className="group/line mx-1.5 flex h-7 cursor-pointer touch-none items-center focus-visible:outline-none"
                >
                    <span className={`relative block w-full overflow-hidden rounded-full bg-white/30 transition-[height] duration-200 ease-out group-focus-visible/line:h-2 [@media(hover:hover)]:group-hover/line:h-2 ${held ? "h-2.5" : "h-1"} ${busy ? "animate-pulse" : ""}`}>
                        <span ref={fill} className="absolute inset-0 origin-left rounded-full bg-white" style={{ transform: "scaleX(0)" }} />
                    </span>
                </div>
                <div className="flex items-center">
                    <button ref={start} type="button" tabIndex={on ? 0 : -1} onClick={toggle} aria-label={ended ? "Play again" : paused ? "Play" : "Pause"} className={KEY}>
                        {ended ? <ArrowCounterClockwise size={22} weight="bold" /> : paused && !held ? <Play size={24} weight="fill" /> : <Pause size={24} weight="fill" />}
                    </button>
                    <span className="ml-1 text-[14px] font-medium tabular-nums text-white/90">
                        {clock(at)} <span className="text-white/60">/ {clock(Math.round(length))}</span>
                    </span>
                    <button type="button" tabIndex={on ? 0 : -1} onClick={hush} aria-label={muted ? "Turn sound on" : "Turn sound off"} className={`${KEY} ml-auto`}>
                        {muted ? <SpeakerSlash size={22} weight="fill" /> : <SpeakerHigh size={22} weight="fill" />}
                    </button>
                    <button type="button" tabIndex={on ? 0 : -1} onClick={() => fillScreen(box.current, film.current)} aria-label={full ? "Leave full screen" : "Full screen"} className={KEY}>
                        {full ? <CornersIn size={22} weight="bold" /> : <CornersOut size={22} weight="bold" />}
                    </button>
                </div>
            </div>
        </div>
    );
}
