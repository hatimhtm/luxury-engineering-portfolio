"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { ArrowUp, ArrowUpRight, Heart } from "@phosphor-icons/react";
import { clamp } from "@/components/world/story";
import { BOOK_CALL } from "@/lib/site";
import type { Life, Set, Tick } from "../kit";
import { travel } from "../kit";

const mix = (a: number, b: number, t: number) => a + (b - a) * t, step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
type Msg = { id: number; me?: boolean; t: string; love?: boolean; call?: boolean };
type S = { msgs: Msg[]; typing: boolean; asked: number[] };
/** what can be asked, and what is answered. All of it was written ahead, and all of it is true */
const ASK: [string, string, boolean?][] = [["Is it a website in a box?", "No. It talks to Messenger directly, and your whole history can be searched on your own Mac."], ["Does it run on old Macs?", "Yes. Intel too, from macOS 13 up. That was half the reason."], ["What else can it do?", "Send later. Snooze. Translate a whole chat on the Mac itself. Lock with your fingerprint."], ["Is it official?", "No, and that is the first thing written on its page. Meta does not approve of apps like this one."], ["Could you build us one?", "Yes. Tell me what your people type into all day.", true]];
const START: Msg[] = [{ id: -4, t: "Relay" }, { id: -3, t: "Messenger, as a real app on the Mac." }, { id: -2, me: true, t: "Why not just use the old one?" }, { id: -1, t: "They closed it. I still needed it." }];
const bump = { k: 0 };

/** large quiet bubbles that drift behind the talk, and make room when something is said */
function World({ s, tick }: { s: S; tick: Tick }) {
    const room = useRef<HTMLDivElement>(null), wake = useRef(() => {}), count = s.msgs.length;
    useEffect(() => { bump.k = 1; wake.current(); }, [count]);
    useEffect(() => {
        const el = room.current!, page = el.closest<HTMLElement>(".case")!, stage = page.querySelector<HTMLElement>(".case-stage")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, cv = document.createElement("canvas"); cv.className = "re-air"; el.prepend(cv); const c = cv.getContext("2d", { alpha: false })!, Fr = { a: 0, q: 0, w: innerWidth, h: innerHeight };
        const B = Array.from({ length: 13 }, (_, i) => ({ x: (i * 0.618034) % 1, y: (i * 0.367 + 0.1) % 1, r: 0.07 + ((i * 7) % 5) * 0.026, z: 0.35 + ((i * 3) % 7) / 9, wide: 1.5 + ((i * 5) % 4) * 0.55, me: i % 3 === 0, dx: 0, dy: 0, vx: 0, vy: 0 })), hand = { x: -9e3, y: 0 }; let raf = 0, last = 0, t = 0, W = 0, HH = 0, dead = false, seen = true;
        const draw = (n: number) => { raf = 0; const dt = last ? Math.min(0.045, (n - last) / 1000) : 1 / 60; last = n; const { a, q, w, h } = Fr; if (!h) return; if (!calm) t += dt; const dpr = Math.min(devicePixelRatio || 1, 1.5), PW = Math.round(w * dpr), PH = Math.round(h * dpr); if (PW !== W || PH !== HH) { W = cv.width = PW; HH = cv.height = PH; } c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = "#5b49dc"; c.fillRect(0, 0, w, h); const gone = q * travel(page) + a * h * 0.85, u = Math.max(w, h) * (w < 960 ? 0.62 : 0.8), R0 = h + 420; bump.k *= Math.exp(-3 * dt);
            for (const b of B) { const y0 = b.y * R0 - t * 16 * b.z - gone * b.z * 0.42, y = (((y0 % R0) + R0) % R0) - 210, x = b.x * (w + 200) - 100 + Math.sin(t * 0.3 * b.z + b.y * 9) * 16, bh = b.r * u, bw = bh * b.wide, px = x + b.dx - hand.x, py = y + b.dy - hand.y, d = Math.hypot(px, py) || 1, near = Math.max(0, 1 - d / 260); b.vx += ((px / d) * near * 900 - b.dx * 26 - b.vx * 5 + (b.me ? 1 : -1) * bump.k * 240 * b.z) * dt; b.vy += ((py / d) * near * 900 - b.dy * 26 - b.vy * 5 - bump.k * 420 * b.z) * dt; b.dx += b.vx * dt; b.dy += b.vy * dt; const X = x + b.dx - bw / 2, Y = y + b.dy - bh / 2, r = bh * 0.46, s2 = bh * 0.12; c.fillStyle = b.me ? "#5140cc" : "#6756e4"; c.beginPath(); c.roundRect(X, Y, bw, bh, b.me ? [r, r, s2, r] : [r, r, r, s2]); c.fill(); }
            if (!calm) go(); };
        const go = () => { if (!raf && seen && !dead) raf = requestAnimationFrame(draw); }; wake.current = go; const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = 0; go(); } }); io.observe(el);
        const move = (e: PointerEvent) => { if (e.pointerType === "mouse") { hand.x = e.clientX; hand.y = e.clientY; } }; page.addEventListener("pointermove", move); const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); Object.assign(Fr, { a, q, w: f.w, h: f.h }); go(); };
        return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); page.removeEventListener("pointermove", move); tick.current = was; cv.remove(); };
    }, [tick]);
    return <div ref={room} className="re-room"><span className="re-foot"><i /><i /><i /></span></div>;
}

function Open({ s, set, tick }: { s: S; set: Set<S>; tick: Tick }) {
    const list = useRef<HTMLDivElement>(null), name = useRef<HTMLDivElement>(null), field = useRef<HTMLInputElement>(null), tall = useRef(0), timers = useRef<number[]>([]), id = useRef(1);
    useEffect(() => { const T = timers.current; return () => T.forEach(clearTimeout); }, []);
    // the name is a message as wide as the window. Scrolling makes it the first line of the talk
    useEffect(() => {
        const L = list.current!, nm = name.current!, page = L.closest<HTMLElement>(".case")!, was = tick.current; let at = -1;
        const set2 = (a: number, w: number, h: number) => { at = a; const e = step(0.1, 0.72, a), slot = L.querySelector<HTMLElement>("[data-id='-4']")!, nb = { w: nm.offsetWidth, h: nm.offsetHeight }, held = nm.offsetParent!.getBoundingClientRect(), r = slot.getBoundingClientRect(), k = r.height / nb.h, fx = (w - nb.w) / 2, fy = h * (w < 960 ? 0.57 : 0.47) - nb.h / 2, S = Math.exp(mix(0, Math.log(k), e)), T = clamp((S - k) / (1 - k)); nm.style.transform = `translate3d(${mix(r.left - held.left, fx, T)}px, ${mix(r.top - held.top, fy, T) + Math.sin(e * Math.PI) * h * 0.05}px, 0) scale(${S})`; const on = a > 0.985; page.style.setProperty("--named", on ? "1" : "0"); nm.style.visibility = on ? "hidden" : "visible"; L.querySelectorAll<HTMLElement>("[data-id^='-']").forEach((m, i) => { if (i) m.style.setProperty("--in", step(0.5 + i * 0.1, 0.62 + i * 0.12, a).toFixed(3)); }); };
        tick.current = (p, a, q, f) => { was?.(p, a, q, f); if (a !== at || a < 1) set2(a, f.w, f.h); }; const ro = new ResizeObserver(() => set2(Math.max(0, at), innerWidth, innerHeight)); ro.observe(nm);
        return () => { ro.disconnect(); tick.current = was; };
    }, [tick]);
    // each new line lifts the ones above it, the nearest first
    useLayoutEffect(() => {
        const L = list.current!, H = L.scrollHeight, box = L.firstElementChild as HTMLElement, now = box.offsetHeight, d = now - tall.current; if (tall.current && d && !matchMedia("(prefers-reduced-motion: reduce)").matches) { const all = Array.from(box.children) as HTMLElement[]; all.forEach((m, i) => { const back = all.length - 1 - i; if (back) m.animate([{ translate: `0 ${d}px` }, { translate: "0 0" }], { duration: 420 + Math.min(back, 9) * 46, easing: "cubic-bezier(0.2, 1.12, 0.36, 1)" }); }); } tall.current = now; void H;
    }, [s.msgs.length, s.typing]);
    const say = useCallback((t: string, back: string, call?: boolean, k?: number) => {
        const mine = id.current++, theirs = id.current++; set((o) => (o.typing ? o : { ...o, asked: k === undefined ? o.asked : [...o.asked, k], msgs: [...o.msgs, { id: mine, me: true, t }] }));
        timers.current.push(window.setTimeout(() => set((o) => ({ ...o, typing: true })), 480), window.setTimeout(() => set((o) => ({ ...o, typing: false, msgs: [...o.msgs, { id: theirs, t: back, call }] })), 1100 + Math.min(1100, back.length * 14)));
    }, [set]);
    const busy = s.typing || s.msgs[s.msgs.length - 1].me, left = ASK.map((a, i) => ({ a, i })).filter(({ i }) => !s.asked.includes(i));
    return (
        <>
            <div ref={name} className="re-name display" aria-hidden><span className="re-dots"><i /><i /><i /></span><b>{"Relay".split("").map((l, i) => <span key={i} style={{ "--i": i } as React.CSSProperties}>{l}</span>)}</b></div>
            <div className="re-chat">
                <div ref={list} className="re-list"><div className="re-in" role="log" aria-live="polite">
                    {s.msgs.map((m) => <div key={m.id} data-id={m.id} className={`re-msg${m.me ? " is-me" : ""}${m.id < 0 ? " is-old" : ""}${m.id === -4 ? " is-name display" : ""}${m.love ? " is-loved" : ""}`}>{m.me ? <p>{m.t}</p> : <button type="button" aria-pressed={!!m.love} aria-label={`${m.t} Press to love it`} onClick={() => set((o) => ({ ...o, msgs: o.msgs.map((x) => (x.id === m.id ? { ...x, love: !x.love } : x)) }))}>{m.t}<span className="re-heart" aria-hidden><Heart size={22} weight="fill" />{m.love && [0, 1, 2, 3, 4, 5].map((i) => <i key={i} style={{ "--r": `${i * 60 - 90}deg` } as React.CSSProperties} />)}</span></button>}{m.call && <a href={BOOK_CALL} target="_blank" rel="noopener noreferrer">Book a call<ArrowUpRight size={20} weight="bold" /></a>}</div>)}
                    {s.typing && <div className="re-msg re-wait" aria-label="Typing"><p><i /><i /><i /></p></div>}
                </div></div>
                <div className={`re-chips${busy ? " is-busy" : ""}`}>{left.map(({ a, i }) => <button key={i} type="button" disabled={busy} onClick={() => say(a[0], a[1], a[2], i)}>{a[0]}</button>)}{!left.length && <span>That was everything I wrote ahead.</span>}</div>
                <form className="re-form" onSubmit={(e) => { e.preventDefault(); const t = field.current!.value.trim(); if (!t || busy) return; field.current!.value = ""; say(t.slice(0, 160), "That one I would rather answer myself.", true); }}><input ref={field} type="text" maxLength={160} placeholder="Write anything" aria-label="Write a message" autoComplete="off" /><button type="submit" aria-label="Send"><ArrowUp size={24} weight="bold" /></button></form>
            </div>
        </>
    );
}
const life: Life<S> = { first: { msgs: START, typing: false, asked: [] }, World, Open, shots: [{ src: "/world/open/relay.webp", ph: "/world/case/re-ph.webp", say: "The real app, with invented friends.", wide: true }] };
export default life;
