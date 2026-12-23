"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight } from "@phosphor-icons/react/ssr";
import { hrefOf, iconAt } from "@/components/work4/Fleet";
import { Solids } from "@/components/world/solids";
import { clamp, mix } from "@/components/world/story";
import { rest, useScrub } from "@/components/world/useScrub";
import { useTone } from "@/components/world/useTone";
import { APPS } from "@/lib/apps";
import { BOOK_CALL } from "@/lib/site";
import { LAYERS } from "@/lib/stack";
import { atlas, board, build, DARK, dot, feats, heightOf, lid, screen, smooth, solids, TONES, type Look } from "./phone";

const A0 = 1.5, STEP = 0.8, END = A0 + STEP * 6, SHUT = END + 0.95, ALL = SHUT + 0.75;
/** with less motion the phone stands at these places, one after the other */
const REST = [0, 1.12, ...[0, 1, 2, 3, 4, 5].map((i) => A0 + STEP * (i + 0.34)), SHUT + 0.6];
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), blend = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return x.map((v, i) => v + (y[i] - v) * t) as [number, number, number]; };

/** Stack: one phone comes apart in the air, layer by layer, and closes again. Drag turns it; a layer's name goes to that layer. */
export default function Layers() {
    const root = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), tags = useRef<(HTMLButtonElement | null)[]>([]), word = useRef<HTMLHeadingElement>(null), bar = useRef<HTMLDivElement>(null), E = useRef({ e: 0, w: 1, h: 1, dark: true }), wake = useRef(() => {}), [now, put] = useState(-1);
    useScrub(root, 3.6, (e, f) => {
        const y = f.calm ? rest(e - 1, REST) : e - 1; E.current.e = y; E.current.w = f.w; E.current.h = f.h; const a = (y - A0) / STEP, k = y < A0 - (f.w < 960 ? 0.04 : 0.2) ? (y < 0.62 ? -1 : f.w < 960 && y > A0 - 0.3 ? -4 : -2) : y >= END ? (y > SHUT - 0.22 ? 6 : -3) : Math.max(0, Math.min(5, Math.floor(a + 0.2))); put(k);
        const s = stage.current!, tone = y < 0.95 ? blend(DARK, TONES[0], smooth(clamp((y - 0.34) / 0.4))) : y > END - 0.1 ? blend(TONES[5], DARK, smooth(clamp((y - END + 0.1) / 0.75))) : (() => { const i = Math.max(0, Math.min(4, Math.floor(a - 0.55))), t = smooth(clamp((a - 0.72 - i) / 0.36)); return blend(TONES[i], TONES[i + 1], t); })(); s.style.backgroundColor = `rgb(${tone.map(Math.round).join()})`; const lum = tone[0] * 0.3 + tone[1] * 0.59 + tone[2] * 0.11, dark = lum < 118; if (E.current.dark !== dark) { E.current.dark = dark; s.dataset.ink = dark ? "light" : "dark"; ask.current(); }
        word.current!.style.transform = `translate3d(0,${-clamp(y / 0.8, 0, 1.4) * f.h * 0.5}px,0)`; bar.current?.style.setProperty("--u", clamp((y - A0) / (END - A0)).toFixed(4)); wake.current();
    }, true);
    const ask = useTone(root, "lay", () => (E.current.dark ? "dark" : "light"));
    useEffect(() => {
        const c = cv.current!, el = stage.current!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, s = new Solids(c, innerWidth < 960 ? 1536 : 2048, 1.1, "stack", () => { if (calm) wake.current(); }); s.idle = !calm; if (!s.ok && !s.reel) return;
        atlas(APPS.map((x) => x.id)); if (s.ok) build(s); const fam = getComputedStyle(document.body).fontFamily, print = () => { if (!s.ok) return; s.tex(3, screen(1, fam)); s.tex(8, lid(getComputedStyle(word.current!).fontFamily)); }; print(); if (s.ok) { s.tex(4, board()); s.tex(5, feats()); s.tex(6, dot("#59f0a7")); s.tex(7, dot("#ffc53d")); } let raf = 0, dead = false, seen = false, last = 0, t = 0; const im = new Image(); im.src = "/world/icons.webp"; im.decode().then(() => { if (!dead) { s.tex(2, im); go(); } }); document.fonts?.ready.then(() => { if (!dead) { print(); go(); } });
        const g = { spin: 0, v: 0, held: false, x: 0, t0: 0 };
        const frame = (n: number) => {
            raf = 0; if (dead) return; const dt = last ? Math.min(0.05, (n - last) / 1000) : 1 / 60; last = n; t += dt; const { e: y, w: W, h: H } = E.current, phone = W < 960; if (!g.held) { g.spin += g.v * dt; g.v *= Math.exp(-3 * dt); g.spin *= Math.exp(-1.1 * dt); }
            const open = smooth(clamp((y - 0.22) / 0.78)) * (1 - smooth(clamp((y - END - 0.02) / 0.6))), tip = 1 - smooth(clamp((y - 0.12) / 0.66)) + smooth(clamp((y - END - 0.25) / 0.68)), f = smooth(clamp((y - A0 + 0.32) / 0.36)) * (1 - smooth(clamp((y - END + 0.04) / 0.3))), u = clamp((y - A0) / STEP, 0, 5.999), i = Math.floor(u), a = Math.min(5, i + smooth(clamp((u - i - 0.62) / 0.38))), l: Look = { a, o: open, f, tip, t, small: phone };
            const end = clamp((y - END) / 0.95), az = mix(0.62, mix(-0.42, 0.34, end), tip) + g.spin + Math.sin(t * 0.5) * 0.025 * (1 - f) + (a - 2.5) * 0.05 * f, elv = mix(0.6, 0.08, tip), tall = H - (phone ? 150 : 0);
            const unit = phone ? mix(mix(Math.min(W * 0.318, H * (H < 760 ? 0.126 : 0.15)), W * 0.192, open * (1 - f)), Math.min(W / 1.95, tall / 4.15), tip) : mix(mix(Math.min(W * 0.16, H * 0.3), H * 0.205, open * (1 - f)), H * 0.243, tip), px = phone ? mix(mix(0.5, 0.302, open * (1 - f) * (1 - tip)), 0.5, tip) : mix(mix(0.715, 0.64, open * (1 - f)), end > 0 ? 0.72 : 0.748, tip), py = phone ? mix(mix(H < 760 ? 0.282 : 0.292, 0.555, open * (1 - f)), end > 0.02 ? 0.43 : 0.545, tip) : mix(mix(0.53, 0.53, f), 0.53, tip), fov = 0.38, dist = H / 2 / Math.tan(fov / 2) / unit;
            const cam = { x: 0, y: 0, z: 0, dist, az, el: elv, fov, ox: px * 2 - 1, oy: 1 - py * 2 }, r = solids(l), low = tip > 0.6 ? null : heightOf(5, l) - 0.55; s.place(y).camera(W, H, cam).draw(Math.min(devicePixelRatio || 1, phone ? 2 : 1.75), r.list, { light: [mix(-0.5, phone ? 0.55 : 0.34, clamp(1 - f) * (1 - tip)), 1.25, 0.62], mid: [0, tip > 0.5 ? 0 : 0.2, 0], span: 3.1, ground: rgb(E.current.dark ? "#3a3f55" : TONES[Math.round(a)]).map((v) => v / 255) as [number, number, number], floor: low, dark: 0.26 * (1 - clamp(tip * 1.8)), shade: [0.05, 0.06, 0.16] });
            const name = smooth(clamp((y - 0.86) / 0.22)) * (1 - smooth(clamp((y - A0 + 0.3) / 0.16))); tags.current.forEach((b, k) => { if (!b) return; const m = r.at[k], q = s.at(m[0] * 0.72 + m[8] * -1.1 + m[12], m[1] * 0.72 + m[9] * -1.1 + m[13], m[2] * 0.72 + m[10] * -1.1 + m[14]); b.style.opacity = name.toFixed(3); b.style.visibility = name > 0.02 ? "visible" : "hidden"; b.style.transform = `translate3d(${Math.min(q[0] + (phone ? 12 : 22), W - (phone ? 152 : 260)).toFixed(1)}px,${(q[1] - 24).toFixed(1)}px,0)`; });
            if (seen && !calm) raf = requestAnimationFrame(frame); else last = 0;
        };
        const go = () => { if (!raf && !dead && (seen || calm)) raf = requestAnimationFrame(frame); }; wake.current = go;
        const down = (e: PointerEvent) => { if ((e.target as Element).closest("a,button")) return; g.held = true; g.x = e.clientX; g.t0 = e.timeStamp; g.v = 0; }, move = (e: PointerEvent) => { if (!g.held) return; const d = ((e.clientX - g.x) / innerWidth) * 4.2, dt = Math.max(8, e.timeStamp - g.t0) / 1000; g.spin += d; g.v = mix(g.v, d / dt, 0.4); g.x = e.clientX; g.t0 = e.timeStamp; }, up = () => { g.held = false; };
        el.addEventListener("pointerdown", down); addEventListener("pointermove", move, { passive: true }); addEventListener("pointerup", up); addEventListener("pointercancel", up); const ob = new IntersectionObserver(([x]) => { seen = x.isIntersecting; last = 0; go(); }); ob.observe(el);
        return () => { dead = true; cancelAnimationFrame(raf); ob.disconnect(); el.removeEventListener("pointerdown", down); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); s.free(); wake.current = () => {}; };
    }, []);
    const jump = (k: number) => { const r = root.current!; scrollTo({ top: r.getBoundingClientRect().top + scrollY + innerHeight * (A0 + STEP * (k + 0.34)), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
    return (
        <section ref={root} className="lay" style={{ ["--all" as string]: ALL + 1 }} aria-label="Stack">
            <div ref={stage} className="lay-stage" data-ink="light">
                <h1 ref={word} className="lay-word display">Stack</h1>
                <canvas ref={cv} aria-hidden />
                <p className={`lay-first${now === -1 ? " is-on" : ""}`}>One phone, six layers. Here is what I build each one with, and the apps it already runs in.</p>
                <div className={`lay-six${now === -2 ? " is-on" : ""}`}><p className="display">Six layers.</p><p>Pick one, or keep scrolling.</p></div>
                <div className="lay-tags">{LAYERS.map((x, i) => <button key={x.id} ref={(b) => { tags.current[i] = b; }} type="button" tabIndex={now === -2 ? 0 : -1} onClick={() => jump(i)}>{x.name}</button>)}</div>
                <div className="lay-text">{LAYERS.map((x, i) => (
                    <section key={x.id} className={`lay-one${i === now ? " is-on" : (now >= 0 && i < now) || now === -3 || now === 6 ? " is-past" : ""}`} aria-labelledby={`lay-${x.id}`}>
                        <h2 id={`lay-${x.id}`} className="display">{x.name}</h2><p>{x.say}</p>
                        <ul>{x.tools.map((t, k) => <li key={t.name} style={{ ["--i" as string]: k } as CSSProperties}><b>{t.name}</b><span>{t.in.map((id) => { const a = APPS.find((q) => q.id === id)!; return <Link key={id} href={hrefOf(a)} title={a.name} aria-label={`${t.name} in ${a.name}`} tabIndex={i === now ? undefined : -1} style={iconAt(id)} />; })}</span></li>)}</ul>
                    </section>))}
                </div>
                <div ref={bar} className={`lay-bar${now >= 0 && now < 6 ? " is-on" : ""}`} role="group" aria-label="Go to a layer">{LAYERS.map((x, i) => <button key={x.id} type="button" aria-label={x.name} aria-current={i === now || undefined} tabIndex={now >= 0 && now < 6 ? 0 : -1} onClick={() => jump(i)} style={{ ["--i" as string]: i } as CSSProperties} />)}</div>
                <div className={`lay-last${now === 6 ? " is-on" : ""}`}><p className="display">Closed again, it&rsquo;s just an app you like using.</p><a href={BOOK_CALL} target="_blank" rel="noopener noreferrer" className="btn btn-accent" tabIndex={now === 6 ? 0 : -1}>Book a call <span className="dot"><ArrowUpRight size={15} weight="bold" /></span></a></div>
            </div>
        </section>
    );
}
