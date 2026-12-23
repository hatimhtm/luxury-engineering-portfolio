"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "@phosphor-icons/react";
import { MotionSwitch } from "@/components/ui/Motion";
import { useTone } from "@/components/world/useTone";
import { clamp } from "@/components/world/story";
import { useScrub } from "@/components/world/useScrub";
import { BOOK_CALL, EMAIL, GITHUB, LINKEDIN } from "@/lib/site";

const PAGES = [["Work", "/work"], ["Films", "/reel"], ["About", "/about"], ["Services", "/services"], ["Stack", "/stack"], ["Contact", "/contact"]] as const;
const NAME = ["Hatim", "El Hassak"] as const;

/** The end of every page: a dark sheet that comes up over it, with the name standing up out of its lower edge. */
export default function SiteFooter() {
    const foot = useRef<HTMLElement>(null), letters = useRef<(HTMLElement | null)[]>([]), cat = useRef<HTMLButtonElement>(null);
    const [copied, setCopied] = useState(false), [clock, setClock] = useState(""), [shy, setShy] = useState(false);

    useScrub(foot, 9, (e, { h }) => {
        const all = letters.current, q = (e * h) / foot.current!.offsetHeight, n = all.length; // 1 when the page has ended
        all.forEach((l, i) => { const k = 1 - (1 - clamp((q - 0.44 - (i / n) * 0.2) / 0.32)) ** 3; l!.style.transform = `translate3d(0,${((1 - k) * 104).toFixed(2)}%,0)`; });
        cat.current?.style.setProperty("--up", String(1 - (1 - clamp((q - 0.4) / 0.3)) ** 3));
    });
    useTone(foot, "foot", () => "dark");
    useEffect(() => { const tell = () => setClock(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Manila" }).format(new Date())); tell(); const id = window.setInterval(tell, 15000); return () => window.clearInterval(id); }, []);
    useEffect(() => { if (!copied) return; const id = window.setTimeout(() => setCopied(false), 2200); return () => window.clearTimeout(id); }, [copied]);
    useEffect(() => { if (!shy) return; const id = window.setTimeout(() => setShy(false), 1500); return () => window.clearTimeout(id); }, [shy]);
    const copy = () => { navigator.clipboard?.writeText(EMAIL).then(() => setCopied(true)).catch(() => {}); };

    let at = 0;
    return (
        <footer ref={foot} className="foot sheet">
            {/* Cookie looks over the edge, on Home, where she was met. She does not like to be touched. */}
            <button ref={cat} type="button" aria-label="Cookie the cat" className="foot-cat" data-shy={shy || undefined} onClick={() => setShy(true)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/world/cookie-neutral.svg" alt="" width={340} height={340} loading="lazy" draggable={false} />
            </button>
            <div className="foot-in">
                <nav className="foot-pages display" aria-label="Footer">
                    {PAGES.map(([name, href]) => <Link key={href} href={href}>{name}</Link>)}
                </nav>
                <div className="foot-reach">
                    <p className="foot-mail"><a href={`mailto:${EMAIL}`}>{EMAIL}</a><button type="button" onClick={copy} aria-label="Copy the e-mail address" data-done={copied || undefined}><Copy size={18} /><Check size={18} weight="bold" /></button></p>
                    <p className="sr-only" aria-live="polite">{copied ? "Copied" : ""}</p>
                    <p className="foot-links"><a href={BOOK_CALL} target="_blank" rel="noopener noreferrer">Book a call</a><a href={GITHUB} target="_blank" rel="noopener noreferrer">GitHub</a><a href={LINKEDIN} target="_blank" rel="noopener noreferrer">LinkedIn</a></p>
                    <p className="foot-clock">{clock ? `It is ${clock} here in the Philippines.` : "I work from the Philippines."}</p>
                </div>
            </div>
            <p className="foot-name display" aria-label="Hatim El Hassak">
                {NAME.map((word) => <span key={word} aria-hidden className="foot-word">{word.split("").map((c) => { const i = at++; return <i key={i} ref={(l) => { letters.current[i] = l; }}>{c === " " ? "\u00a0" : c}</i>; })}</span>)}
            </p>
            <p className="foot-small"><span>© 2026 Hatim El Hassak</span><MotionSwitch /></p>
        </footer>
    );
}
