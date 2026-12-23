/** How the scooter rides through its scene, and what its app says on the way. Nothing here draws. */
import { WB, type Eye } from "./engine";
const R = Math.PI / 180, MID = WB / 2 - 0.03;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const soft = (p: number, a: number, b: number) => { const t = clamp((p - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };

/** a bend of the road: where its middle lies (metres from where the ride ends, negative = before), how long it is, how far it turns (degrees, left is positive) */
type Bend = [at: number, long: number, turn: number];
type Road = { from: number; to: number; at: (s: number) => { x: number; y: number; heading: number; bend: number } };
/** The road is laid backwards and forwards from the place where the scooter stops. */
function road(end: number, bends: Bend[], from: number, to: number): Road {
    const st = 0.02, n0 = Math.round(-from / st), n = n0 + Math.round(to / st), X = new Float32Array(n + 1), Y = new Float32Array(n + 1);
    const heading = (s: number) => bends.reduce((h, [at, long, turn]) => h + turn * R * (soft(s, at - long / 2, at + long / 2) - (at < 0 ? 1 : 0)), end * R);
    for (let i = n0; i < n; i++) { const h = heading((i - n0 + 0.5) * st); X[i + 1] = X[i] + Math.cos(h) * st; Y[i + 1] = Y[i] + Math.sin(h) * st; }
    for (let i = n0; i > 0; i--) { const h = heading((i - n0 - 0.5) * st); X[i - 1] = X[i] - Math.cos(h) * st; Y[i - 1] = Y[i] - Math.sin(h) * st; }
    return { from, to, at(s) { const f = clamp((s - from) / st, 0, n), i = Math.min(n - 1, Math.floor(f)), t = f - i, h = heading(s); return { x: mix(X[i], X[i + 1], t), y: mix(Y[i], Y[i + 1], t), heading: h, bend: (heading(s + 0.03) - heading(s - 0.03)) / 0.06 }; } };
}
/**
 * Computer: it comes out of the distance on the left, crosses in front of its own name, swings round towards us and stops side on, as in its picture.
 * Phone: it comes straight at the visitor out of the distance, weaving a little, then turns its whole side to them.
 */
export const WIDE = { road: road(213.5, [[-7.2, 3.4, 24], [-1.85, 3.3, -121], [2.6, 3.4, -24]], -24, 6), start: -9.6, far: 2.75, high: 1.06, face: 213.5 };
export const TALL = { road: road(196, [[-12.6, 4, 17], [-8.8, 4.4, -30], [-4.6, 3.8, 23], [-1.0, 1.9, -84], [2.6, 3, -10]], -44, 5), start: -17, far: 3.7, high: 1.02, face: 196 };

/** the rear axle, from the middle of the scooter */
export const axle = (x: number, y: number, h: number) => ({ x: x - Math.cos(h) * MID, y: y - Math.sin(h) * MID });
/** An eye that sees the stopping place at `X`,`Y` in a window `h` tall, at `ppm` pixels a metre */
export const eyeFor = (S: typeof WIDE, X: number, Y: number, ppm: number, w: number, h: number): Eye => ({ at: [0, -S.far, S.high], yaw: 0, pitch: 0, lens: (ppm * S.far) / h, cx: X / w, cy: (Y - ppm * S.high) / h });

/* The app's own battery sums (its BandFit), with an invented scooter: what one % is worth in each tenth of the battery, lowest first; what a kilometre and a metre of climb cost; the extra with someone. */
const BANDS = [1.02, 1.1, 1.14, 1.12, 1.08, 1.04, 1, 0.94, 0.86, 0.7], PER_KM = 1.85, PER_M = 0.018, SOMEONE = 0.34, HILLS = 9, RESERVE = 20, START = 78;
export const RIDE_KM = 6.4;
const cost = (km: number, two: boolean) => (PER_KM * km + PER_M * HILLS * km) * (two ? 1 + SOMEONE : 1);
function down(from: number, work: number) { let g = from, left = work; while (left > 0 && g > 0) { const k = Math.max(0, Math.ceil(g / 10) - 1), room = (g - 10 * k) * BANDS[k]; if (left <= room) return g - left / BANDS[k]; left -= room; g = 10 * k; } return g; }
const work = (from: number, to: number) => BANDS.reduce((s, w, k) => s + w * Math.max(0, Math.min(from, 10 * (k + 1)) - Math.max(to, 10 * k)), 0);
/** after `km` of the ride, all of it alone: the battery, and the kilometres left to the 20 % the app keeps in reserve */
export function battery(km: number) { const now = down(START, cost(km, false)), left = work(now, RESERVE); return { percent: now, alone: left / cost(1, false), two: left / cost(1, true) }; }
/** the kilometres left from any battery level, on the same sums */
export const reach = (percent: number, two: boolean) => work(percent, RESERVE) / cost(1, two);
/** the battery left after `km` from `percent` */
export const after = (percent: number, km: number, two: boolean) => down(percent, cost(km, two));
export const climb = (km: number) => HILLS * km;
