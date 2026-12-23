"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { useTone } from "@/components/world/useTone";
import SplitReveal from "@/components/motion/SplitReveal";

/** One kind of film on its own ground, with its name written large above it. The menu takes the ground's light. */
export default function Band({ id, name, line, ground, light = false, beside = false, children }: { id: string; name: string; line: string; ground: string; light?: boolean; beside?: boolean; children: ReactNode }) {
    const root = useRef<HTMLElement>(null);
    useTone(root, `band-${id}`, () => (light ? "light" : "dark"));
    return <section ref={root} id={id} className={`band${light ? " is-light" : ""}${beside ? " is-beside" : ""}`} style={{ ["--ground" as string]: ground } as CSSProperties}><header><SplitReveal text={name} className="display" /><p>{line}</p></header>{children}</section>;
}
