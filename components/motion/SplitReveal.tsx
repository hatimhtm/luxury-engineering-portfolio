"use client";

import { motion } from "framer-motion";
import { useCalm } from "@/components/motion/useCalm";

type Props = { text: string; as?: "h1" | "h2" | "h3" | "p"; className?: string; delay?: number; id?: string };

/**
 * A heading that rises word by word from behind a mask. The page's own title (h1) does it in plain CSS, so it plays with the first
 * paint and never waits for a script; the others play when they scroll into view.
 */
export default function SplitReveal({ text, as = "h2", className = "", delay = 0, id }: Props) {
    const reduce = useCalm();
    const words = text.split(" ");
    const mask = "inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] align-top"; // room for the tails of g and y
    if (as === "h1") {
        return (
            <h1 id={id} className={className} aria-label={text}>
                {words.map((w, i) => (
                    <span key={i} aria-hidden className={mask}>
                        <span className="rise-word" style={{ animationDelay: `${delay + i * 0.055}s` }}>{w}{i < words.length - 1 ? "\u00a0" : ""}</span>
                    </span>
                ))}
            </h1>
        );
    }
    const Tag = motion[as];
    return (
        <Tag id={id} className={className} initial="hidden" whileInView="shown" viewport={{ once: true, amount: 0.4 }} aria-label={text}>
            {words.map((w, i) => (
                <span key={i} aria-hidden className={mask}>
                    <motion.span
                        key={reduce ? "still" : "moves"}
                        className="inline-block"
                        variants={reduce ? { hidden: { y: 0, rotate: 0 }, shown: { y: 0, rotate: 0 } } : { hidden: { y: "105%", rotate: 4 }, shown: { y: "0%", rotate: 0 } }}
                        transition={{ duration: 0.85, delay: delay + i * 0.055, ease: [0.23, 1, 0.32, 1] }}
                    >
                        {w}
                        {i < words.length - 1 ? "\u00a0" : ""}
                    </motion.span>
                </span>
            ))}
        </Tag>
    );
}
