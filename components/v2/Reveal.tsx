"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { useCalm } from "@/components/motion/useCalm";

/** Content rises in once as it enters the viewport. `now` is for the top of a page: plain CSS, so it never waits for a script. Static for reduced motion. */
export default function Reveal({ children, delay = 0, className, now = false, y = 22 }: { children: ReactNode; delay?: number; className?: string; now?: boolean; y?: number }) {
    const reduce = useCalm();
    if (now) return <div className={`rise ${className ?? ""}`} style={{ animationDelay: `${delay}s` }}>{children}</div>;
    return (
        <motion.div
            className={className}
            initial={reduce ? false : { opacity: 0, y }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
        >
            {children}
        </motion.div>
    );
}
