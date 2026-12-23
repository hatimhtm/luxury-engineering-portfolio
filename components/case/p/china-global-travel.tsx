"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, type CSSProperties } from "react";
import { ArrowRight } from "@phosphor-icons/react";
import { clamp } from "@/components/world/story";
import type { Life, Set, Tick } from "../kit";
import { sized } from "../kit";

type Lang = "en" | "fr" | "ar" | "zh";
/** lang: what is written now. to: what it is turning into, behind the mist */
type S = { lang: Lang; to: Lang };
/** the first words of the real website, as it says them */
const WORDS: Record<Lang, { name: string; eye: string; title: string; sub: string; cta: string }> = {
    en: { name: "English", eye: "Bespoke journeys · Jiangxi, China", title: "Jiangxi, considered.", sub: "Porcelain turned by hand. Temples older than language. A province most maps forget.", cta: "Begin a conversation" },
    fr: { name: "Français", eye: "Voyages sur mesure · Jiangxi, Chine", title: "Le Jiangxi, posément.", sub: "Porcelaine tournée à la main. Temples plus anciens que la langue. Une province oubliée des cartes.", cta: "Engager la conversation" },
    ar: { name: "العربية", eye: "رحلاتٌ على المقاس · جيانغشي، الصين", title: "جيانغشي، على مَهَل.", sub: "خزفٌ يدور تحت أصابعَ صبور. معابدُ سبقت اللغة. مقاطعةٌ غفلت عنها الخرائط.", cta: "ابدأوا حواراً" },
    zh: { name: "中文", eye: "定制之旅 · 中国 江西", title: "江西，从容以思。", sub: "云雾下的山脉。先于语言的庙宇。地图遗忘的一方静境。", cta: "开启一段对谈" },
};
const LANGS = Object.keys(WORDS) as Lang[], step = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** soft noise that repeats without a seam, made once */
let cloth: Float32Array | null = null;
function noise() {
    if (cloth) return cloth; const n = 256, out = new Float32Array(n * n); let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const [c, k] of [[4, 0.5], [8, 0.27], [16, 0.15], [32, 0.08]]) { const g = Float32Array.from({ length: c * c }, rnd), s = n / c; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const gx = x / s, gy = y / s, x0 = gx | 0, y0 = gy | 0, fx = step(0, 1, gx - x0), fy = step(0, 1, gy - y0), at = (i: number, j: number) => g[((y0 + j) % c) * c + ((x0 + i) % c)]; out[y * n + x] += k * ((at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy); } }
    let lo = 1, hi = 0; out.forEach((v) => { lo = Math.min(lo, v); hi = Math.max(hi, v); }); for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo); return (cloth = out);
}

function World({ s, tick }: { s: S; tick: Tick }) {
    const room = useRef<HTMLDivElement>(null), now = useRef(s), wake = useRef(() => {}); now.current = s;
    useEffect(() => { wake.current(); }, [s]);
    useEffect(() => {
        const el = room.current!, page = el.closest<HTMLElement>(".case")!, cv = el.querySelector("canvas")!, g = cv.getContext("2d")!, name = el.querySelector<HTMLElement>(".cp-name")!, land = el.querySelector<HTMLElement>(".cp-land")!, pine = el.querySelector<HTMLElement>(".cp-pine")!;
        const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, T = noise(), F = { a: 0, q: 0, w: 1, h: 1, tall: false }, hand = { x: -1, y: -1, on: 0, px: -1, py: -1 };
        let raf = 0, last = 0, t = 0, shut = calm ? 0 : 1, turn = 0, side: Lang = now.current.lang, W = 0, H = 0, img: ImageData, open: Float32Array, met = false, skip = false;
        const size = () => { const w = F.tall ? 60 : 128, h = F.tall ? 128 : 80; if (w === W && h === H) return; W = cv.width = w; H = cv.height = h; img = g.createImageData(W, H); open = new Float32Array(W * H); };
        const read = (x: number, y: number) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, a = (y0 & 255) << 8, b = ((y0 + 1) & 255) << 8, c = x0 & 255, d = (x0 + 1) & 255; return (T[a + c] * (1 - fx) + T[a + d] * fx) * (1 - fy) + (T[b + c] * (1 - fx) + T[b + d] * fx) * fy; };
        const draw = (now_: number) => {
            raf = 0; const dt = last ? Math.min(0.05, (now_ - last) / 1000) : 1 / 60; last = now_; t += dt; const { a, q, w, h, tall } = F, st = now.current; size();
            // the mist parts when the page arrives, and closes for a moment while the language turns
            shut = Math.max(0, shut - dt / 1.7); const busy = st.to !== st.lang ? 1 : 0; turn += (busy - turn) * (calm ? 1 : 1 - Math.exp(-(busy ? 9 : 3.2) * dt)); if (st.lang !== side && (turn > 0.8 || calm)) side = st.lang;
            const rtl = side === "ar", m = rtl ? 1 : -1, story = step(0, 0.075, q), words = step(0.42, 0.72, a), pass = step(0.16, 0.46, a) * (1 - step(0.56, 0.92, a)), cover = Math.max(step(0, 1, shut), step(0, 1, turn) * 1.02, pass * (tall ? 0.5 : 0.62));
            // the land: the name goes down behind the peaks; then we come nearer, and the peaks make room for the words
            name.style.transform = `translate3d(0,${(a * (tall ? 20 : 30)).toFixed(2)}vh,0)`; name.style.opacity = (1 - step(0.3, 0.52, a)).toFixed(3);
            land.style.transform = `translate3d(${(m * -(tall ? 2 + a * 4 + story * -30 + q * 62 : 3 + a * 9 + story * -10 + q * 11)).toFixed(2)}vw,${((tall ? a * (h < 760 ? -60 : -25) : a * 5) + story * (tall ? 58 : 48) - q * (tall ? 9 : 10)).toFixed(2)}vh,0) scale(${((1 + a * (tall ? 0.12 : 0.14)) * m).toFixed(4)},${(1 + a * (tall ? 0.12 : 0.14)).toFixed(4)})`;
            pine.style.transform = `translate3d(${(rtl ? -(w - sized(pine).wide) : 0).toFixed(1)}px,${(tall ? step(0, 0.5, a) * 110 * (1 - story) + story * 38 : a * 8 + story * 40).toFixed(2)}%,0) scaleX(${rtl ? -1 : 1})`;
            // the hand opens it, and it closes again by itself
            const fade = Math.exp(-dt / (1.5 + 1.7 * words)), asp = w / h; for (let i = 0; i < open.length; i++) open[i] *= fade;
            if (!calm && !met && a < 0.1 && t > 1.9 && t < 4.4) { const k = (t - 1.9) / 2.5; hand.x = 0.86 - k * 0.5; hand.y = (tall ? 0.8 : 0.74) + Math.sin(k * 6) * 0.05; hand.on = 0.8; } // once, by itself, to show that it can
            if (hand.on > 0.02) { const far = hand.px < 0 ? 0 : Math.hypot((hand.x - hand.px) * asp, hand.y - hand.py), n = Math.min(12, 1 + ((far / 0.05) | 0)), r = tall ? 0.115 : 0.17; for (let s_ = 1; s_ <= n; s_++) { const cx = hand.px < 0 ? hand.x : hand.px + (hand.x - hand.px) * (s_ / n), cy = hand.py < 0 ? hand.y : hand.py + (hand.y - hand.py) * (s_ / n), x0 = Math.max(0, ((cx - (r * 2) / asp) * W) | 0), x1 = Math.min(W, ((cx + (r * 2) / asp) * W + 1) | 0), y0 = Math.max(0, ((cy - r * 2) * H) | 0), y1 = Math.min(H, ((cy + r * 2) * H + 1) | 0); for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const dx = ((i + 0.5) / W - cx) * asp, dy = (j + 0.5) / H - cy, v = Math.exp(-(dx * dx + dy * dy) / (r * r)) * hand.on; if (v > open[j * W + i]) open[j * W + i] = v; } } hand.px = hand.x; hand.py = hand.y; hand.on *= Math.exp(-dt / 0.35); } else hand.px = hand.py = -1;
            const d = img.data; let k = 0;
            for (let j = 0; j < H; j++) { const y = (j + 0.5) / H, sea = step(tall ? 0.74 : 0.6, tall ? 0.92 : 0.84, y) * 0.86, under = 0.4 + step(0.9, 1, y) * 0.3, lead = tall ? 0 : step(0.68, 0.8, y) * (1 - words), /* clouds over the peaks, there to be opened by hand */ veil = words * (1 - story) * (tall ? 0.52 * step(0.1, 0.27, y) : 0.55 * step(0.2, 0.46, y)), row = tall ? step(0.33, 0.44, y) : 1; for (let i = 0; i < W; i++, k++) {
                const x = (i + 0.5) / W, u = rtl ? 1 - x : x, n = read(x * asp * 74 + t * 3.2, y * 92 - t * 0.7) * 0.62 + read(x * asp * 176 - t * 4.6, y * 200 + t * 1.4) * 0.38, say = row * (tall ? 1 : 1 - step(0.4, 0.7, u + (n - 0.5) * 0.34)) * words, low = lead * (1 - step(0.26, 0.42, u)), hold = Math.max(say * (1 - story), low, story * 0.8);
                const D = Math.max(sea * (1 - story), say * (1 - story), low, under * story, cover, veil), thick = clamp(D * 1.95 - (1 - n) * 0.94), hole = step(0.16, 0.74, open[k] * (0.62 + n * 0.7)) * (1 - hold) * (1 - cover);
                const o = k * 4, l = n * 13; d[o] = 229 + l; d[o + 1] = 236 + l; d[o + 2] = 243 + l * 0.9; d[o + 3] = thick * (1 - hole) * 251; } }
            g.putImageData(img, 0, 0);
            if (!calm) { skip = !skip; raf = requestAnimationFrame(draw); }
        };
        const go = () => { if (!raf && seen) raf = requestAnimationFrame(draw); }; wake.current = go; let seen = true;
        const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = 0; go(); } else { cancelAnimationFrame(raf); raf = 0; } }); io.observe(el);
        const touch = (x: number, y: number) => { const r = el.getBoundingClientRect(); hand.x = x / r.width; hand.y = (y - r.top) / r.height; hand.on = 1; met = true; };
        const mouse = (e: PointerEvent) => { if (e.pointerType === "mouse") touch(e.clientX, e.clientY); }, finger = (e: TouchEvent) => { const f = e.touches[0]; if (f) touch(f.clientX, f.clientY); };
        page.addEventListener("pointermove", mouse); page.addEventListener("touchstart", finger, { passive: true }); page.addEventListener("touchmove", finger, { passive: true });
        const was = tick.current; tick.current = (p, a, q, f) => { was?.(p, a, q, f); Object.assign(F, { a, q, w: f.w, h: f.h, tall: f.tall }); go(); };
        return () => { cancelAnimationFrame(raf); io.disconnect(); tick.current = was; wake.current = () => {}; page.removeEventListener("pointermove", mouse); page.removeEventListener("touchstart", finger); page.removeEventListener("touchmove", finger); };
    }, [tick]);
    return (
        <div ref={room} className="cp-room">
            <b className="cp-name display"><span>Cloud</span> <span>Pavilion</span></b>
            <picture><source media="(max-width: 959.98px)" srcSet="/world/case/cp-peaks-s.webp" /><img className="cp-land" src="/world/case/cp-peaks.webp" alt="" /></picture>
            <canvas className="cp-mist" /><img className="cp-pine" src="/world/case/cp-pine.webp" alt="" />
        </div>
    );
}

function Try({ s, set }: { s: S; set: Set<S> }) {
    const box = useRef<HTMLDivElement>(null), late = useRef(0), w = WORDS[s.lang], ar = s.lang === "ar";
    useEffect(() => { box.current!.closest<HTMLElement>(".case-try")!.dir = ar ? "rtl" : "ltr"; }, [ar]);
    useEffect(() => () => clearTimeout(late.current), []);
    const pick = (l: Lang) => { if (l === s.to) return; clearTimeout(late.current); set((o) => ({ ...o, to: l })); late.current = window.setTimeout(() => set((o) => ({ ...o, lang: l })), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 430); };
    return (
        <div ref={box} className="cp-play">
            <div className="cp-langs" role="group" aria-label="Language of the page" dir="ltr" style={{ "--at": LANGS.indexOf(s.to) } as CSSProperties}><i aria-hidden />{LANGS.map((l) => <button key={l} type="button" lang={l} aria-pressed={l === s.to} onClick={() => pick(l)}>{WORDS[l].name}</button>)}</div>
            <div key={s.lang} lang={s.lang} dir={ar ? "rtl" : "ltr"} className={`cp-words is-${s.lang}${s.to !== s.lang ? " is-out" : ""}`} aria-live="polite">
                <p className="cp-eye">{w.eye}</p><p className="cp-title">{w.title}</p><p className="cp-sub">{w.sub}</p>
                <a href={`https://hatimhtm.github.io/china-global-travel/${s.lang}/`} target="_blank" rel="noopener noreferrer">{w.cta}<ArrowRight size={20} weight="bold" /></a>
            </div>
        </div>
    );
}
const life: Life<S> = { first: { lang: "en", to: "en" }, World, Try, Open: () => null, shots: [{ src: "/world/case/cp-ar.webp", say: "In Arabic the page starts from the right." }, { src: "/world/case/cp-zh.webp", say: "In Chinese it has its own letters." }, { src: "/world/case/cp-ask.webp", say: "Five short questions begin a journey." }] };
export default life;
