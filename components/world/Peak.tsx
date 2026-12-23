"use client";

import Link from "next/link";
import { useRef } from "react";
import { ArrowUpRight } from "@phosphor-icons/react";
import { clamp, go } from "./story";
import { useScrub } from "./useScrub";

const RATIO = 1500 / 1124, PINE = 0.18, CUT = 0.285, HEART = 0.575; // the photo: its shape, where the pine starts, where the window cuts it, and the pine's middle
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A website: its mountain stands taller than its own window, then the window opens until the photo is the page. The words are behind the pine. */
export default function Peak() {
    const sec = useRef<HTMLElement>(null), far = useRef<HTMLDivElement>(null), near = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null), name = useRef<HTMLElement>(null);
    const ink = useRef<HTMLHeadingElement>(null), pale = useRef<HTMLDivElement>(null), paleText = useRef<HTMLSpanElement>(null), note = useRef<HTMLDivElement>(null), shade = useRef<HTMLDivElement>(null), veil = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null);

    useScrub(sec, 2.1, (e, { w, h, tall }) => {
        const bw = Math.max(w, h * RATIO), bh = bw / RATIO, lines = tall ? 2 : 1, size = tall ? Math.min(w * 0.188, 112) : Math.min(w * 0.094, h * 0.185);
        const heart = tall ? 0.525 : 0.5, s0 = 0.60, s1 = tall ? Math.max(1.2, (86 + size * 1.62) / (PINE * bh)) : 1, // open, the photo stands low enough for both lines to clear the menu
             left = Math.min(0, Math.max(w - bw * s1, w / 2 - (tall ? HEART : 0.5) * bw * s1));
        const o = go(e, 0.98, 1.86), lift = clamp(e) - 1; // it opens; and before that, it comes up a little slower than the page
        const s = mix(s0, s1, o), winTop = h * (tall ? 0.40 : 0.40), ty = mix(winTop - CUT * bh * s0, 0, o) - lift * h * 0.10, tx = mix(w / 2 - heart * bw * s0, left, o);
        const half = mix(tall ? w * 0.445 : w * 0.295, w / 2 + 2, o), bottom = Math.min(mix(h * (tall ? 0.86 : 0.93), h + 4, o) - lift * h * 0.10, ty + bh * s), top = mix(winTop, -4, o) - lift * h * 0.10, r = (tall ? 18 : 22) * (1 - o ** 6);
        const T = (top - ty) / s, L = (w / 2 - half - tx) / s, R = bw - (w / 2 + half - tx) / s, B = bh - (bottom - ty) / s, px = (v: number) => `${v.toFixed(2)}px`;
        for (const [el, t] of [[far.current!, T], [near.current!, -40]] as const) { el.style.width = px(bw); el.style.height = px(bh); el.style.transform = `translate3d(${px(tx)},${px(ty)},0) scale(${s.toFixed(5)})`; el.style.clipPath = `inset(${px(t)} ${px(R)} ${px(B)} ${px(L)} round 0 0 ${px(r / s)} ${px(r / s)})`; }
        const b = bar.current!, bh2 = tall ? 36 : 44; b.style.width = px(half * 2); b.style.transform = `translate3d(${px(w / 2 - half)},${px(top - bh2 + 1)},0)`; b.style.height = px(bh2); b.style.opacity = String(1 - go(o, 0.72, 0.98)); name.current!.style.opacity = String(1 - go(o, 0.0, 0.16));
        // the words stand behind the pine and in front of the window's bar, so nothing cuts them; over the photo they take the colour of its far hills
        const base = ty + PINE * bh * s + size * mix(tall ? 0.22 : 0.24, tall ? 0.30 : 0.26, o), y = base - size * lines;
        for (const t of [ink.current!, paleText.current!]) { t.style.fontSize = px(size); t.style.transform = `translate3d(0,${px(y)},0)`; }
        const edge = Math.max(0, w / 2 - half); pale.current!.style.clipPath = `inset(${px(Math.max(0, top))} ${px(edge)} 0 ${px(edge)})`; ink.current!.style.clipPath = `inset(-20% 0 ${px(Math.max(-40, y + size * lines - top))} 0)`;
        const n = go(e, 1.62, 1.95); note.current!.style.opacity = String(n); note.current!.style.transform = `translate3d(0,${((1 - n) * 36).toFixed(1)}px,0)`; note.current!.style.visibility = n < 0.01 ? "hidden" : ""; shade.current!.style.opacity = String(n);
        const under = clamp(e - 2.6); stage.current!.style.transform = under ? `translate3d(0,${px(-under * h * 0.16)},0)` : ""; veil.current!.style.opacity = String(under * 0.55); // the next part comes up over it
    });

    return (
        <section ref={sec} className="peak sheet" aria-labelledby="peak-title">
            <div ref={stage} className="peak-stage">
                <div ref={bar} aria-hidden className="peak-bar"><i /><i /><i /><b ref={name}>Cloud Pavilion</b></div>
                <div ref={far} className="peak-pic"><picture><source media="(max-width: 767px)" srcSet="/world/peak-s.webp" /><img src="/world/peak.webp" alt="A pine on a granite peak in Jiangxi, from the Cloud Pavilion site" loading="lazy" decoding="async" /></picture><i className="peak-mist" /><i className="peak-mist is-second" /></div>
                <h2 id="peak-title" ref={ink} className="peak-word display text-ink"><span>And </span><span>websites.</span></h2>
                <div ref={pale} aria-hidden className="absolute inset-0"><span ref={paleText} className="peak-word display is-far"><span>And </span><span>websites.</span></span></div>
                <div ref={near} aria-hidden className="peak-pic"><picture><source media="(max-width: 767px)" srcSet="/world/peak-front-s.webp" /><img src="/world/peak-front.webp" alt="" loading="lazy" decoding="async" /></picture></div>
                <div ref={shade} aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
                <div ref={note} className="peak-note text-white">
                    <h3 className="display text-[2.1rem] leading-none tab:text-[3rem] side:text-[2rem] desk:text-[3.2rem]">Cloud Pavilion</h3>
                    <p className="mt-3 max-w-[27rem] text-[17px] leading-[1.5] tab:text-[20px] side:text-[15px] desk:text-[20px]">Private journeys through Jiangxi, China. The whole site speaks English, French, Arabic and Chinese.</p>
                    <p className="mt-5 flex flex-wrap gap-3"><a href="https://hatimhtm.github.io/china-global-travel/" target="_blank" rel="noopener noreferrer" className="btn btn-white">Visit the site <span className="dot"><ArrowUpRight size={15} weight="bold" /></span></a><Link href="/work/china-global-travel" className="btn peak-quiet">How I built it</Link></p>
                </div>
                <div ref={veil} aria-hidden className="pointer-events-none absolute inset-0 bg-black opacity-0" />
            </div>
        </section>
    );
}
