/**
 * The story of Home, told in screens of scrolling. Nothing here draws: for a place in the scroll it says where the phone stands, what is open
 * on it, and how much of the app has come out into the page. A computer and a phone each have their own beats.
 */
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 to 1 between two places in the scroll, starting and stopping softly */
export const go = (p: number, a: number, b: number) => { const t = clamp((p - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };
const out = (p: number, a: number, b: number) => 1 - (1 - clamp((p - a) / (b - a))) ** 3;
const line = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
type Span = [number, number];
const over = (p: number, s: Span) => go(p, s[0], s[1]);
/** a value with stops: [place, value], eased from each to the next */
const path = (p: number, stops: Span[]) => { let v = stops[0][1]; for (let i = 1; i < stops.length; i++) v = mix(v, stops[i][1], go(p, stops[i - 1][0], stops[i][0])); return v; };
/** once round, slowest where the back faces us */
const round = (p: number, s: Span) => { const t = line(p, s[0], s[1]); return t - (0.82 * Math.sin(4 * Math.PI * t)) / (4 * Math.PI); };

/** When things happen, in screens of scrolling. `word` is the large name, `text` the lines beside it, `at` where a press on the icon lands (after the name has risen: word + 0.5). */
const WIDE = {
    length: 11.8, hero: [0.12, 0.72] as Span, open: [0.3, 0.9] as Span, day: [0.42, 1.2] as Span, back: [0, 0.001] as Span, push: [1.0, 1.35] as Span, cards: [0.85, 1.5] as Span, cardsIn: [2.05, 2.42] as Span,
    turn: [2.4, 3.8] as Span, dusk: [3.22, 4.1] as Span, stars: [4.0, 5.05] as Span, dawn: [5.3, 6.0] as Span, shut: [5.3, 5.7] as Span, tub: [5.74, 6.14] as Span,
    taps: [6.42, 6.7, 6.98], swell: [7.12, 7.42] as Span, run: [7.36, 8.0] as Span, flood: [7.62, 8.35] as Span, last: [8.55, 9.0] as Span, sink: [9.2, 10.0] as Span, film: [9.85, 10.2] as Span, zoom: [10.4, 11.3] as Span,
    word: { gopilates: [0.95, 2.2] as Span, estelle: [3.9, 5.05] as Span, tubig: [5.88, 9.35] as Span, films: [11.15, 99] as Span }, text: { gopilates: [1.05, 2.15] as Span, estelle: [4.05, 5.0] as Span, tubig: [6.0, 9.1] as Span, films: [11.1, 99] as Span },
    at: { gopilates: 1.62, estelle: 4.75, tubig: 6.4, films: 11.6 },
};
const TALL: typeof WIDE = {
    length: 11.9, hero: [0.06, 0.34], open: [0.1, 0.55], day: [0.8, 1.45], back: [0.72, 1.4], push: [1.3, 1.6], cards: [1.95, 2.5], cardsIn: [2.95, 3.3],
    turn: [3.25, 4.5], dusk: [3.95, 4.75], stars: [4.75, 5.6], dawn: [5.85, 6.5], shut: [5.85, 6.2], tub: [6.24, 6.6],
    taps: [6.85, 7.1, 7.35], swell: [7.48, 7.75], run: [7.7, 8.3], flood: [7.95, 8.65], last: [8.85, 9.25], sink: [9.45, 10.2], film: [10.05, 10.4], zoom: [10.55, 11.35],
    word: { gopilates: [1.2, 3.1], estelle: [4.55, 5.65], tubig: [6.3, 9.55], films: [11.2, 99] }, text: { gopilates: [1.35, 2.0], estelle: [4.7, 5.6], tubig: [6.44, 7.6], films: [11.2, 99] },
    at: { gopilates: 1.72, estelle: 5.4, tubig: 6.82, films: 11.7 },
};
export const beats = (tall: boolean) => (tall ? TALL : WIDE);
export type Scene = keyof typeof WIDE.at;
export const SCENES: Scene[] = ["gopilates", "estelle", "tubig", "films"];

/** The window, and what its words need. `sh` is the height that is always free of the browser's bars; `foot` is where the lines at the bottom begin on a phone. */
export type Layout = { w: number; h: number; sh: number; tall: boolean; left: number; nav: number; foot: number; em: (word: string) => number };
export type Card = { x: number; y: number; z: number; turn: number; lean: number; roll: number; size: number; k: number };
export type Word = { text: string; x: number; base: number; size: number; rise: number; gone: number; ink: [number, number, number]; afloat: number };
export type State = {
    phone: { x: number; y: number; size: number; yaw: number; pitch: number; roll: number };
    /** which app is on the phone, how far it has grown out of its icon; and how far the page itself is the phone's screen */
    app: string; open: number; push: number; zoom: number; page: number; slot: number;
    day: number; dusk: number; dawn: number; stars: number; white: number; tint: number;
    flood: number; levelIn: number; sea: number; swellAt: [number, number, number]; swell: number; heads: number; tails: number; beads: number; deep: number; amount: number; tap: number; wave: number;
    film: number; glow: number; shade: number; dark: number; float: number; lean: number; cards: Card[]; word: Word | null; cookie: { in: number; free: number; awake: number };
};

const INK = { gopilates: [0.055, 0.231, 0.173], estelle: [0.957, 0.925, 0.867], tubig: [0.043, 0.243, 0.42] } as const, NAME = { gopilates: "GoPilates", estelle: "Estelle", tubig: "Tubig" } as const;
const WIDTH = 71.85 / 150.01, LIT = 144.73 / 150.01;

/** where the large name stands: on a computer it runs up to the phone and a little behind it, on a phone it spans the page and the device covers its feet */
export function wordAt(L: Layout, text: string, edge: number) {
    const em = Math.max(L.em(text), 0.5);
    if (L.tall) { const size = Math.min((L.w - 32) / em, L.w * 0.30, L.sh * 0.17), x = (L.w - em * size) / 2; return { text, x, size, base: L.nav + 10 + size * 0.7 }; }
    const size = Math.min((edge - L.left) / em, L.h * 0.35); return { text, x: L.left - size * 0.03, size, base: L.h * 0.535 };
}

/** x and y are parts of the window from its middle (y up), size is the phone's height as a part of the window's height */
export function tell(p: number, L: Layout): State {
    const T = L.tall, B = beats(T), wide = L.w / L.h;
    // room for the words: on a computer they stand on the left; on a phone the name is above, the lines are below
    const side = T ? 0 : clamp(0.215 + (wide - 1.6) * 0.02, 0.17, 0.25), full = T ? Math.max(2.72 * wide, 1.2) : Math.max(2.72, 1.2 * wide);
    const spot = (name: string) => wordAt(L, name, 0), topOf = (name: string) => (T ? spot(name).base - spot(name).size * 0.10 : 0), sizeFor = (name: string) => (T ? Math.min((L.foot - 14 - topOf(name)) / L.h, (0.86 * wide) / WIDTH) : Math.min(0.80, 0.51 * wide));
    const size = sizeFor("GoPilates"), nightly = T ? Math.min((L.foot - 14 - spot("Estelle").base - L.sh * 0.125) / L.h, (0.86 * wide) / WIDTH) : sizeFor("Estelle"), wet = sizeFor("Tubig"), yFor = (name: string, s: number) => (T ? 0.5 - topOf(name) / L.h - s / 2 : -0.045);
    const low = yFor("GoPilates", size), lowN = T ? 0.5 - (spot("Estelle").base + L.sh * 0.125) / L.h - nightly / 2 : low, lowW = yFor("Tubig", wet), lift = T ? 0.5 - L.nav / L.h - 0.02 - size * 0.86 / 2 : low;

    const { turn, cards: C, cardsIn, dawn, tub, run, last, sink, zoom: Z } = B, mid = (turn[0] + turn[1]) / 2;
    const x = path(p, [[0.1, side], [1.0, side - (T ? 0 : 0.022)], [turn[0], side - (T ? 0 : 0.022)], [mid, 0], [turn[1], side], [run[0], side], [run[1], T ? 0.03 : side + 0.05], [B.flood[1], T ? 0.17 : side + 0.12], [sink[0], T ? 0.17 : side + 0.12], [sink[1], 0]]);
    const y = T ? path(p, [[B.back[0], 0], [B.back[1], low], [C[0] - 0.05, low], [C[1], lift], [cardsIn[0], lift], [cardsIn[1], low], [turn[0], low], [turn[1], lowN], [dawn[0], lowN], [dawn[1], lowW], [B.swell[0] - 0.05, lowW], [run[0] + 0.12, lowW + 0.07], [B.flood[1], -0.19], [last[1], -0.185], [sink[0], -0.17], [sink[1], 0]])
        : path(p, [[0.1, -0.05], [1.0, low], [turn[0], low], [mid, -0.17], [turn[1], low], [B.swell[0] - 0.05, low], [run[0] + 0.12, 0.115], [B.flood[1], -0.21], [last[1], -0.20], [sink[0], -0.13], [sink[1], -0.03], [Z[0] + 0.5, 0]]);
    const s = T ? path(p, [[B.back[0], full], [B.back[1], size], [C[0] - 0.05, size], [C[1], size * 0.86], [cardsIn[0], size * 0.86], [turn[0], size], [mid, size * 1.02], [turn[1], nightly], [dawn[0], nightly], [dawn[1], wet], [B.swell[0] - 0.05, wet], [run[0] + 0.12, wet * 0.80], [B.flood[1], wet * 0.84], [sink[0], wet * 0.88], [sink[1], Math.min(0.82, 1.6 * wide)]])
        : path(p, [[0.1, size * 1.03], [1.0, size], [turn[0], size], [mid, size * 1.4], [turn[1], size], [B.swell[0] - 0.05, size], [run[0] + 0.12, size * 0.76], [B.flood[1], size * 0.82], [sink[0], size * 0.84], [sink[1], Math.min(0.80 * wide, 1.62)]]);
    // it turns to face us as the first app opens, then once all the way round between the first two
    const spun = round(p, turn), yaw = path(p, [[0, T ? 0 : -27], [0.85, T ? 0 : -9], [1.6, T ? -8 : -13], [turn[0] - 0.1, T ? 0 : -11]]) + (spun >= 1 ? 11 : spun * 371) - (T ? 11 * go(p, turn[1], turn[1] + 0.01) : 0) + path(p, [[turn[1], 0], [B.stars[1], 5], [dawn[1], T ? 0 : -11]]) + path(p, [[run[0], 0], [B.flood[1], T ? -12 : -9], [last[1], T ? -8 : -4], [sink[1], T ? 0 : 0]]) + (T ? 0 : path(p, [[sink[0], 0], [sink[1], 0]]));
    const pitch = path(p, [[0, T ? 0 : 7], [0.9, T ? 0 : 2], [1.5, 2], [turn[0], 2], [mid, -5], [turn[1], 0], [run[0], 0], [B.flood[1], 8], [sink[1], 0]]);
    const roll = path(p, [[0, T ? 0 : 7], [0.9, 0], [turn[0], 0], [mid, T ? -3.5 : -7], [turn[1], 0], [B.swell[0], 0], [run[0] + 0.12, T ? 13 : 16], [B.flood[1], 11], [sink[0], 7], [sink[1], T ? 0 : 90]]);
    const zoom = T ? 1 - over(p, B.back) + over(p, Z) : over(p, Z), size2 = s * (full / s) ** over(p, Z);
    const app = p < mid ? "gopilates" : p < (B.shut[1] + tub[0]) / 2 ? "estelle" : p < (sink[1] + B.film[0]) / 2 ? "tubig" : "films";
    const open = app === "gopilates" ? over(p, B.open) : app === "estelle" ? 1 - over(p, B.shut) : app === "tubig" ? over(p, tub) : 1;

    // the exercise cards leave the screen one after the other: round the phone on a computer; on a phone, one at a time, into a fan under the thumb
    const cards: Card[] = [], spots = T
        ? [[-0.055, -0.235, 0.16, 0, 0, -6, 0], [0.05, -0.262, 0.24, 0, 0, 4, 0.30], [0.0, -0.292, 0.32, 0, 0, -1.5, 0.60]]
        : [[0.392, 0.270, -0.10, -20, 4, 3, 0], [0.000, 0.285, 0.26, 18, 5, -4, 0.075], [0.400, -0.020, -0.05, -22, 0, -3, 0.15], [0.012, -0.300, 0.40, 16, -5, 4, 0.225], [0.386, -0.315, 0.12, -16, -5, 4, 0.30]];
    if (p > C[0] - 0.05 && p < cardsIn[1] + 0.3) spots.forEach(([cx, cy, cz, turned, lean, tip, late], i) => {
        const a = T ? out(p, C[0] + late, C[0] + late + 0.42) : out(p, C[0] + late, C[1] + late), b = go(p, cardsIn[0] + (spots.length - 1 - i) * 0.045, cardsIn[1] + (spots.length - 1 - i) * 0.045), k = a * (1 - b), arc = Math.sin(Math.PI * clamp(k)) * (T ? 0.09 : 0.05), drift = T ? 0 : (p - 1.6) * 0.05 * (1 + cz);
        cards.push({ x: mix(x, T ? cx : cx + side - 0.215, k), y: mix(y + 0.02, cy + drift, k) + arc, z: mix(-0.12, cz, Math.min(1, k * 1.5)), turn: mix(yaw, turned, k), lean: lean * k, roll: tip * k + (1 - k) * -8, size: (T ? Math.min(0.74 * wide * 0.725, 0.27) : Math.min(0.205, 0.128 * wide)) * mix(0.36, 1, k), k });
    });

    const rise = B.taps.map((t) => go(p, t, t + 0.2)), poured = rise[0] + rise[1] + rise[2], filled = over(p, last), near = p > B.taps[0] - 0.1 && p < B.taps[2] + 0.2;
    const tap = near ? Math.max(0, ...B.taps.map((t) => 1 - Math.abs(clamp((p - t + 0.03) / 0.07, -1, 1)))) : 0;
    // the water in the phone stands as in the app: 0.2 L low on the screen, 1.7 L over half. It falls as it runs out; then the sea is there.
    const top = 0.5 - y - (s * LIT) / 2, inside = mix(mix(508 - 43, 340 - 43, poured / 3), 690, go(p, run[0] + 0.1, B.flood[1] - 0.1)) / 852, own = (top + inside * s * LIT) * L.h;
    const first = T ? 0.66 : 0.80, second = T ? 0.55 : 0.53, sunk = go(p, sink[0], sink[0] + 0.7) * 1.25, flood = over(p, B.flood), sea = (mix(mix(1.16, first, flood), second, filled) - sunk) * L.h;
    const levelIn = mix(own, Math.min(own, sea), go(p, B.flood[1] - 0.35, B.flood[1]));
    const landed = Math.sin(Math.PI * clamp((p - B.flood[0]) / (B.flood[1] - B.flood[0] + 0.15)));

    // the large name of the app on show
    let word: Word | null = null;
    for (const n of ["gopilates", "estelle", "tubig"] as const) { const [a, b] = B.word[n]; if (p <= a || p >= b + 0.4) continue; const edge = (0.5 + side) * L.w - (WIDTH * size * L.h) * (n === "tubig" ? 0.42 : 0.452); word = { ...wordAt(L, NAME[n], edge), rise: line(p, a, a + 0.5), gone: line(p, b, b + 0.32), ink: [...INK[n]], afloat: n === "tubig" ? go(p, B.flood[0] + 0.3, last[1]) : 0 }; }

    const night = p > B.dusk[0] && p < dawn[1] + 0.05, first2 = T ? over(p, [B.back[0], B.back[1]]) : 1;
    return {
        phone: { x, y, size: size2, yaw, pitch, roll }, app, open, push: over(p, B.push), zoom, page: 0, slot: 0,
        day: over(p, B.day) * (1 - go(p, B.dusk[1] - 0.05, B.dusk[1])), dusk: night ? line(p, B.dusk[0], B.dusk[1]) : 0, dawn: line(p, dawn[0], dawn[1]), stars: line(p, B.stars[0], B.stars[1]), white: p > B.dusk[1] && p < sink[1] ? 1 : 0, tint: 0,
        flood: p > B.flood[0] - 0.02 ? 1 : 0, levelIn, sea, swellAt: [x * L.w + L.w / 2, landed * (T ? 70 : 90), L.w * mix(0.07, 0.42, flood)], swell: over(p, B.swell) * (1 - go(p, B.flood[1] - 0.1, B.flood[1] + 0.1)), heads: line(p, run[0], run[1]) * 1.25, tails: line(p, B.flood[0] + 0.25, B.flood[1] + 0.1) * 1.25, beads: go(p, run[0] + 0.1, run[1]) * (1 - go(p, sink[0], sink[0] + 0.4)), deep: line(p, sink[0] + 0.1, sink[1] + 0.05),
        amount: poured + filled, tap, wave: mix(0.55, 1, go(p, B.swell[0], B.flood[1])) * (T ? 0.75 : 1),
        film: over(p, B.film), glow: p > B.film[0] - 0.1 ? over(p, B.film) * (1 - over(p, Z)) : 0, shade: (p < run[1] ? 1 - go(p, B.dusk[0], B.dusk[0] + 0.4) + go(p, dawn[0] + 0.3, dawn[1]) : 1 - go(p, B.flood[0], B.flood[1])) * first2, dark: night ? go(p, B.dusk[0] + 0.1, B.dusk[1]) * (1 - over(p, dawn)) : go(p, sink[0] + 0.2, sink[1]),
        float: (1 - go(p, sink[0], sink[1])) * first2, lean: (1 - go(p, tub[0], tub[1]) + go(p, run[0], B.flood[1]) - go(p, sink[0], sink[1])) * first2, cards, word,
        cookie: { in: go(p, tub[0] + 0.18, tub[1]) * (1 - go(p, sink[0] + 0.25, sink[0] + 0.6)), free: go(p, run[0] + 0.02, B.flood[1] - 0.06), awake: p < B.taps[1] - 0.05 ? 0 : p < last[0] + 0.25 ? 1 : 2 },
    };
}

/** Any other app, open in front of the first scene: `k` runs from its icon (0) to open (1). A phone app fills the phone; a Mac app or a dashboard is a window that comes to the front. */
export function tellGuest(s: State, L: Layout, id: string, kind: "phone" | "window", k: number): State {
    if (k <= 0) return s;
    const e = L.tall ? 0 : k, w = kind === "window";
    return { ...s, app: id, open: w ? 0 : k, push: 0, tint: k, day: 0, word: null, cards: [], phone: { ...s.phone, x: s.phone.x + e * (w ? 0.10 : 0), y: s.phone.y + e * (w ? 0.02 : 0.005), size: s.phone.size * (1 + e * (w ? -0.05 : 0.02)), yaw: mix(s.phone.yaw, w ? -30 : -14, e), pitch: mix(s.phone.pitch, w ? 5 : 3, e), roll: mix(s.phone.roll, w ? 6 : 1.5, e) } };
}

/** from one place in the story straight to another, without what lies between: everything goes at once */
export function between(a: State, b: State, k: number): State {
    if (k >= 1) return b; if (k <= 0) return { ...a, app: a.open > b.open ? a.app : b.app };
    const go2 = <V,>(u: V, v: V, q = k): V => { if (typeof u === "number") return mix(u, v as number, q) as V; if (Array.isArray(u)) return u.map((n, i) => go2(n, (v as unknown[])[i], q)) as V; if (u && typeof u === "object") return Object.fromEntries(Object.keys(u).map((n) => [n, go2((u as Record<string, unknown>)[n], (v as Record<string, unknown>)[n], q)])) as V; return v; };
    const own = a.zoom > 0.5 && b.zoom < 0.5 && b.app !== "films", up = b.open >= a.open, away = clamp(1 - k * 2.6), here = clamp(k * 2 - 1), film = (up ? b : a).app === "films"; // to and from the film the page only turns dark, with no water on the way
    return { ...go2({ ...a, cards: [], word: null }, { ...b, cards: [], word: null }), app: up ? b.app : a.app, open: up ? mix(0, b.open, own ? go(k, 0, 0.62) : k) : mix(a.open, 0, k), ...(own ? { zoom: 1 - go(k, 0.42, 1), phone: go2(a.phone, b.phone, go(k, 0.42, 1)) } : {}), ...(film ? { flood: 0, deep: 0, swell: 0, beads: 0, white: 0, dusk: 0, dawn: 0, sea: 1e5, levelIn: 1e5, glow: 0, day: a.day * (1 - k), dark: up ? go(k, 0, 0.7) : 1 - go(k, 0.3, 1), tint: up ? go(k, 0, 0.7) : 1 - go(k, 0.3, 1) } : { flood: b.flood || a.flood ? 1 : 0 }),
        cards: up ? b.cards.map((c) => ({ ...c, x: mix(b.phone.x, c.x, here), y: mix(b.phone.y, c.y, here), k: c.k * here })) : a.cards.map((c) => ({ ...c, x: mix(a.phone.x, c.x, away), y: mix(a.phone.y, c.y, away), k: c.k * away })),
        word: up ? b.word && { ...b.word, rise: b.word.rise * clamp(k * 1.8 - 0.8) } : a.word && { ...a.word, gone: Math.max(a.word.gone, 1 - away) } };
}

/** The end of the page: the phone comes up from below, on its last page of apps, and stops with the empty place in clear view. `slot` is that place, in parts of the screen from its middle. */
export function tellLast(e: number, L: { w: number; h: number; tall: boolean }, slot: [number, number], page: number): State {
    const T = L.tall, wide = L.w / L.h, k = go(e, 0.92, 1.62), turn = go(e, 0.15, 1.62), size = Math.min(1.42, 0.92 * wide), first = size * 0.9;
    const restX = 0.265 - (slot[0] * WIDTH * size * 0.93) / wide, restY = Math.min(0.5 - 0.42 - slot[1] * LIT * size, 0.385 - size * 0.5); /* its clock and island stay under the menu */
    const base = tell(0, { w: L.w, h: L.h, sh: L.h, tall: false, left: 0, nav: 0, foot: L.h, em: () => 5 }), still = { app: "gopilates", open: 0, push: 0, page, word: null, cards: [], sea: L.h * 2, shade: 1, lean: 0.6, float: 1, zoom: 0 };
    if (T) { // on a phone it comes up whole, then we go into its screen and the page is the home screen once more
        const up = go(e, 0.15, 1.02), into = go(e, 1.0, 1.5), rest = Math.min(0.80, (0.84 * wide) / WIDTH), full = Math.max(2.72 * wide, 1.2);
        return { ...base, ...still, phone: { x: 0, y: mix(mix(-0.52, -0.03, up), 0, into), size: rest * (full / rest) ** into, yaw: mix(-38, 0, up), pitch: mix(9, 0, up), roll: mix(8, 0, up) }, zoom: into, slot: go(e, 1.4, 1.75), shade: 1 - into, lean: 0.6 * (1 - into), float: 1 - into };
    }
    return { ...base, ...still, phone: { x: mix(restX + 0.03, restX, k), y: mix(restY - 0.5, restY, go(e, 0.2, 1.62)), size: mix(first, size, k), yaw: mix(-52, -15, turn), pitch: mix(10, 3, turn), roll: mix(9, 5, turn) }, slot: go(e, 1.2, 1.6) };
}
