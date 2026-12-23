import type { ComponentType, MutableRefObject, ReactNode } from "react";
import type { Frame } from "@/components/world/useScrub";

/** what the page tells its world on every drawn frame. p: the whole page, 0 to 1. a: the opening, 0 to 1. q: what follows the opening, 0 to 1 */
export type Tick = MutableRefObject<((p: number, a: number, q: number, f: Frame) => void) | null>;
export type Set<S> = (next: (s: S) => S) => void;
/** One project's own life. World stands behind the whole page. Screen is what the phone shows. Try is what the visitor can do beside it. */
export type Life<S> = { first: S; World: ComponentType<{ s: S; tick: Tick }>; Screen?: ComponentType<{ s: S; set: Set<S> }>; /** a page that opens its own way: this stands where the device would */ Open?: ComponentType<{ s: S; set: Set<S>; tick: Tick }>; /** what stands in front of the story, at the foot of the window */ Front?: ComponentType<{ s: S; set: Set<S>; tick: Tick }>; /** it can be pressed, so it is not hidden from a screen reader */ frontLive?: boolean; Window?: string; /** other screens, each with one line */ shots?: { src?: string; /** the part of a window worth seeing on a phone */ ph?: string; node?: ReactNode; say: string; /** a window, not a phone */ wide?: boolean }[]; Try?: ComponentType<{ s: S; set: Set<S> }>; /** a page that is not one project's story: this stands in its place */ Body?: ComponentType };

const left = new WeakMap<Element, number>();
/** the page writes down how far it still goes after its opening lets go, whenever its shape changes */
export const measured = (page: Element, n: number) => { left.set(page, n); };
/** that distance, read from the note: asking the browser for it on every frame would make it lay the page out twice */
export const travel = (page: HTMLElement) => left.get(page) ?? page.offsetHeight - page.querySelector<HTMLElement>(".case-stage")!.offsetHeight;

type Size = { top: number; left: number; high: number; wide: number };
const sizes = new Map<HTMLElement, Size>(); let watch: ResizeObserver | null = null;
const read = (el: HTMLElement): Size => ({ top: el.offsetTop, left: el.offsetLeft, high: el.offsetHeight, wide: el.offsetWidth });
/** where a block stands and how big it is, for a scene that asks on every frame: measured once, and again only when something changed its size */
export const sized = (el: HTMLElement): Size => {
    const known = sizes.get(el); if (known) return known;
    watch ??= new ResizeObserver(() => sizes.forEach((_, e) => { if (e.isConnected) Object.assign(sizes.get(e)!, read(e)); else { sizes.delete(e); watch!.unobserve(e); } }));
    const now = read(el); sizes.set(el, now); watch.observe(el); return now;
};

/** On a phone, a quick swipe up or down that starts on this still scrolls the page; a finger that rests a moment, or goes sideways, holds it. Needs `touch-action: pan-y`. */
export function gently(el: HTMLElement, rest = 130) {
    let x = 0, y = 0, t = 0, mine: boolean | null = null;
    const start = (e: TouchEvent) => { x = e.touches[0].clientX; y = e.touches[0].clientY; t = e.timeStamp; mine = null; };
    const move = (e: TouchEvent) => { if (mine === null) { const dx = Math.abs(e.touches[0].clientX - x), dy = Math.abs(e.touches[0].clientY - y); if (dx + dy < 3) return; mine = e.timeStamp - t > rest || dx > dy; } if (mine && e.cancelable) e.preventDefault(); };
    el.addEventListener("touchstart", start, { passive: true }); el.addEventListener("touchmove", move, { passive: false });
    return () => { el.removeEventListener("touchstart", start); el.removeEventListener("touchmove", move); };
}

/** For a scene that fills the phone: a thumb going up or down, even at a slant or after a rest, always scrolls the page. Only one finger that sets off clearly sideways may drag. Ask `mine()` before anything moves. */
export function sideways(el: HTMLElement) {
    let x = 0, y = 0, own: boolean | null = null;
    const start = (e: TouchEvent) => { x = e.touches[0].clientX; y = e.touches[0].clientY; own = e.touches.length === 1 ? null : false; };
    const move = (e: TouchEvent) => { if (own === null) { const dx = Math.abs(e.touches[0].clientX - x), dy = Math.abs(e.touches[0].clientY - y); if (dx < 6 && dy < 6) return; own = e.touches.length === 1 && dx > dy * 1.8; } if (own && e.cancelable) e.preventDefault(); };
    el.addEventListener("touchstart", start, { passive: true }); el.addEventListener("touchmove", move, { passive: false });
    return { mine: () => own === true, off: () => { el.removeEventListener("touchstart", start); el.removeEventListener("touchmove", move); } };
}

/** On a phone a slider answers only to a finger that lands on its knob and goes sideways: a thumb that scrolls across the bar changes nothing. While the page scrolls the slider sleeps; it wakes when the finger lifts. */
export function knobs(page: HTMLElement) {
    let bar: HTMLInputElement | null = null, x = 0, y = 0, was = "", sure = false;
    const sleep = (i: HTMLInputElement) => { i.disabled = true; bar = null; const wake = (e: TouchEvent) => { if (e.touches.length) return; i.disabled = false; removeEventListener("touchend", wake); removeEventListener("touchcancel", wake); }; addEventListener("touchend", wake); addEventListener("touchcancel", wake); };
    const start = (e: TouchEvent) => { const i = e.target as HTMLInputElement; bar = null; if (i.type !== "range" || i.disabled) return; x = e.touches[0].clientX; y = e.touches[0].clientY; sure = false; was = i.value; const r = i.getBoundingClientRect(), k = Math.min(r.height, 64), at = r.left + k / 2 + ((+i.value - +i.min) / (+i.max - +i.min)) * (r.width - k); if (Math.abs(x - at) > k / 2 + 14) sleep(i); else bar = i; };
    const move = (e: TouchEvent) => { if (!bar || sure) return; const dx = Math.abs(e.touches[0].clientX - x), dy = Math.abs(e.touches[0].clientY - y); if (dx + dy < 3) return; sure = true; if (dy <= dx) return; const i = bar; sleep(i); if (i.value !== was) { /* the browser had already moved it: put it back */ Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(i, was); i.dispatchEvent(new Event("input", { bubbles: true })); } };
    page.addEventListener("touchstart", start, { capture: true, passive: true }); page.addEventListener("touchmove", move, { capture: true, passive: true });
    return () => { page.removeEventListener("touchstart", start, true); page.removeEventListener("touchmove", move, true); };
}

/** On a short computer window (a laptop, with the browser's own bars) the part to try is made a little smaller, so it stays between the menu and the foot of the window instead of sliding under either. */
export function fitted(t: HTMLElement | null, tall: boolean) {
    if (!t) return; const H = window.innerHeight, h = t.offsetHeight; t.style.scale = t.style.transformOrigin = "";
    if (tall || !h) return;
    const up = (getComputedStyle(t).translate.split(" ")[1] ?? "0px"), T = t.offsetTop + (up.endsWith("%") ? (parseFloat(up) / 100) * h : parseFloat(up)), lo = 104, hi = H * (parseFloat(getComputedStyle(t).getPropertyValue("--foot")) || 1) - 22; if (T < 2 && h > H * 0.97) return; // it is the whole window on purpose
    if (T >= lo && T + h <= hi) return;
    const s = Math.max(0.6, Math.min(0.98, (hi - lo) / h)), at = Math.max(lo, Math.min(hi - h * s, T + (h - h * s) / 2)); // the one point it shrinks towards puts its top exactly there
    t.style.scale = s.toFixed(4); t.style.transformOrigin = `0 ${((at - T) / (1 - s)).toFixed(1)}px`;
}
