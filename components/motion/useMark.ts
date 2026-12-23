"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Where the chosen item of a bar stands: [from the left, width], measured inside the bar itself.
 * The pill behind it slides by this and never takes part in the page's scroll, which used to throw it off.
 */
export function useMark(row: RefObject<HTMLElement>, chosen: string, key: string) {
    const [mark, setMark] = useState<[number, number] | null>(null);
    useEffect(() => {
        const el = row.current;
        if (!el) return;
        const measure = () => {
            const it = el.querySelector<HTMLElement>(chosen);
            setMark(it?.offsetWidth ? [it.offsetLeft, it.offsetWidth] : null);
        };
        measure();
        const watch = new ResizeObserver(measure);
        watch.observe(el);
        return () => watch.disconnect();
    }, [row, chosen, key]);
    return mark;
}

/** The pill's own look while it slides. */
export const markClass = "absolute inset-y-0 left-0 rounded-full transition-[transform,width] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]";
export const markStyle = (m: [number, number]) => ({ transform: `translateX(${m[0]}px)`, width: m[1] });
