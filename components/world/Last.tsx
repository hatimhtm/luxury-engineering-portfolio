"use client";

import { useRef } from "react";
import { ArrowUpRight } from "@phosphor-icons/react";
import { useTheme } from "@/components/ui/ThemeProvider";
import { BOOK_CALL, EMAIL } from "@/lib/site";
import { APPS } from "@/lib/apps";
import { DEVICE, pagesOf, placeOf, PT, type Grid } from "./home";
import { over } from "./over";
import { clamp, go, tellLast } from "./story";
import Still from "./Still";
import { shared, useStill } from "./shared";
import { useScrub } from "./useScrub";
import { paper } from "./World";

/** On a phone the page itself is the home screen, so there is no dock and the words stand under the icons. On a short one the pages hold less, and the last begins with the empty place. */
const OWN: Grid = { x0: 21, y0: 96, px: (PT.w - 42 - 68) / 3, py: 102, size: 68, rows: 5, dock: 0, dots: 0 };
/** the place after the last app, on the last page: where the next one would go */
const SHORT: Grid = { ...OWN, rows: 4 };
const placeAfter = (g: Grid) => { const [x, y] = placeOf(g, APPS.length); return { page: pagesOf(g, APPS.length) - 1, u: (x + g.size / 2) / PT.w, v: (y + g.size / 2) / PT.h, half: g.size / 2 / PT.w }; };

/** The same phone at the end, with one empty place among the apps. */
export default function Last() {
    const sec = useRef<HTMLElement>(null), bed = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), words = useRef<HTMLDivElement>(null), spot = useRef<HTMLAnchorElement>(null);
    const size = useRef(""), start = useRef(0), tone = useRef(-1), { theme } = useTheme(), still = useStill();
    const dark = useRef(false); dark.current = theme === "dark";

    useScrub(sec, 2, (e, { w, h, tall, t }) => {
        const n = tall ? go(e, 1.36, 1.72) : go(e, 0.9, 1.3); over("last", tall && e > 1.42 ? (dark.current ? "dark" : "light") : ""); words.current!.style.opacity = String(n); words.current!.style.transform = `translate3d(0,${((1 - n) * 54).toFixed(1)}px,0)`;
        const under = clamp((e - 2.1) / 0.6); stage.current!.style.transform = under ? `translate3d(0,${(-under * h * 0.12).toFixed(1)}px,0)` : ""; // the end of the page comes up over it
        const g = shared.world, el = shared.canvas; if (!g || !el) return;
        if (el.parentNode !== bed.current) { bed.current!.appendChild(el); size.current = ""; }
        const key = `${w}x${h}`; if (key !== size.current) { size.current = key; const small = w < 768; g.resize(w, h, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(((small ? 1.7e6 : 4.6e6) * shared.ease) / (w * h)))); }
        if (!start.current) start.current = t; const want = dark.current ? 1 : 0; tone.current = tone.current < 0 ? want : tone.current + (want - tone.current) * 0.14;
        const long = placeAfter(OWN), roomy = words.current!.offsetTop > ((long.v + long.half * 1.1) * PT.h * w) / PT.w + 30, grid = tall ? (roomy ? OWN : SHORT) : DEVICE, place = placeAfter(grid), s = tellLast(e, { w, h, tall }, [place.u - 0.5, 0.5 - place.v], place.page), ground = paper(tone.current);
        const { at } = g.draw(s, { page: ground, tint: ground, dark: tone.current }, { grid, count: APPS.length, page: place.page, hot: -1, hotK: 0, press: 0, open: 3 }, { t: t - start.current, intro: 1, lean: [0, 0] });
        const [x, y] = tall ? [place.u * w, (place.v * PT.h * w) / PT.w] : at(place.u, place.v), r = tall ? place.half * w : Math.abs(at(place.u + place.half, place.v)[0] - x), a = spot.current!, on = s.slot;
        a.style.transform = `translate3d(${(x - r).toFixed(1)}px,${(y - r).toFixed(1)}px,0)`; a.style.width = a.style.height = `${(r * 2).toFixed(1)}px`; a.style.visibility = on > 0.5 ? "" : "hidden"; a.style.setProperty("--say", String(clamp((e - (tall ? 1.7 : 1.56)) / 0.2)));
    });

    return (
        <section ref={sec} className="last relative" aria-labelledby="last-title">
            <div ref={stage} className="last-stage">
                <div ref={bed} aria-hidden className="absolute inset-0">{still && <Still name="last" dark />}</div>
                <a ref={spot} href={BOOK_CALL} target="_blank" rel="noopener noreferrer" aria-label="Book a call" className="last-spot" style={{ visibility: "hidden" }}><span>Yours?</span></a>
                <div className="pointer-events-none absolute inset-0 mx-auto h-svh max-w-[1360px] px-5 md:px-10">
                    <div ref={words} className="last-words pointer-events-auto">
                        <h2 id="last-title" className="display text-[clamp(2.3rem,12vw,3.6rem)] leading-[0.98] text-ink tab:text-[4.8rem] side:text-[2.8rem] desk:text-[clamp(3.4rem,5.2vw,6rem)]">The next one could be yours.</h2>
                        <p className="mt-4 max-w-[26rem] text-[17px] leading-[1.5] text-ink2 tab:text-[20px] side:mt-2 side:text-[15px] desk:mt-6 desk:text-[21px]">Tell me what you want to build. The first call is thirty minutes: your product, your users, your date.</p>
                        <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 desk:mt-8"><a href={BOOK_CALL} target="_blank" rel="noopener noreferrer" className="btn btn-accent">Book a call <span className="dot"><ArrowUpRight size={15} weight="bold" /></span></a><a href={`mailto:${EMAIL}`} className="link text-[16px] desk:text-[18px]">Or write to me</a></p>
                    </div>
                </div>
            </div>
        </section>
    );
}
