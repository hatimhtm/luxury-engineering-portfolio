"use client";

import { useEffect, useRef, type RefObject } from "react";
import { clamp } from "./story";

export type Frame = { w: number; h: number; tall: boolean; t: number; /** the visitor asked for less motion: nothing travels, a change is simply there */ calm: boolean };

/** Less motion: of all the places a scene passes, only those where it rests. `stops` are windows of scrolling; between two of them the nearest one is shown. */
export const rest = (y: number, stops: number[]) => stops.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a));

/**
 * Drives a scene by the scroll. The number it gives is how many windows of scrolling have passed since the scene's top edge came in at the
 * bottom of the window: 0 there, 1 when that edge reaches the top. It follows the page closely, as the first scene does. With less motion the
 * scene stands as it is at `rest`, and is drawn again each time something in it is chosen (or when `again`, which this returns, is called);
 * a scene that must keep its place in the page (`follow`) still goes with the scroll, without any glide.
 */
export function useScrub(ref: RefObject<HTMLElement>, rest: number, draw: (e: number, f: Frame) => void, follow = false) {
    const fn = useRef(draw), once = useRef<(() => void) | null>(null); fn.current = draw;
    useEffect(() => {
        const el = ref.current; if (!el) return;
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches, coarse = window.matchMedia("(pointer: coarse)").matches;
        let raf = 0, e = -1, last = 0, seen = false, top = 0, end = 1; const f: Frame = { w: 1, h: 1, tall: false, t: 0, calm };
        const measure = () => { f.w = document.documentElement.clientWidth; f.h = parseFloat(getComputedStyle(probe).height) || window.innerHeight; f.tall = f.w < f.h * 0.8; top = el.getBoundingClientRect().top + window.scrollY; end = el.offsetHeight / f.h + 1; if (calm) still(); };
        const still = () => { f.t = performance.now() / 1000; fn.current(follow ? at() : rest, f); }; if (calm) once.current = still;
        const at = () => clamp((window.scrollY + f.h - top) / f.h, 0, end), step = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; fn.current(at(), f); }); };
        const probe = document.createElement("i"); probe.style.cssText = "position:fixed;top:0;left:0;width:0;visibility:hidden;pointer-events:none;height:100vh"; if (CSS.supports("height", "100lvh")) probe.style.height = "100lvh"; document.body.appendChild(probe);
        const frame = (now: number) => {
            raf = 0; if (!seen) return; raf = requestAnimationFrame(frame);
            const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60, want = clamp((window.scrollY + f.h - top) / f.h, 0, end); last = now; f.t = now / 1000;
            const next = e < 0 || Math.abs(want - e) < 0.0004 ? want : e + (want - e) * (1 - Math.exp(-(coarse ? 20 : 12) * dt)); e = next; fn.current(e, f);
        };
        measure(); const ro = new ResizeObserver(measure); ro.observe(document.body); ro.observe(el);
        const io = new IntersectionObserver(([x]) => { seen = x.isIntersecting; if (!seen && e >= 0) fn.current(clamp((window.scrollY + f.h - top) / f.h, 0, end), f); if (seen && !raf && !calm) { last = 0; e = -1; raf = requestAnimationFrame(frame); } }, { rootMargin: "25% 0px" }); io.observe(el); if (calm && follow) window.addEventListener("scroll", step, { passive: true });
        return () => { window.removeEventListener("scroll", step); cancelAnimationFrame(raf); seen = false; ro.disconnect(); io.disconnect(); probe.remove(); once.current = null; };
    }, [ref, rest]);
    useEffect(() => { once.current?.(); });
    return () => once.current?.();
}
