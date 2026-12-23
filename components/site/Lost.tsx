"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTone } from "@/components/world/useTone";

/** Nothing here but Cookie, who looks out of the zero, follows the pointer and ducks when she is touched. */
export default function Lost({ title, say, children }: { title: string; say: string; children?: ReactNode }) {
    const root = useRef<HTMLDivElement>(null), cat = useRef<HTMLButtonElement>(null), [shy, setShy] = useState(false);
    useTone(root, "lost", () => "light");
    useEffect(() => { if (!shy) return; const id = window.setTimeout(() => setShy(false), 1300); return () => window.clearTimeout(id); }, [shy]);
    useEffect(() => { const look = (e: PointerEvent) => { const el = cat.current; if (!el) return; const r = el.getBoundingClientRect(), x = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (innerWidth / 2))), y = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / (innerHeight / 2))); el.style.setProperty("--x", x.toFixed(3)); el.style.setProperty("--y", y.toFixed(3)); }; addEventListener("pointermove", look, { passive: true }); return () => removeEventListener("pointermove", look); }, []);
    return (
        <div ref={root} className="lost">
            <div className="lost-big display" aria-hidden><span>4</span><button ref={cat} type="button" tabIndex={-1} data-shy={shy || undefined} onClick={() => setShy(true)}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/world/cookie-neutral.svg" alt="" draggable={false} /></button><span>4</span></div>
            <h1 className="display">{title}</h1><p>{say}</p>
            <div className="lost-go">{children}<Link href="/work" className="btn btn-ink">See the work</Link><Link href="/">Home</Link></div>
        </div>
    );
}
