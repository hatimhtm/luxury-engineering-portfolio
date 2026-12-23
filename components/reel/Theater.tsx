"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal, flushSync } from "react-dom";
import { motion } from "framer-motion";
import { X } from "@phosphor-icons/react";
import Player from "@/components/reel/Player";
import type { Film } from "@/lib/films";
import { useCalm } from "@/components/motion/useCalm";

type Box = { left: number; top: number; width: number; height: number };
type Shown = { film: Film; host: HTMLElement; from: Box; to: Box; loop: string; full: string };
type Open = (film: Film, host: HTMLElement, loop: string, full: string) => void;

const Ctx = createContext<Open>(() => {});
export const useTheater = () => useContext(Ctx);

const box = (el: HTMLElement): Box => {
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
};

/** the loop on the card itself, so the big one goes on from the same frame */
const playing = (host: HTMLElement) => host.querySelector<HTMLVideoElement>("video[data-live]") ?? host.querySelector("video");

/** The largest box of the card's own shape that fits the screen, with room for the close button. */
function fit(from: Box): Box {
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    const padX = vw < 768 ? 12 : 88, padY = vw < 768 ? 68 : 36;
    const own = from.width / from.height;
    const ratio = Math.abs(own - 9 / 16) < 0.04 ? 9 / 16 : own; // the screen in the set is a touch slimmer than its films
    const width = Math.min(vw - padX * 2, (vh - padY * 2) * ratio);
    const height = width / ratio;
    return { left: (vw - width) / 2, top: (vh - height) / 2, width, height };
}

/**
 * Press a film and that same card grows to the middle of the screen and goes on with sound; close it and it flies home.
 * The card's silent loop travels with it, so there is never an empty frame while the whole film loads.
 */
export default function Theater({ children }: { children: ReactNode }) {
    const reduce = useCalm();
    const [shown, setShown] = useState<Shown | null>(null);
    const [closing, setClosing] = useState(false);
    const [live, setLive] = useState(false);
    const film = useRef<HTMLVideoElement>(null);
    const loop = useRef<HTMLVideoElement>(null);
    const stand = useRef<HTMLDivElement>(null);
    const start = useRef<HTMLButtonElement>(null);

    const open = useCallback<Open>((f, host, loopSrc, full) => {
        const from = box(host);
        // mounted inside the press itself, so phones let the film start with sound
        flushSync(() => {
            setLive(false);
            setClosing(false);
            setShown({ film: f, host, from, to: fit(from), loop: loopSrc, full });
        });
        const under = playing(host);
        if (loop.current && under) loop.current.currentTime = under.currentTime;
        host.style.visibility = "hidden";
        film.current?.play().catch(() => {});
        start.current?.focus({ preventScroll: true });
    }, []);

    const close = useCallback(() => {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        film.current?.pause();
        setLive(false);
        setShown((s) => (s ? { ...s, from: box(s.host) } : s));
        setClosing(true);
    }, []);

    const landed = () => {
        if (!closing || !shown) return;
        const under = playing(shown.host);
        if (under && loop.current) under.currentTime = loop.current.currentTime;
        shown.host.style.visibility = "";
        (shown.host.querySelector<HTMLElement>("button") ?? shown.host.closest("button"))?.focus({ preventScroll: true });
        setShown(null);
        setClosing(false);
    };

    const isOpen = shown !== null;
    useEffect(() => {
        window.dispatchEvent(new CustomEvent("theater", { detail: isOpen })); // the stage rests while a film plays
        if (!isOpen) return;
        const root = document.documentElement;
        const bar = window.innerWidth - root.clientWidth;
        root.style.overflow = "hidden";
        if (bar) document.body.style.paddingRight = `${bar}px`;
        const key = (e: KeyboardEvent) => {
            if (e.key === "Escape") return close();
            if (e.key !== "Tab") return; // Tab goes round inside the open film
            const stops = Array.from(stand.current?.parentElement?.querySelectorAll<HTMLElement>("button, [role=slider]") ?? []);
            const i = stops.indexOf(document.activeElement as HTMLElement);
            e.preventDefault();
            stops[(i + (e.shiftKey ? -1 : 1) + stops.length) % stops.length]?.focus();
        };
        const size = () => setShown((s) => (s ? { ...s, from: box(s.host), to: fit(box(s.host)) } : s));
        window.addEventListener("keydown", key);
        window.addEventListener("resize", size);
        return () => {
            root.style.overflow = "";
            document.body.style.paddingRight = "";
            window.removeEventListener("keydown", key);
            window.removeEventListener("resize", size);
        };
    }, [isOpen, close]);

    const home = shown && { x: shown.from.left - shown.to.left, y: shown.from.top - shown.to.top, scale: shown.from.width / shown.to.width };
    const small = !!shown?.host.dataset.prop; // it comes out of an object on the set, not out of a picture of the film: it fades in as it grows
    const move = reduce ? { duration: 0 } : closing ? { type: "spring" as const, duration: 0.42, bounce: 0 } : { type: "spring" as const, duration: 0.55, bounce: 0.1 };

    return (
        <Ctx.Provider value={open}>
            {children}
            {shown &&
                createPortal(
                    <div role="dialog" aria-modal="true" aria-label={shown.film.name} className="fixed inset-0 z-[80] overscroll-contain">
                        <motion.div onClick={close} initial={{ opacity: 0 }} animate={{ opacity: closing ? 0 : 1 }} transition={{ duration: reduce ? 0 : 0.32, ease: "easeOut" }} className="absolute inset-0 cursor-zoom-out bg-black/[0.92]" />
                        <motion.div
                            key={shown.film.file}
                            ref={stand}
                            initial={{ ...home!, opacity: small ? 0 : 1 }}
                            animate={closing ? { ...home!, opacity: small ? 0 : 1 } : { x: 0, y: 0, scale: 1, opacity: 1 }}
                            transition={{ ...move, opacity: { duration: reduce ? 0 : 0.16, delay: closing && !reduce ? 0.2 : 0 } }}
                            onAnimationComplete={landed}
                            style={{ left: shown.to.left, top: shown.to.top, width: shown.to.width, height: shown.to.height, transformOrigin: "0 0" }}
                            className="absolute overflow-hidden rounded-[22px] bg-black will-change-transform [&:fullscreen]:rounded-none"
                        >
                            <video ref={loop} src={shown.loop} poster={shown.loop.replace(/-loop(-phone)?\.mp4$/, "-poster.jpg")} muted loop autoPlay playsInline aria-hidden className="absolute inset-0 h-full w-full object-cover" />
                            <video ref={film} src={shown.full} playsInline preload="auto" aria-label={shown.film.name} onPlaying={() => !closing && setLive(true)} className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-300 ${live ? "bg-black opacity-100" : "opacity-0"}`} />
                            <Player film={film} box={stand} on={live} start={start} />
                        </motion.div>
                        <motion.button
                            type="button"
                            onClick={close}
                            aria-label="Close the film"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: closing ? 0 : 1 }}
                            transition={{ duration: 0.2, delay: closing ? 0 : 0.15 }}
                            className="absolute right-2.5 top-2.5 grid h-12 w-12 place-items-center rounded-xl text-white/85 transition-[color,transform] duration-150 active:scale-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white md:right-5 md:top-5 [@media(hover:hover)]:hover:text-white"
                        >
                            <X size={26} weight="bold" />
                        </motion.button>
                    </div>,
                    document.body,
                )}
        </Ctx.Provider>
    );
}
