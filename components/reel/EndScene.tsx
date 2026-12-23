"use client";

import { useRef, type ReactNode } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useTone } from "@/components/world/useTone";
import { useCalm } from "@/components/motion/useCalm";

/** The end of the Films page: the same set after hours, only its own lamps on, with the invitation standing above it. */
export default function EndScene({ children }: { children: ReactNode }) {
    const ref = useRef<HTMLElement>(null);
    const reduce = useCalm();
    useTone(ref, "end", () => "dark");
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
    const y = useTransform(scrollYProgress, [0, 1], ["9%", "0%"]);
    return (
        <section ref={ref} className="end-scene" aria-labelledby="end-title">
            <div className="relative z-10 mx-auto max-w-[1280px] px-5 pt-20 md:px-10 md:pt-28">{children}</div>
            <motion.div aria-hidden style={reduce ? undefined : { y }} className="end-set">
                <picture>
                    <source media="(max-width: 767px)" srcSet="/work/stage/still-tall-night-open.webp" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/work/stage/still-wide-night-open.webp" alt="" loading="lazy" className="h-full w-full object-cover object-top" />
                </picture>
            </motion.div>
        </section>
    );
}
