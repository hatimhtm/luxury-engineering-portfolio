"use client";

import dynamic from "next/dynamic";
import type { Case as Text } from "@/lib/cases";
import Case from "./Case";

type P = { text: Text; next: Text };
/** each page brings only its own code */
const PAGES: Record<string, ReturnType<typeof dynamic<P>>> = {
    gopilates: dynamic<P>(() => import("./p/gopilates").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    estelle: dynamic<P>(() => import("./p/estelle").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    tubig: dynamic<P>(() => import("./p/tubig").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    sunz: dynamic<P>(() => import("./p/sunz").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    "night-market-tycoon": dynamic<P>(() => import("./p/night-market-tycoon").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    practicesync: dynamic<P>(() => import("./p/practicesync").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    vivi: dynamic<P>(() => import("./p/vivi").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    "china-global-travel": dynamic<P>(() => import("./p/china-global-travel").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    "nota-parfum": dynamic<P>(() => import("./p/nota-parfum").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    lumi: dynamic<P>(() => import("./p/lumi").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    "mcallister-gallery": dynamic<P>(() => import("./p/mcallister-gallery").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    lorani: dynamic<P>(() => import("./p/lorani").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    tryit: dynamic<P>(() => import("./p/tryit").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    click2minimize: dynamic<P>(() => import("./p/click2minimize").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    "drivers-seat": dynamic<P>(() => import("./p/drivers-seat").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    gymbro: dynamic<P>(() => import("./p/gymbro").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    kinetic: dynamic<P>(() => import("./p/kinetic").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    "article-iii": dynamic<P>(() => import("./p/article3").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    "maison-brume": dynamic<P>(() => import("./p/maison-brume").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    adpulse: dynamic<P>(() => import("./p/adpulse").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    pause: dynamic<P>(() => import("./p/pause").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    fader: dynamic<P>(() => import("./p/fader").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    eli: dynamic<P>(() => import("./p/eli").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    relay: dynamic<P>(() => import("./p/relay").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    deck: dynamic<P>(() => import("./p/deck").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    leadsniper: dynamic<P>(() => import("./p/leadsniper").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    viralos: dynamic<P>(() => import("./p/viralos").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    "hope-hr": dynamic<P>(() => import("./p/hopehr").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    "hope-ledger": dynamic<P>(() => import("./p/hopeledger").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    "china-global-study": dynamic<P>(() => import("./p/cgs").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    freelane: dynamic<P>(() => import("./p/freelane").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    studioos: dynamic<P>(() => import("./p/studioos").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    cloneos: dynamic<P>(() => import("./p/cloneos").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    "vr-screen": dynamic<P>(() => import("./p/vrscreen").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    "openloops-approvals": dynamic<P>(() => import("./p/openloops").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    boxcalc: dynamic<P>(() => import("./p/boxcalc").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    mendil: dynamic<P>(() => import("./p/mendil").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
    workshop: dynamic<P>(() => import("./p/workshop").then((m) => { const Page = (p: P) => <Case {...p} life={m.default} />; return Page; })),
};
export default function CasePage({ text, next }: P) { const Page = PAGES[text.slug]; return Page ? <Page text={text} next={next} /> : null; }
