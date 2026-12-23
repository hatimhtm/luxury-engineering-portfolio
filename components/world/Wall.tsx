"use client";

import Link from "next/link";
import { useRef } from "react";
import { ArrowUpRight } from "@phosphor-icons/react";
import { clamp } from "./story";
import { useScrub } from "./useScrub";

/** name, shape (width by height), height as a part of the row, how far above or below the middle, and how near it hangs */
const ART = [["two-swimmers", 820 / 1068, 0.70, 0.02, 0.96], ["red-bridge", 1100 / 781, 0.50, -0.10, 1.05], ["the-muse", 900 / 913, 0.92, 0, 1.16], ["pink-floats", 820 / 1088, 0.62, 0.10, 0.98], ["meadow", 1200 / 900, 0.60, -0.08, 1.08], ["garden-reverie", 820 / 1076, 0.84, 0.03, 1.14], ["mirror-lake", 820 / 1075, 0.62, -0.06, 1]] as const;

/** A painter's site: the paintings leave it and pass by as they would on a wall you walk along. */
export default function Wall() {
    const sec = useRef<HTMLElement>(null), row = useRef<HTMLDivElement>(null), pics = useRef<(HTMLDivElement | null)[]>([]);
    const at = useRef<{ x: number; w: number }[]>([]), width = useRef(0);
    useScrub(sec, 1.02, (e, { w, tall }) => {
        const r = row.current!; if (width.current !== r.scrollWidth * 10000 + w) { width.current = r.scrollWidth * 10000 + w; at.current = pics.current.map((p) => ({ x: p!.offsetLeft, w: p!.offsetWidth })); }
        const last = at.current[at.current.length - 1], len = last.x + last.w, from = w * (tall ? 0.42 : 0.56), to = -(len - w * (tall ? 0.98 : 0.94)), k = clamp((e - 0.12) / 1.75), x = from + (to - from) * k;
        pics.current.forEach((p, i) => {
            const near = ART[i][4], b = at.current[i], mid = b.x + b.w / 2, go = x + (mid + x - w / 2) * (near - 1), c = clamp((mid + go) / w - 0.5, -0.9, 0.9);
            p!.style.transform = `translate3d(${go.toFixed(2)}px,0,0) rotateY(${(c * -26).toFixed(2)}deg)`; p!.style.setProperty("--fall", `${(c * 34).toFixed(1)}px`);
        });
    });
    return (
        <section ref={sec} className="wall sheet" aria-labelledby="wall-title">
            <div className="mx-auto max-w-[1360px] px-5 md:px-10">
                <div className="flex flex-col gap-5 desk:flex-row desk:items-end desk:justify-between">
                    <h2 id="wall-title" className="display max-w-[7.4em] text-[3rem] leading-[0.98] text-ink tab:text-[5rem] side:text-[3rem] desk:text-[clamp(4rem,6.6vw,6.8rem)]">A gallery for a painter.</h2>
                    <div className="desk:max-w-[25rem] desk:pb-3">
                        <p className="text-[17px] leading-[1.5] text-ink2 tab:text-[20px] side:text-[16px] desk:text-[20px]">Dr. Caryn McAllister paints. Her gallery shows every work large, and a visitor can ask about any of them.</p>
                        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2"><a href="https://mcallister-gallery.vercel.app" target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1.5">Visit the gallery <ArrowUpRight size={15} weight="bold" /></a><Link href="/work/mcallister-gallery" className="link">How I built it</Link></p>
                    </div>
                </div>
            </div>
            <div ref={row} className="wall-row">
                {ART.map(([name, shape, size, up], i) => (
                    <div key={name} ref={(p) => { pics.current[i] = p; }} className="wall-pic" style={{ ["--s" as string]: size, ["--up" as string]: up, aspectRatio: String(shape) }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`/world/art-${name}.webp`} alt={`${name.replace(/-/g, " ")}, a painting by Dr. Caryn McAllister`} loading="lazy" decoding="async" draggable={false} />
                    </div>
                ))}
            </div>
        </section>
    );
}
