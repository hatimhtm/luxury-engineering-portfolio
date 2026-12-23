"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { hrefOf, iconAt } from "@/components/work4/Fleet";
import { useTone } from "@/components/world/useTone";
import { APPS } from "@/lib/apps";

const STEPS: { y: number; when: string; title: string; place: string; body: string; in: string[] }[] = [
    { y: 2020, when: "2020 to 2022", title: "Freelance web developer", place: "Fiverr, then my own studio, HTM", body: "Where I started: websites for clients on three continents.", in: [] },
    { y: 2022, when: "February 2022 to February 2024", title: "Founding engineer and CTO", place: "Merc", body: "An international recruitment platform, front end and back end, from the first commit.", in: [] },
    { y: 2022, when: "August 2022 to October 2023", title: "Mobile engineer and co-founder", place: "Decode Metrics", body: "An analytics product with dashboards that work offline.", in: [] },
    { y: 2023, when: "November 2023 to December 2026", title: "Lead mobile and full‑stack engineer", place: "ViralFactory, a French app studio", body: "GoPilates on iPhone, Apple Watch and Android, TryIt and Sunz, and the platforms behind them.", in: ["gopilates", "sunz", "tryit", "viralos", "cloneos"] },
    { y: 2026, when: "2026", title: "Healthcare tools", place: "A US therapy practice", body: "Booking across two clinical systems, licences on Mac and Windows, and payments that add up.", in: ["practicesync", "hopehr", "hopeledger"] },
    { y: 2026, when: "Since August 2026", title: "My own apps", place: "iPhone, Android and Mac", body: "Estelle went from decision to the store in eleven days. A water cat, a push-up coach, a scooter dashboard and tools for the Mac came with it.", in: ["estelle", "tubig", "gymbro", "vivi", "relay", "fader"] },
];

/** The years: the number stays and its digits roll while the jobs go by. */
export default function Years() {
    const rows = useRef<(HTMLLIElement | null)[]>([]), [at, set] = useState(0), root = useRef<HTMLElement>(null); useTone(root, "years", () => "dark");
    useEffect(() => { const w = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) set(rows.current.indexOf(e.target as HTMLLIElement)); }), { rootMargin: innerWidth < 960 ? "-46% 0px -53% 0px" : "-52% 0px -47% 0px" }); rows.current.forEach((r) => r && w.observe(r)); return () => w.disconnect(); }, []);
    const digits = String(STEPS[at].y).split("").map(Number);
    return (
        <section ref={root} className="years" aria-labelledby="years-title">
            <div className="years-in">
                <div className="years-big"><h2 id="years-title">How I got here</h2><p className="display" aria-hidden>{digits.map((d, i) => <span key={i}><i style={{ ["--d" as string]: d, ["--i" as string]: 3 - i } as CSSProperties}>{Array.from({ length: 10 }, (_, n) => <b key={n}>{n}</b>)}</i></span>)}</p></div>
                <ol>{STEPS.map((s, i) => <li key={s.title} ref={(n) => { rows.current[i] = n; }} className={i === at ? "is-on" : ""}><p className="years-when">{s.when}</p><h3 className="display">{s.title}</h3><p className="years-place">{s.place}</p><p>{s.body}</p>{s.in.length > 0 && <div>{s.in.map((id) => { const a = APPS.find((x) => x.id === id)!; return <Link key={id} href={hrefOf(a)} aria-label={a.name} title={a.name} style={iconAt(id)} />; })}</div>}</li>)}</ol>
            </div>
        </section>
    );
}
