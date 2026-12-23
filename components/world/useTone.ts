"use client";

import { useEffect, useRef, type RefObject } from "react";
import { over } from "./over";

/** The menu takes the light of this section while the section is under it. The function it gives asks again, for a tone that changed without a scroll. */
export function useTone(ref: RefObject<HTMLElement>, who: string, tone: () => "light" | "dark") {
    const say = useRef(tone); say.current = tone; const ask = useRef(() => {});
    useEffect(() => {
        let raf = 0; const look = () => { raf = 0; const r = ref.current?.getBoundingClientRect(); over(who, r && r.top <= 44 && r.bottom > 44 ? say.current() : ""); }, go = () => { raf ||= requestAnimationFrame(look); };
        ask.current = go; look(); addEventListener("scroll", go, { passive: true }); addEventListener("resize", go); return () => { cancelAnimationFrame(raf); removeEventListener("scroll", go); removeEventListener("resize", go); over(who, ""); };
    }, [ref, who]);
    return ask;
}
