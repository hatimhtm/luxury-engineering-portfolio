"use client";

import { useEffect, useRef } from "react";
import { ArrowCounterClockwise, Bug, Check, CheckCircle, Sparkle, Trash } from "@phosphor-icons/react";
import { clamp } from "@/components/world/story";
import type { Life, Set, Tick } from "../kit";
import { sized, travel } from "../kit";

const mix = (a: number, b: number, t: number) => a + (b - a) * t, step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** real notes from making this website */
const NOTES: { bug?: boolean; t: string }[] = [{ bug: true, t: "Make the water pour like water" }, { t: "No two pages open the same way" }, { bug: true, t: "Keep the tree behind the name" }, { t: "Give every page something to try" }, { bug: true, t: "Keep the icons off the words" }, { t: "A phone version of its own" }];
type S = { left: number[]; done: number; cut: number; deal: number };
const ALL = [0, 1, 2, 3, 4, 5];

/** at the foot, the cards already filed. They lift one after the other as the page goes by */
function World({ tick }: { s: S; tick: Tick }) {
    const file = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const el = file.current!, page = el.closest<HTMLElement>(".case")!, stage = page.querySelector<HTMLElement>(".case-stage")!, tabs = Array.from(el.children) as HTMLElement[], was = tick.current;
        tick.current = (p, a, q, f) => { was?.(p, a, q, f); const gone = q * travel(page), up = step(0, f.h * 0.7, gone), at = (gone / 170) % (tabs.length + 6) - 3; tabs.forEach((t, i) => { const d = Math.abs(i - at), k = Math.exp(-d * d * 0.42); t.style.transform = `translate3d(0, ${((1 - up) * 130 - k * 46).toFixed(1)}%, 0) rotate(${((i - at) * k * 2.6).toFixed(2)}deg)`; }); };
        return () => { tick.current = was; };
    }, [tick]);
    return <div className="de-room"><div ref={file} className="de-file">{Array.from({ length: 11 }, (_, i) => <i key={i} />)}</div></div>;
}

type Card = { x: number; y: number; r: number; s: number; vx: number; vy: number; vr: number; vs: number; f: number; w: number; h: number; mode: "home" | "held" | "fly" | "gone"; to: number; o: number };
function Open({ s, set, tick }: { s: S; set: Set<S>; tick: Tick }) {
    const root = useRef<HTMLDivElement>(null), now = useRef(s), wake = useRef(() => {}); now.current = s;
    useEffect(() => { wake.current(); }, [s]);
    useEffect(() => {
        const el = root.current!, page = el.closest<HTMLElement>(".case")!, held = page.querySelector<HTMLElement>(".case-held")!, tray = page.querySelector<HTMLElement>(".case-try")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, C = Array.from(el.querySelectorAll<HTMLElement>(".de-card")), T = Array.from(el.querySelectorAll<HTMLElement>(".de-to")), Fr = { a: 0, q: 0, w: innerWidth, h: innerHeight };
        const cards: Card[] = ALL.map(() => ({ x: 0, y: 0, r: 0, s: 1, vx: 0, vy: 0, vr: 0, vs: 0, f: 0, w: 10, h: 10, mode: "home", to: 0, o: 1 })), seat = [0, 0], tr = [0, 0], tv = [0, 0], P = { x: 0, y: 0, lx: 0, ly: 0, vx: 0, vy: 0, t: 0, dx: 0, dy: 0 }; let raf = 0, last = 0, drag = -1, over = -1, deal = now.current.deal, dead = false, seen = true, close = 0, wait = 0, pid = -1, start = { x: 0, y: 0, i: -1 };
        const tall = () => Fr.w < 960;
        /** where a card lives when nobody holds it */
        const slot = (k: number) => { const { w, h } = Fr; if (tall()) { const g = 12, W = (w - 40 - g) / 2, top = sized(tray).top + sized(tray).high + 20, H = clamp((h - top - 40 - g * 2) / 3, 118, 168); return { x: 20 + W / 2 + (k % 2) * (W + g), y: top + H / 2 + Math.floor(k / 2) * (H + g), w: W, h: H }; } const g = 20, side = Math.max(40, (w - 1360) / 2), W = Math.min(212, (w * 0.47 - g * 2) / 3), H = Math.min(W * 1.28, (h - 190) / 2 - g), x0 = w - side - W * 3 - g * 2; return { x: x0 + W / 2 + (k % 3) * (W + g), y: h * 0.54 + (Math.floor(k / 3) - 0.5) * (H + g), w: W, h: H }; };
        const lean = (i: number) => [-1.6, 1.1, -0.7, 1.4, -1.2, 0.8][i];
        const draw = (n: number) => {
            raf = 0; const dt = last ? Math.min(0.034, (n - last) / 1000) : 1 / 60; last = n; const { a: a0, w, h } = Fr, a = calm ? (a0 > 0.5 ? 1 : 0) : a0, st = now.current, small = tall(); let busy = false;
            if (st.deal !== deal) { deal = st.deal; cards.forEach((c, i) => { c.mode = "home"; c.x = w * (small ? 0.5 : 0.76); c.y = h + 260 + i * 90; c.r = (i - 2.5) * 14; c.s = 1; c.o = 1; c.vx = c.vy = c.vr = c.vs = 0; }); }
            // the four letters: a hand of cards, then one deck, then dealt and turned over
            const cw = small ? w * 0.245 : Math.min(w * 0.205, h * 0.44), ch = cw * (small ? 1.62 : 1.36), mx = w / 2, my = h * (small ? 0.57 : 0.47), gather = step(0.04, 0.4, a);
            cards.forEach((c, i) => {
                const e = C[i], at = st.left.indexOf(i), home = slot(Math.max(0, at)); let z = 10 - i;
                if (a < 0.999 && c.mode !== "gone") {
                    const k = i - 1.5, fan = i < 4 ? { x: mx + k * cw * (small ? 0.95 : 1.04), y: my + (k * k - 1.25) * cw * 0.045, r: k * (small ? 3.6 : 4.4) } : { x: mx, y: my, r: 0 }, d = step(0.42 + i * 0.05, 0.72 + i * 0.05, a), pile = { x: mx - i * 1.5, y: my - i * 1.5 + 6, r: [-3, 2, -1.2, 3.2, -2.2, 1][i] }, x = mix(fan.x, pile.x, gather), y = mix(fan.y, pile.y, gather) - Math.sin(gather * Math.PI) * h * 0.05 * (i % 2 ? 1 : -0.4), r = mix(fan.r, pile.r, gather);
                    c.x = mix(x, home.x, d); c.y = mix(y, home.y, d) - Math.sin(d * Math.PI) * h * 0.09; c.r = mix(r, lean(i), d) + Math.sin(d * Math.PI) * (i % 2 ? 9 : -9); c.f = d; c.w = mix(cw, home.w, d); c.h = mix(ch, home.h, d); c.s = 1 + Math.sin(d * Math.PI) * 0.08; c.o = i < 4 || gather > 0.97 ? 1 : 0; c.vx = c.vy = c.vr = c.vs = 0; if (d > 0) z = 20 + i; if (d > 0.5) z = 40 - i; if (a < 0.4 && gather < 0.5) z = 10 + i;
                } else if (c.mode !== "gone") {
                    c.f = 1; c.w = home.w; c.h = home.h; c.o = c.mode === "fly" ? Math.max(0, c.o - dt * 4.2) : 1; let tx = home.x, ty = home.y, tR = lean(i), ts = 1, K = 210, D = 21;
                    if (c.mode === "held") { const lift = small ? 46 : 0; tx = P.x + P.dx; ty = P.y + P.dy - lift; if (over >= 0) { const b = T[over]; tx = mix(tx, sized(b).left + sized(b).wide / 2, 0.5); ty = mix(ty, sized(b).top + sized(b).high / 2, 0.5); } tR = clamp(P.vx * 0.01, -10, 10); ts = over >= 0 ? 0.8 : small ? 1.05 : 1.08; K = 620; D = 42; z = 60; P.vx *= Math.exp(-7 * dt); busy = true; }
                    if (c.mode === "fly") { const b = T[c.to]; tx = sized(b).left + sized(b).wide / 2; ty = sized(b).top + sized(b).high / 2; ts = 0.16; tR = c.to ? 24 : -8; K = 420; D = 34; z = 60; busy = true; if (c.o <= 0) { c.mode = "gone"; } }
                    if (calm && c.mode === "home") { c.x = tx; c.y = ty; c.r = tR; c.s = ts; } else { c.vx += ((tx - c.x) * K - c.vx * D) * dt; c.vy += ((ty - c.y) * K - c.vy * D) * dt; c.vr += ((tR - c.r) * 170 - c.vr * 14) * dt; c.vs += ((ts - c.s) * 320 - c.vs * 24) * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r += c.vr * dt; c.s += c.vs * dt; }
                    if (Math.abs(c.vx) + Math.abs(c.vy) + Math.abs(c.vr) * 4 + Math.abs(c.vs) * 200 > 1.2 || Math.abs(tx - c.x) + Math.abs(ty - c.y) > 0.4) { busy = true; if (c.mode === "home" && drag < 0) z = 24 - at; }
                }
                e.style.visibility = c.mode === "gone" || c.o <= 0 ? "hidden" : "visible"; e.style.zIndex = `${z}`; e.style.width = `${c.w.toFixed(1)}px`; e.style.height = `${c.h.toFixed(1)}px`; e.style.setProperty("--cw", `${c.w.toFixed(1)}px`); e.style.opacity = c.mode === "fly" ? `${Math.min(1, c.o * 2)}` : ""; e.style.transform = `translate3d(${(c.x - c.w / 2).toFixed(2)}px, ${(c.y - c.h / 2).toFixed(2)}px, 0) perspective(1100px) rotate(${c.r.toFixed(2)}deg) rotateY(${((c.f - 1) * 180).toFixed(1)}deg) scale(${c.s.toFixed(4)})`;
            });
            // the two places it can go: they lean towards the card before it arrives
            const open = drag >= 0 || close > 0; if (close > 0) close -= dt; T.forEach((b, i) => { const bx = sized(b).left + sized(b).wide / 2, by = sized(b).top + sized(b).high / 2, d = Math.hypot(P.x - bx, P.y - by), to = drag < 0 ? 0 : over === i ? 1 : Math.max(0, 1 - d / 240) * 0.7; seat[i] += ((open ? 1 : 0) - seat[i]) * (1 - Math.exp(-(open ? 13 : 9) * dt)); tv[i] += ((to - tr[i]) * 300 - tv[i] * 23) * dt; tr[i] += tv[i] * dt; const pull = drag < 0 ? 0 : tr[i] * 10; b.style.opacity = clamp(seat[i] * 2.6).toFixed(3); /* solid almost at once: a see-through box over a card reads as a mistake */ b.style.visibility = seat[i] < 0.01 ? "hidden" : "visible"; b.style.transform = `translate3d(${((P.x - bx) / Math.max(1, d)) * pull}px, ${((P.y - by) / Math.max(1, d)) * pull + (1 - seat[i]) * (small ? 60 : 0)}px, 0) scale(${(mix(0.8, 1, seat[i]) * (1 + tr[i] * 0.08)).toFixed(4)})`; b.style.setProperty("--r", clamp(tr[i]).toFixed(3)); if (seat[i] > 0.01 && seat[i] < 0.99) busy = true; }); if (open) busy = true;
            if (open !== ("drag" in page.dataset)) { if (open) page.dataset.drag = ""; else delete page.dataset.drag; }
            if (busy) go(); else last = 0;
        };
        const go = () => { if (!raf && seen && !dead) raf = requestAnimationFrame(draw); }; wake.current = go;
        const near = () => { let best = -1, bd = tall() ? 105 : 150; T.forEach((b, i) => { const r = { l: sized(b).left, t: sized(b).top, w: sized(b).wide, h: sized(b).high }, inside = P.x > r.l && P.x < r.l + r.w && P.y > r.t && P.y < r.t + r.h, d = inside ? 0 : Math.hypot(P.x - r.l - r.w / 2, P.y - r.t - r.h / 2); if (d < bd) { bd = d; best = i; } }); if (best !== over) { over = best; if (best >= 0) { try { navigator.vibrate?.(9); } catch { /* not every phone can */ } } } };
        const at = (e: { clientX: number; clientY: number }) => { const r = held.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
        const lift = (i: number, x: number, y: number) => { drag = i; over = -1; const c = cards[i]; c.mode = "held"; P.x = P.lx = x; P.y = P.ly = y; P.dx = (c.x - x) * 0.6; P.dy = (c.y - y) * 0.6; P.vx = P.vy = 0; P.t = performance.now(); C[i].classList.add("is-up"); try { navigator.vibrate?.(14); } catch { /* not every phone can */ } go(); };
        const drop = () => { clearTimeout(wait); start.i = -1; if (drag < 0) return; const i = drag, c = cards[i], to = over; drag = -1; over = -1; C[i].classList.remove("is-up"); if (to < 0) c.mode = "home"; else file(i, to); go(); };
        const file = (i: number, to: number) => { const c = cards[i]; c.mode = "fly"; c.to = to; c.o = 1; close = 0.62; T[to].classList.remove("is-hit"); void T[to].offsetWidth; T[to].classList.add("is-hit"); set((o) => ({ ...o, left: o.left.filter((x) => x !== i), done: o.done + (to ? 0 : 1), cut: o.cut + (to ? 1 : 0) })); };
        const down = (e: PointerEvent) => { const i = C.indexOf((e.target as HTMLElement).closest<HTMLElement>(".de-card")!); if (i < 0 || e.button || Fr.a < 0.97 || cards[i].mode !== "home" || drag >= 0) return; const p = at(e); start = { ...p, i }; pid = e.pointerId; if (e.pointerType === "mouse") { e.preventDefault(); lift(i, p.x, p.y); } else wait = window.setTimeout(() => { if (start.i === i) lift(i, start.x, start.y); }, 170); };
        const move = (e: PointerEvent) => { if (e.pointerId !== pid) return; const p = at(e); if (drag < 0) { if (start.i >= 0 && Math.hypot(p.x - start.x, p.y - start.y) > 9) { clearTimeout(wait); start.i = -1; } return; } const t = performance.now(), dt = Math.max(4, t - P.t) / 1000; P.vx = P.vx * 0.4 + ((p.x - P.lx) / dt) * 0.6; P.vy = P.vy * 0.4 + ((p.y - P.ly) / dt) * 0.6; P.t = t; P.lx = P.x = p.x; P.ly = P.y = p.y; near(); go(); };
        /** a short press: the card says that it can be lifted */
        const up = (e: PointerEvent) => { if (e.pointerId !== pid) return; if (drag < 0 && start.i >= 0 && e.type === "pointerup") { cards[start.i].vr = 190; cards[start.i].vs = 2.2; go(); } drop(); }, stop = (e: TouchEvent) => { if (drag >= 0 && e.cancelable) e.preventDefault(); }, key = (e: KeyboardEvent) => { const i = C.indexOf(e.target as HTMLElement); if (i < 0 || cards[i].mode !== "home") return; const k = e.key === "Enter" || e.key === " " ? 0 : e.key === "Delete" || e.key === "Backspace" ? 1 : -1; if (k < 0) return; e.preventDefault(); file(i, k); go(); };
        el.addEventListener("pointerdown", down); window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up); el.addEventListener("touchmove", stop, { passive: false }); el.addEventListener("keydown", key);
        const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = 0; go(); } }); io.observe(held); const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); const c = Fr.a !== a || Fr.w !== f.w || Fr.h !== f.h; Object.assign(Fr, { a, q, w: f.w, h: sized(held).high }); if (c) go(); }; const ro = new ResizeObserver(go); ro.observe(tray);
        return () => { dead = true; cancelAnimationFrame(raf); clearTimeout(wait); io.disconnect(); ro.disconnect(); tick.current = was; el.removeEventListener("pointerdown", down); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); el.removeEventListener("touchmove", stop); el.removeEventListener("keydown", key); delete page.dataset.drag; };
    }, [tick, set]);
    return (
        <div ref={root} className="de-table">
            {!s.left.length && <div className="de-none"><p className="display">Nothing left.</p><p>It never lasts.</p><button type="button" onClick={() => set((o) => ({ left: ALL, done: 0, cut: 0, deal: o.deal + 1 }))}><ArrowCounterClockwise size={22} weight="bold" />Deal again</button></div>}
            {NOTES.map((n, i) => <button key={i} type="button" className={`de-card${n.bug ? " is-bug" : ""}`} aria-label={`${n.bug ? "Bug" : "Idea"}: ${n.t}. Enter marks it done, Delete removes it.`} tabIndex={s.left.includes(i) ? 0 : -1}><span className="de-face"><small>{n.bug ? <Bug size={22} weight="fill" /> : <Sparkle size={22} weight="fill" />}{n.bug ? "Bug" : "Idea"}</small><b>{n.t}</b></span><span className="de-back display" aria-hidden>{"Deck"[i] ?? <Check weight="bold" />}</span></button>)}
            <div className="de-to is-done" aria-hidden><CheckCircle size={44} weight="fill" />Done</div><div className="de-to is-cut" aria-hidden><Trash size={44} weight="fill" />Delete</div>
        </div>
    );
}
function Try({ s }: { s: S }) {
    return <div className="de-play"><p className="de-say">Real notes from making this website. <span className="de-pc">Lift one and drop it on Done.</span><span className="de-ph">Hold one, then drop it on Done.</span></p><p className="de-sum" aria-live="polite"><b key={`l${s.left.length}`}>{s.left.length}</b> to do <b key={`d${s.done}`}>{s.done}</b> done</p></div>;
}
const life: Life<S> = { first: { left: ALL, done: 0, cut: 0, deal: 0 }, World, Open, Try, shots: [{ src: "/world/open/deck.webp", ph: "/world/case/de-ph.webp", say: "The real app: every project is a card that counts what is left.", wide: true }] };
export default life;
