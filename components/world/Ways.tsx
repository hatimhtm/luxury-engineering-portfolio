"use client";

import Link from "next/link";
import { useRef } from "react";
import { ArrowRight } from "@phosphor-icons/react";
import ScrubText from "@/components/motion/ScrubText";
import { clamp } from "./story";
import { useScrub } from "./useScrub";

const WAYS = [["A whole app", "From the first screen to the App Store and Google Play."], ["Inside your team", "In your code and your tools, with a written update every day."], ["One clear job", "A feature, a fix, an audit. One result, and a date before I start."]] as const;

/** Type only: who he is in one line, then the three ways to work together. Each fills with ink as it passes the middle of the window. */
export default function Ways() {
    const sec = useRef<HTMLElement>(null), list = useRef<HTMLDivElement>(null), rows = useRef<(HTMLAnchorElement | null)[]>([]);
    useScrub(sec, 9, (e, { h }) => {
        const y0 = h - e * h; // where the section's top edge stands in the window now
        rows.current.forEach((r) => { if (!r) return; const mid = y0 + list.current!.offsetTop + r.offsetTop + r.offsetHeight / 2, k = clamp((h * 0.86 - mid) / (h * 0.34)); r.style.setProperty("--ink-in", `${(k * 112 - 6).toFixed(2)}%`); r.style.setProperty("--move", `${((1 - k) * 5).toFixed(2)}vw`); r.style.setProperty("--on", String(clamp((k - 0.55) / 0.45))); });
    });
    return (
        <section ref={sec} className="ways relative mx-auto max-w-[1360px] px-5 md:px-10" aria-label="How to work together">
            <ScrubText className="display max-w-[15em] text-[2.5rem] leading-[1.06] text-ink tab:text-[3.9rem] side:text-[2.6rem] desk:text-[clamp(3.4rem,5.2vw,5.4rem)]" text="I'm Hatim. One person for all of it: the idea, the screens, the code and the release." />
            <p className="mt-6"><Link href="/about" className="link text-[17px] desk:text-[19px]">About me</Link></p>
            <div ref={list} className="ways-list">
                {WAYS.map(([title, body], i) => (
                    <Link key={title} href="/services" ref={(r) => { rows.current[i] = r; }} className="ways-row group">
                        <span className="ways-title display">{title}</span>
                        <span className="ways-body"><span>{body}</span><ArrowRight aria-hidden size={26} className="ways-arrow" /></span>
                    </Link>
                ))}
            </div>
        </section>
    );
}
