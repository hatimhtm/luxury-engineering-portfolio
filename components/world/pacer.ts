/**
 * How many dots a scene is drawn with on this device: `pace(w, dpr)` is asked once for every picture. When the pictures come late the scene gets half the dots, never
 * fewer pictures, and keeps the change only if it really helped: a phone that saves its battery shows 30 pictures a second whatever is drawn, and must stay sharp.
 * What one scene learned helps the next one: it starts one step above. `pace.lost` says that even the fewest dots are too many here: then a still picture is better.
 */
const STEP = 0.7, MANY = 14; let known = 1;
export function pacer() {
    let k = Math.min(1, known / STEP), t0 = 0, from = performance.now() + 500, before = 0, vain = 0; const seen: number[] = [];
    const pace = (w: number, dpr: number) => {
        const n = performance.now(), d = n - t0, least = Math.min(dpr, w < 700 ? 0.9 : 0.55); t0 = n;
        if (d > 400) seen.length = 0; else if (d > 4 && n > from && vain < 2) seen.push(d);
        if (seen.length === MANY || (seen.length > 5 && seen.length * d > 900)) {
            const mid = seen.sort((a, b) => a - b)[seen.length >> 1]; seen.length = 0; if (mid > 45 && dpr * k <= least + 0.01) pace.lost = true;
            if (before && mid > before * 0.86) { k = Math.min(1, k / STEP); vain++; from = n + 6000; before = 0; }
            else { before = 0; if (mid > 24 && dpr * k > least + 0.01) { before = mid; k *= STEP; from = n + 60; } }
            known = k;
        }
        return Math.max(least, dpr * k);
    };
    pace.lost = false; return pace;
}
