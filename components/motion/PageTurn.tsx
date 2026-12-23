"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

type Turning = Document & { startViewTransition?: (update: () => Promise<void>) => { finished: Promise<void>; ready: Promise<void> } };

/**
 * Turns the page. A project opens out of the icon that was pressed, the way an app does; a pressed picture travels to the top of
 * its case study; leaving a project for the Work page or Home closes it like an app; every other page comes up as a sheet. The browser does it (View Transitions); one that can't simply changes the page.
 */
export default function PageTurn() {
    const router = useRouter();
    const path = usePathname();
    const arrived = useRef<(() => void) | null>(null);

    useLayoutEffect(() => {
        arrived.current?.();
        arrived.current = null;
    }, [path]);

    useEffect(() => {
        const doc = document as Turning, calm = window.matchMedia("(prefers-reduced-motion: reduce)");
        const press = (e: MouseEvent) => {
            if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || arrived.current) return;
            const a = (e.target as Element | null)?.closest?.("a");
            if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
            const to = new URL(a.href);
            if (to.origin !== location.origin || to.pathname === location.pathname) return;
            e.preventDefault();
            // Next sends a new page to the top by itself, but only once all of it has come in: up to four seconds late, on a reader who is already on his way down. The top is reached here, at the turn, and never again.
            const where = to.pathname + to.search + to.hash, how = { scroll: !!to.hash };
            if (!doc.startViewTransition || calm.matches) { arrived.current = () => { if (!to.hash) window.scrollTo({ top: 0, behavior: "instant" }); }; router.push(where, how); return; }
            const from = a.querySelector<HTMLElement>("[data-picture]");
            const r = from?.getBoundingClientRect();
            const flies = !!from && !!r && r.bottom > 0 && r.top < innerHeight && to.pathname.startsWith("/work/");
            const icon = !flies && to.pathname.startsWith("/work/") ? a.querySelector<HTMLElement>('[style*="icons.webp"]') ?? (a.matches('[style*="icons.webp"]') ? a : null) : null, root = document.documentElement;
            let lead: HTMLElement | null = null;
            if (icon) {
                const b = icon.getBoundingClientRect(), W = innerWidth, H = innerHeight, m = Math.min(W, H), k = b.width / m, cx = (W - m) / 2, set = (n: string, v: string) => root.style.setProperty(n, v);
                set("--turn-from", `translate(${b.left - cx * k}px, ${b.top}px) scale(${k})`); set("--turn-cut", `inset(0px ${cx}px ${H - m}px ${cx}px round ${m * 0.235}px)`); set("--turn-icon", `translate(${cx - b.left}px, ${-b.top}px) scale(${1 / k})`);
                icon.style.setProperty("view-transition-name", "icon");
            }
            if (flies) from.style.setProperty("view-transition-name", "picture");
            // the name and the device go along with the ground they stand on
            const goes = (box: ParentNode | null | undefined) => Array.from(box?.querySelectorAll<HTMLElement>("[data-travel]") ?? []).filter((n) => { for (let p: HTMLElement | null = n; p && p !== box; p = p.parentElement) if (+getComputedStyle(p).opacity < 0.1) return false; return n.offsetWidth > 0; }).map((n) => { n.style.setProperty("view-transition-name", n.dataset.travel!); return n; });
            let gone = flies ? goes(a) : [];
            const menu = a.closest("[data-menu]"), bands = menu ? Array.from(menu.querySelectorAll<HTMLElement>("[data-band]")) : [], me = a.getBoundingClientRect();
            bands.forEach((n, i) => { const above = n.getBoundingClientRect().top < me.top - 1; n.style.setProperty("view-transition-name", `band-${i}`); root.style.setProperty(`--b${i}`, n === a ? "0px" : above ? `${-me.top - 90}px` : `${innerHeight - me.bottom + 4}px`); root.style.setProperty(`--f${i}`, n === a ? "0" : "1"); });
            document.documentElement.dataset.turn = a.closest("[data-menu]") ? "menu" : flies ? "picture" : icon ? "icon" : location.pathname.startsWith("/work/") && /^\/(work)?$/.test(to.pathname) ? "close" : "page"; // the phone menu rolls up straight onto the new page
            const turn = doc.startViewTransition(async () => {
                await new Promise<void>((done) => {
                    arrived.current = done;
                    router.push(where, how);
                    window.setTimeout(done, 1200); // a slow line never holds the page still for longer
                });
                from?.style.removeProperty("view-transition-name"); icon?.style.removeProperty("view-transition-name"); bands.forEach((n) => n.style.removeProperty("view-transition-name")); root.dataset.turned = "";
                // the address changes before the page is there: wait for it, or the turn shows an empty page with its footer
                for (let n = 0; n < 60 && (document.querySelector("main")?.offsetHeight ?? 0) < innerHeight * 0.8; n++) await new Promise((r) => setTimeout(r, 16));
                if (!to.hash) window.scrollTo({ top: 0, behavior: "instant" });
                lead = flies ? document.querySelector<HTMLElement>("[data-lead]") : null;
                lead?.style.setProperty("view-transition-name", "picture");
                if (lead) { lead.dataset.lead = "flown"; gone.forEach((n) => n.style.removeProperty("view-transition-name")); gone = goes(lead.parentElement?.querySelector(".case-held")); } // it is already there: no second entrance
            });
            const end = () => { delete root.dataset.turn; delete root.dataset.turned; lead?.style.removeProperty("view-transition-name"); from?.style.removeProperty("view-transition-name"); icon?.style.removeProperty("view-transition-name"); gone.forEach((n) => n.style.removeProperty("view-transition-name")); arrived.current = null; };
            turn.finished.then(end, end);
            turn.ready.catch(() => {});
        };
        // the page is fetched the moment the finger lands, so the turn has it when the finger lifts
        const ready = (e: PointerEvent) => { const a = (e.target as Element | null)?.closest?.("a"); if (a && a.origin === location.origin && a.pathname !== location.pathname && !a.hasAttribute("download")) router.prefetch(a.pathname); };
        window.addEventListener("click", press, true); window.addEventListener("pointerdown", ready, { capture: true, passive: true });
        return () => { window.removeEventListener("click", press, true); window.removeEventListener("pointerdown", ready, { capture: true }); };
    }, [router]);

    return null;
}
