"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Moon, Sun } from "@phosphor-icons/react";
import LiquidGlass from "@/components/glass/LiquidGlass";
import { markClass, markStyle, useMark } from "@/components/motion/useMark";
import { useTheme } from "@/components/ui/ThemeProvider";
import { over } from "@/components/world/over";
import { BOOK_CALL } from "@/lib/site";
import { useCalm } from "@/components/motion/useCalm";

const LINKS = [
    { href: "/work", label: "Work", pic: "work", ground: "#f6f5f1" },
    { href: "/reel", label: "Films", pic: "reel", ground: "#c9c6c3" },
    { href: "/about", label: "About", pic: "about", ground: "#ff5c38" },
    { href: "/services", label: "Services", pic: "services", ground: "#ffc4d6" },
    { href: "/stack", label: "Stack", pic: "stack", ground: "#14161f" },
    { href: "/contact", label: "Contact", pic: "contact", ground: "#a9c8ff" },
];

export default function SiteNav() {
    const { theme, toggleTheme } = useTheme();
    const path = usePathname();
    const [open, setOpen] = useState(false);
    const reduce = useCalm();
    useEffect(() => setOpen(false), [path]);
    const links = useRef<HTMLDivElement>(null);
    const here = useMark(links, "[aria-current]", path); // the grey pill slides to the page you are on
    // the six pictures are there before the menu is, on the screens that have it
    useEffect(() => { if (innerWidth >= 1024) return; const id = window.setTimeout(() => LINKS.forEach((l) => { new Image().src = `/world/menu/${l.pic}.webp`; }), 1800); return () => window.clearTimeout(id); }, []);
    useEffect(() => {
        over("menu", open ? "light" : ""); if (!open) return;
        document.documentElement.style.overflow = "hidden";
        const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
        window.addEventListener("keydown", key);
        return () => { document.documentElement.style.overflow = ""; window.removeEventListener("keydown", key); };
    }, [open]);

    return (
        <header className="site-bar fixed inset-x-0 top-0 z-50 px-3 pt-3 md:pt-5">
            <LiquidGlass as="nav" aria-label="Main" radius={999} bezel={12} strength={16} frost={12} tint="var(--gt-hi)" className="mx-auto flex w-full max-w-[1120px] items-center gap-2 py-2 pl-5 pr-2">
                <Link href="/" className="display whitespace-nowrap text-[18px] font-semibold tracking-[-0.01em] text-ink md:text-[19px]">
                    Hatim El Hassak
                </Link>
                <div ref={links} className="relative ml-auto hidden items-center gap-1 lg:flex">
                    {here && <span aria-hidden className={`${markClass} bg-ink/[0.07]`} style={markStyle(here)} />}
                    {LINKS.map((l) => {
                        const active = path === l.href || (l.href !== "/" && path.startsWith(l.href));
                        return (
                            <Link key={l.href} href={l.href} aria-current={active ? "page" : undefined} className={`relative rounded-full px-3.5 py-2 text-[15px] font-medium transition-colors hover:text-ink ${active ? "text-ink" : "text-ink2"} ${active && !here ? "bg-ink/[0.07]" : ""}`}>
                                <span className="relative">{l.label}</span>
                            </Link>
                        );
                    })}
                </div>
                <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
                    className="ml-auto grid h-10 w-10 place-items-center rounded-full text-ink2 transition-colors hover:bg-ink/5 hover:text-ink lg:ml-1"
                >
                    {theme === "light" ? <Moon size={18} weight="bold" /> : <Sun size={18} weight="bold" />}
                </button>
                <a href={BOOK_CALL} target="_blank" rel="noopener noreferrer" className="btn btn-accent hidden sm:inline-flex">
                    Book a call
                    <span className="dot"><ArrowUpRight size={15} weight="bold" /></span>
                </a>
                <button
                    type="button"
                    onClick={() => setOpen((o) => !o)}
                    aria-label={open ? "Close menu" : "Open menu"}
                    aria-expanded={open}
                    className="relative grid h-11 w-11 place-items-center rounded-full lg:hidden"
                >
                    <span className={`absolute h-[2px] w-[18px] rounded-full bg-ink transition-transform duration-300 ease-out ${open ? "rotate-45" : "-translate-y-[4px]"}`} />
                    <span className={`absolute h-[2px] w-[18px] rounded-full bg-ink transition-transform duration-300 ease-out ${open ? "-rotate-45" : "translate-y-[4px]"}`} />
                </button>
            </LiquidGlass>

            <AnimatePresence>
                {open && (
                    // the bar opens into six bands, each the colour of its page with the thing that stands on it; the pressed one opens into its page
                    <motion.nav key="menu" aria-label="Menu" data-menu="" className="bands" initial="shut" animate="open" exit="shut">
                        {LINKS.map((l, i) => { const active = path === l.href || path.startsWith(`${l.href}/`); return (
                            <motion.div key={l.href} style={{ zIndex: 9 - i }} variants={reduce ? { shut: { opacity: 0 }, open: { opacity: 1 } } : { shut: { transform: `translateY(${-(i + 1) * 101}%)`, transition: { duration: 0.36, ease: [0.5, 0, 0.2, 1] } }, open: { transform: "translateY(0%)", transition: { duration: 0.62, delay: i * 0.012, ease: [0.32, 0.72, 0, 1] } } }}>
                                <Link href={l.href} aria-current={active ? "page" : undefined} onClick={() => path === l.href && setOpen(false)} data-band className={`is-${l.pic}`} style={{ backgroundColor: l.ground }}>
                                    <i aria-hidden style={{ backgroundImage: `url(/world/menu/${l.pic}.webp)` }} /><span className="display">{l.label}</span>{active && <small>You&rsquo;re here</small>}
                                </Link>
                            </motion.div>); })}
                        <motion.div className="bands-call" style={{ zIndex: 1 }} variants={reduce ? { shut: { opacity: 0 }, open: { opacity: 1 } } : { shut: { transform: "translateY(-1100%)", transition: { duration: 0.36, ease: [0.5, 0, 0.2, 1] } }, open: { transform: "translateY(0%)", transition: { duration: 0.62, delay: 0.07, ease: [0.32, 0.72, 0, 1] } } }}>
                            <a href={BOOK_CALL} target="_blank" rel="noopener noreferrer" data-band>Book a call <ArrowUpRight size={20} weight="bold" aria-hidden /></a>
                        </motion.div>
                    </motion.nav>
                )}
            </AnimatePresence>
        </header>
    );
}
