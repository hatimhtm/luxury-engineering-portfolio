"use client";

import { pacer } from "./pacer";
import { useEffect, useRef, useState } from "react";
import { over } from "./over";
import PhoneFront from "./PhoneFront";
import Screen, { Rider } from "./bike/Screen";
import { look, WHEEL, type Bike, type Eye, type Pose } from "./bike/engine";
import { axle, battery, clamp, climb, eyeFor, mix, RIDE_KM, soft, TALL, WIDE } from "./bike/story";
import { useScrub } from "./useScrub";
import "./bike/ride.css";

const R = Math.PI / 180, FILES = { big: "/world/ride/scooter.bin", small: "/world/ride/scooter-s.bin", ground: "/world/ride/ground.webp" };
/** when things happen, in windows of scrolling since the scene came in at the bottom: 1 = it fills the window and holds */
const T = {
    wide: { hold: 3.4, ride: [0.38, 2.5], name: [0.86, 1.5], words: [1.4, 1.75], phone: [0.95, 1.65], ask: [2.2, 2.55], go: 3.2, gone: 4.08 },
    tall: { hold: 3.4, ride: [0.4, 2.45], name: [0.4, 0.95], words: [1.04, 1.26], phone: [2.02, 2.36], ask: [2.05, 2.3], go: 3.22, gone: 4.05 },
} as const;

/** Vivi: its ground comes up over the wall, the scooter rides in out of the distance, stops for the visitor, and rides off as the next part comes up. */
export default function Ride() {
    const sec = useRef<HTMLElement>(null), bed = useRef<HTMLDivElement>(null), name = useRef<HTMLHeadingElement>(null), words = useRef<HTMLDivElement>(null), ask = useRef<HTMLDivElement>(null), phone = useRef<HTMLDivElement>(null), app = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null), grip = useRef<HTMLDivElement>(null), hint = useRef<HTMLParagraphElement>(null), pic = useRef<HTMLImageElement>(null);
    const [two, setTwo] = useState(false), [still, setStill] = useState(false), load = useRef(false); load.current = two;
    const bike = useRef<Bike | null>(null), live = useRef({ last: 0, s: NaN, v: 0, nod: 0, nodV: 0, sink: 0, sinkV: 0, yaw: 0, spin: 0, held: false, aim: NaN, left: NaN, key: "", used: false, said: new Map<string, string>(), size: "", born: 0, cut: 1, pace: pacer(), way: [] as [number, number, number][] });

    /* the picture machine lives only while the scene is near */
    useEffect(() => {
        const el = sec.current!, saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || saver || !("DecompressionStream" in window)) { setStill(true); return; }
        let gone = false, busy = false, cv: HTMLCanvasElement | null = null, rest: ReturnType<typeof setTimeout> | undefined;
        const drop = () => { bike.current?.destroy(); bike.current = null; cv?.remove(); cv = null; live.current.size = ""; };
        const start = async () => {
            if (busy || bike.current || gone || live.current.pace.lost) return; busy = true;
            const c = document.createElement("canvas"); cv = c; bed.current!.appendChild(c); c.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (cv === c && !gone) { drop(); setStill(true); } });
            const small = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768, b = await import("./bike/engine").then((m) => m.createBike(c, { mesh: small ? FILES.small : FILES.big, ground: FILES.ground })).catch((e) => { console.error("scooter", String(e)); return null; });
            busy = false; if (gone) { b?.destroy(); return; } if (!b) { drop(); setStill(true); return; }
            bike.current = b; live.current.key = ""; live.current.born = 0;
        };
        const io = new IntersectionObserver(([x]) => { clearTimeout(rest); if (x.isIntersecting) void start(); else if (bike.current) rest = setTimeout(drop, 20000); }, { rootMargin: "260% 0px" }); io.observe(el);
        return () => { gone = true; clearTimeout(rest); io.disconnect(); drop(); over("ride", ""); };
    }, []);

    /* turned by hand: sideways only, so the page still scrolls under the finger */
    useEffect(() => {
        const g = grip.current; if (!g || still) return; const L = live.current; let x0 = 0, x = 0, t = 0;
        const down = (e: PointerEvent) => { if (e.button) return; L.held = true; L.spin = 0; L.aim = NaN; x0 = x = e.clientX; t = e.timeStamp; g.setPointerCapture(e.pointerId); };
        const moveTo = (e: PointerEvent) => { if (!L.held) return; const k = 3.4 / Math.max(260, g.offsetWidth), dx = e.clientX - x, dt = Math.max(1, e.timeStamp - t) / 1000, slack = Math.abs(L.yaw) > 2.6 && dx * L.yaw > 0 ? 0.25 : 1; L.yaw += dx * k * slack; L.spin = mix(L.spin, (dx * k * slack) / dt, 0.45); x = e.clientX; t = e.timeStamp; if (Math.abs(x - x0) > 8) L.used = true; };
        const up = (e: PointerEvent) => { if (!L.held) return; L.held = false; if (e.timeStamp - t > 80) L.spin = 0; L.spin = clamp(L.spin, -9, 9); };
        const key = (e: KeyboardEvent) => { const d = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0; if (!d) return; e.preventDefault(); L.used = true; L.spin = 0; L.aim = clamp((Number.isNaN(L.aim) ? L.yaw : L.aim) + d * 0.35, -2.9, 2.9); };
        g.addEventListener("pointerdown", down); g.addEventListener("pointermove", moveTo); g.addEventListener("pointerup", up); g.addEventListener("pointercancel", up); g.addEventListener("keydown", key);
        return () => { g.removeEventListener("pointerdown", down); g.removeEventListener("pointermove", moveTo); g.removeEventListener("pointerup", up); g.removeEventListener("pointercancel", up); g.removeEventListener("keydown", key); };
    }, [still]);

    const box = useRef({ w: 0, h: 0, nameY: 0, nameH: 0, panelY: 0, letters: [] as HTMLElement[] });
    /** the points of the little map's route, measured a few at a time while the page is idle, so that nothing waits when the scooter arrives */
    const road = (upTo: number) => { const L = live.current, p = L.way.length < upTo ? app.current?.querySelector<SVGPathElement>("[data-way]") : null; if (!p) return; const len = p.getTotalLength(); for (let i = L.way.length; i < Math.min(201, upTo); i++) { const u = len * (0.235 + (0.60 * i) / 200), m = p.getPointAtLength(u), n = p.getPointAtLength(u + 6); L.way.push([m.x, m.y, Math.atan2(n.x - m.x, m.y - n.y) / R]); } };
    useEffect(() => { let n = 0; const t = window.setInterval(() => { n += 6; road(n); if (n > 201) clearInterval(t); }, 90); return () => clearInterval(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
    useScrub(sec, 2.7, (e, f) => {
        const L = live.current, { w, tall } = f, h = bed.current!.offsetHeight || f.h, S = tall ? TALL : WIDE, t = tall ? T.tall : T.wide, B = box.current;
        if (B.w !== w || B.h !== h || L.size === "") { const n = name.current!; Object.assign(B, { w, h, nameY: n.offsetTop, nameH: n.offsetHeight, letters: Array.from(n.querySelectorAll<HTMLElement>("i")), panelY: panel.current!.offsetTop }); L.key = ""; }
        const calm = still, dt = L.last ? clamp(f.t - L.last, 0.001, 0.05) : 1 / 60; L.last = f.t;

        // where it stops, and how large
        const u = Math.min(w, h * 1.6), X = tall ? w * 0.53 : w / 2 + u * (w / h < 1.45 ? 0.042 : 0.05), Y = tall ? B.panelY - 62 : h * 0.82, ppm = tall ? Math.min((w * 0.94) / 1.66, (Y - B.nameY - B.nameH * 0.60) / 1.2) : (u * 0.362) / 1.2;
        const rest = eyeFor(S, X, Y, ppm, w, h);
        // how far along the road: it comes in at speed and brakes; it leaves slowly and gathers speed
        const k = calm ? 1 : clamp((e - t.ride[0]) / (t.ride[1] - t.ride[0])), done = 1 - (1 - k) ** 2.15, q = calm ? 0 : clamp((e - t.go) / (t.gone - t.go)), s = q > 0 ? 5 * q * q * (1.5 - 0.5 * q) : S.start * (1 - done);
        const v = Number.isNaN(L.s) ? 0 : (s - L.s) / dt, acc = clamp((v - L.v) / dt, -60, 60); L.s = s; L.v = mix(L.v, v, 1 - Math.exp(-14 * dt));

        // its springs: it dips when it brakes, sits back when it pulls away, sinks under a second rider
        const heavy = load.current && !calm, stiff = (pos: number, vel: number, aim: number, wn: number, z: number) => vel + (wn * wn * (aim - pos) - 2 * z * wn * vel) * dt;
        L.nodV = stiff(L.nod, L.nodV, clamp(-acc * 0.0011, -0.030, 0.042) - (heavy ? 0.021 : 0), 13, 0.42); L.nod += L.nodV * dt;
        L.sinkV = stiff(L.sink, L.sinkV, (heavy ? 0.024 : 0) + Math.min(0.008, Math.abs(v) * 0.0012), 14, 0.34); L.sink += L.sinkV * dt;
        if (!L.held) {
            if (!Number.isNaN(L.aim)) { L.yaw += (L.aim - L.yaw) * (1 - Math.exp(-9 * dt)); if (Math.abs(L.aim - L.yaw) < 0.001) L.aim = NaN; }
            else { L.yaw += L.spin * dt; L.spin *= Math.exp(-2.6 * dt); const lim = 2.9; if (Math.abs(L.yaw) > lim) { L.spin *= Math.exp(-14 * dt); L.yaw += (Math.sign(L.yaw) * lim - L.yaw) * (1 - Math.exp(-8 * dt)); } }
            if (q > 0 || k < 0.985) { L.yaw *= Math.exp(-7 * dt); L.spin = 0; L.aim = NaN; }
        }
        // the eye follows it, so that it never rides out of the picture before it stops
        const way = S.road.at(s), give = tall ? 14 : 34, size = (ppm * S.far) / Math.max(0.5, way.y + S.far), over1 = (X + size * (way.x + Math.abs(Math.cos(way.heading)) * 0.80 + Math.abs(Math.sin(way.heading)) * 0.38) - (tall ? w * 0.985 : w / 2 + u * 0.285)) / give, pan = over1 > -8 ? give * Math.log1p(Math.exp(over1)) : 0, eye: Eye = { ...rest, cx: rest.cx - pan / w };
        const pace = q > 0 ? clamp(q * 3) : (1 - k) ** 0.6, heading = way.heading + L.yaw, a = axle(way.x, way.y, heading), park = k >= 1 && q === 0 ? 1 : q > 0 ? 1 - soft(q, 0, 0.22) : soft(k, 0.95, 1);
        const steer = Math.atan(1.13 * way.bend) * (0.55 + 0.45 * pace) + 15 * R * soft(k, 0.86, 1) * (1 - soft(q, 0.02, 0.3));
        const pose: Pose = { x: a.x, y: a.y, heading, lean: clamp(way.bend * 0.34 * pace, -0.34, 0.34), steer: clamp(steer, -0.5, 0.5), pitch: L.nod, sink: L.sink, roll: s / WHEEL, stand: park, lamp: calm ? 0.25 : mix(0.22, 1, clamp(pace * 1.4)), shade: 1 };

        const b = bike.current;
        if (b) {
            const lean = window.matchMedia("(pointer: coarse)").matches, most = Math.min(window.devicePixelRatio || 1, lean ? 2.5 : 2, Math.sqrt((lean ? 2.4e6 : 7.4e6) / (w * h))), dpr = most * L.cut, size = `${w}x${h}x${dpr.toFixed(3)}`;
            if (size !== L.size) { L.size = size; b.resize(w, h, dpr); L.key = ""; }
            const key = [s, pose.heading, pose.pitch * 3, pose.sink * 3, pose.stand, pose.steer].map((n) => n.toFixed(4)).join();
            if (key !== L.key) { L.key = key; L.cut = L.pace(w, most) / most; if (L.pace.lost) { b.destroy(); bike.current = null; bed.current!.querySelector("canvas")?.remove(); setStill(true); return; } // a slow machine gets fewer pixels, never fewer frames
                if ((k <= 0 && q === 0) || q >= 1) b.clear(); else b.draw(pose, eye); }
            if (!L.born) L.born = f.t; bed.current!.style.opacity = String(clamp((f.t - L.born) / 0.3 + (k <= 0 ? 1 : 0)));
        } else L.size = L.size || "-";
        if (calm && pic.current) { const W = 2.3 * ppm; pic.current.style.cssText = `width:${W.toFixed(1)}px;left:${(X - W / 2).toFixed(1)}px;top:${(Y - W * 0.72).toFixed(1)}px`; }

        // its name stands up letter by letter as it rides by, and goes down again behind it
        B.letters.forEach((el, i) => { const a0 = mix(t.name[0], t.name[1] - 0.3, i / 3), up = calm ? 1 : soft(e, a0, a0 + 0.3) * (1 - soft(q, 0.10 + (3 - i) * 0.10, 0.42 + (3 - i) * 0.10)); el.style.transform = up >= 1 ? "" : `perspective(1100px) rotateX(${((1 - up) * 89).toFixed(2)}deg)`; el.style.opacity = up >= 1 ? "" : clamp((up - 0.12) / 0.35).toFixed(3); /* each one stands up from the ground like a sign, whole */ });
        const top = (1 - e) * h, held = t.hold; over("ride", top < 40 && e < held + 0.95 ? "light" : "");

        // words, phone and figures; when the scooter leaves, they go up with the page
        const show = (el: HTMLElement | null, a0: number, by: number, gone = 0) => { if (!el) return; const on = calm ? 1 : clamp(a0), o = on * (1 - gone); el.style.opacity = o.toFixed(3); el.style.transform = `translate3d(0,${((1 - on) * by - gone * 40).toFixed(1)}px,0)`; const off = o < 0.02 || e > t.hold + 0.6; if (el.inert !== off) { el.inert = off; el.style.visibility = off ? "hidden" : ""; } };
        const away = tall && !calm ? soft(e, 1.82, 2.04) : 0;
        show(words.current, soft(e, t.words[0], t.words[1]), 34, tall ? away : soft(q, 0, 0.26)); show(panel.current, soft(e, t.phone[0], t.phone[1]), 60); show(ask.current, soft(e, t.ask[0], t.ask[1]), 26, soft(q, 0, 0.14));
        if (!tall) { const p = calm ? 1 : soft(e, t.phone[0], t.phone[1]); phone.current!.style.transform = `translate3d(0,${((1 - p) * h * 0.62).toFixed(1)}px,0) rotate(${((1 - p) * 9).toFixed(2)}deg)`; phone.current!.style.visibility = p <= 0 ? "hidden" : ""; }
        const ready = k >= 0.985 && q === 0 && !calm, G = grip.current!; if (G.inert === ready) G.inert = !ready; const turned = String(Math.round(L.yaw / R)); if (L.said.get("turn") !== turned) { L.said.set("turn", turned); G.setAttribute("aria-valuenow", turned); } G.style.cssText = `left:${(X - ppm * 0.78).toFixed(0)}px;top:${(Y - ppm * 1.02).toFixed(0)}px;width:${(ppm * 1.56).toFixed(0)}px;height:${(ppm * 1.22).toFixed(0)}px`;
        hint.current!.dataset.on = ready && !L.used ? "" : "no"; if (hint.current!.dataset.on === "") delete hint.current!.dataset.off; hint.current!.style.top = `${(tall ? B.panelY - 30 : Y + ppm * 0.215).toFixed(0)}px`; hint.current!.style.left = `${X.toFixed(0)}px`;

        // the app's figures, from its own sums
        const km = RIDE_KM * done, sum = battery(km), goal = load.current ? sum.two : sum.alone; L.left = Number.isNaN(L.left) || calm ? goal : Math.abs(goal - L.left) < 0.02 ? goal : L.left + (goal - L.left) * (1 - Math.exp(-7 * dt));
        const say: Record<string, string> = { pc: String(Math.round(sum.percent)), left: String(Math.round(L.left)), km: `${km.toFixed(1)} km`, min: `${Math.round((km / 24.6) * 60)} min`, up: `${Math.round(climb(km))} m`, speed: String(Math.round(q > 0 ? 24 * soft(q, 0, 0.9) : k >= 1 ? 0 : 27 * (1 - k) ** 0.9 * clamp(k * 30))) };
        for (const key in say) if (L.said.get(key) !== say[key]) { L.said.set(key, say[key]); sec.current!.querySelectorAll<HTMLElement>(`[data-v="${key}"]`).forEach((n) => { n.textContent = say[key]; }); }
        const bar = sum.percent.toFixed(1); if (L.said.get("bar") !== bar) { L.said.set("bar", bar); sec.current!.querySelectorAll<HTMLElement>("[data-bar]").forEach((n) => { n.style.transform = `translateX(${(sum.percent - 100).toFixed(2)}%)`; }); }
        if (!tall && app.current) {
            road(201);
            const u = done * 199.99, i = Math.floor(u), [ax, ay, ar] = L.way[i], [bx, by, br] = L.way[i + 1], at = `rotate(${(-mix(ar, br, u - i)).toFixed(2)}) translate(${(-mix(ax, bx, u - i)).toFixed(2)} ${(-mix(ay, by, u - i)).toFixed(2)})`;
            if (L.said.get("map") !== at) { L.said.set("map", at); app.current.querySelector("[data-map]")!.setAttribute("transform", at); }
        }
    });

    const figure = (k: string, label: string, first: string) => <div className="vv-stat"><b data-v={k}>{first}</b><span>{label}</span></div>;
    return (
        <section ref={sec} className={`ride ${still ? "is-still" : ""}`} aria-labelledby="ride-title">
            <div className="ride-stage">
                <div className="ride-ground"><h2 ref={name} id="ride-title" className="ride-name display" aria-label="Vivi">{["V", "i", "v", "i"].map((c, i) => <span key={i} aria-hidden><i>{c}</i></span>)}</h2></div>
                <div ref={words} className="ride-words"><p>My own Android app for my own electric scooter. It learns how I ride, and says how far the battery still goes, alone or with someone on the back.</p></div>
                <div ref={bed} aria-hidden className="ride-bed">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {still && <picture><source media="(max-aspect-ratio: 4/5)" srcSet="/world/ride/still-tall.webp" /><img ref={pic} src="/world/ride/still-wide.webp" alt="" /></picture>}
                </div>
                <div ref={phone} className="ride-phone" role="group" aria-label="The app on a phone, during a ride"><PhoneFront droid><Screen ref={app} two={two} onTwo={setTwo} /></PhoneFront></div>
                <div ref={grip} className="ride-grip" role="slider" tabIndex={0} aria-label="Turn the scooter" aria-valuemin={-166} aria-valuemax={166} aria-valuenow={0} />
                <p ref={hint} aria-hidden className="ride-hint"><svg width="30" height="14" viewBox="0 0 30 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2 5.2C5.6 9.6 10 11.6 15 11.6S24.400 9.600 28 5.200M2 10.400V5.200H7.200M28 10.400V5.200H22.800" /></svg>Drag to turn</p>
                <div ref={ask} className="ride-ask vv-type"><p className="ride-far"><b data-v="left" data-two={two || undefined}>28</b> km left</p><Rider two={two} onTwo={setTwo} name="Who is on the scooter" /></div>
                <div ref={panel} className="ride-panel vv-type">
                    <div className="vv-row"><span className="vv-pc"><i>≈</i><b data-v="pc">78</b><i>%</i></span><span className="vv-left" data-two={two || undefined}><b data-v="left">28</b> km left</span></div>
                    <div className="vv-bar"><i data-bar /></div>
                    <div className="vv-stats">{figure("km", "Distance", "0.0 km")}{figure("min", "Time", "0 min")}{figure("speed", "km/h", "27")}</div>
                    <Rider two={two} onTwo={setTwo} name="Who is on the scooter" />
                </div>
            </div>
            <div aria-hidden className="ride-end" />
        </section>
    );
}
