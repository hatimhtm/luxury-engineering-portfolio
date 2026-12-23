"use client";

import { useRef } from "react";
import { clamp } from "@/components/world/story";
import { useScrub } from "@/components/world/useScrub";
import { useTone } from "@/components/world/useTone";

/** One sentence, with the three small things it talks about standing between its words. Each does its job as it is read. */
const PARTS: (string | { t: "price" | "code" | "pass" })[] = ["I care about the parts people never notice: a paywall that says", { t: "price" }, "exactly what it charges, an AI that can't invent", { t: "code" }, "a billing code, a release that passes", { t: "pass" }, "App Review."];
export default function Care() {
    const root = useRef<HTMLDivElement>(null), all = useRef<HTMLElement[]>([]); useTone(root, "care", () => "light");
    useScrub(root, 1.5, (e, f) => { const l = all.current, n = l.length, h = root.current!.offsetHeight / f.h, u = clamp((e - 0.3) / (0.5 + h * 0.16)) * (n + 2); l.forEach((x, i) => { const on = u > i + 0.5; if ((x.dataset.on === "1") !== on) x.dataset.on = on ? "1" : "0"; }); });
    let k = 0; const ref = (i: number) => (n: HTMLElement | null) => { if (n) all.current[i] = n; };
    return (
        <section className="care"><div ref={root} className="care-in"><p className="display">{PARTS.flatMap((p, q) => typeof p === "string" ? p.split(" ").map((w, i) => { const id = k++; return <span key={`${q}-${i}`} ref={ref(id)} className="care-w">{w} </span>; }) : [(() => { const id = k++; return <span key={q} ref={ref(id)} className={`care-o is-${p.t}`} aria-hidden>{p.t === "price" ? <><i>4.99</i><i>9.99</i></> : p.t === "code" ? <><i>97?30</i><i>97530</i></> : <svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" /><path d="M14 25l7 7 14-15" pathLength={1} /></svg>}</span>; })(), " "])}</p></div></section>
    );
}
