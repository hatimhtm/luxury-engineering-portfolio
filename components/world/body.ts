/**
 * The phone, built in millimetres from the measures of a real one: a one-piece metal body with a continuous corner, a glass front that curves
 * softly into it, the raised plate at the back with its three cameras, and the buttons. Each corner of the mesh holds seven numbers: place, normal, material.
 */
type P2 = [number, number];
type P3 = [number, number, number];

/** the outside of the body, the lit part of the screen, and the border between them, the same all the way round */
export const PHONE = { w: 71.85, h: 150.01, d: 8.75, edge: 2.64, screen: { w: 66.57, h: 144.73 } };
/** its corner is not part of a circle: it eases in and out of the sides over this length, with this fullness */
export const CORNER = { a: 19.43, n: 3.24 };
/** the raised plate and its cameras, seen from the front: x to the right, y up, from the middle of the phone */
const X = PHONE.w / 2, Y = PHONE.h / 2;
export const PLATEAU = { cx: 0, cy: Y - 23.97, w: 62.04, h: 38.14, up: 2.78, a: 14 };
/** where the hollow slope round the plate begins: on the rounded edge of the body itself, and below it on the flat of the back */
const FOOT = { cy: Y - 24.38, w: 70.29, h: 47.2, a: 18.65 };
export const CAMERAS: P2[] = [[X - 14.37, Y - 14.37], [X - 14.37, Y - 33.61], [X - 32.49, Y - 23.99]];

/** a rectangle with eased corners, walked once around: where each point is and which way it faces */
function outline(w: number, h: number, a: number, n: number, steps: number) {
    const at: P2[] = [], out: P2[] = [], e = 2 / n;
    for (let q = 0; q < 4; q++) for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * (Math.PI / 2), c = Math.cos(t) ** e, s = Math.sin(t) ** e, x = q % 2 ? s : c, y = q % 2 ? c : s, sx = q === 0 || q === 3 ? 1 : -1, sy = q < 2 ? 1 : -1;
        const gx = x ** (n - 1), gy = y ** (n - 1), g = Math.hypot(gx, gy);
        at.push([sx * (w / 2 - a + a * x), sy * (h / 2 - a + a * y)]); out.push([(sx * gx) / g, (sy * gy) / g]);
    }
    return { at, out };
}

type Put = (p: P3, n: P3, kind: number) => void;
const three = (put: Put, a: [P3, P3], b: [P3, P3], c: [P3, P3], kind: number) => { put(a[0], a[1], kind); put(b[0], b[1], kind); put(c[0], c[1], kind); };

/**
 * An outline carried along a profile. Each step of the profile says how far in from the outline and how deep; the way it faces is worked out from
 * its neighbours, so a bend is as smooth as its steps. `kinds` names the material between one step and the next.
 */
function skin(put: Put, ring: { at: P2[]; out: P2[] }, profile: P2[], kinds: (i: number) => number, centre: P2 = [0, 0], cap?: { first?: number; last?: number }) {
    const N = ring.at.length, M = profile.length;
    const face = profile.map((_, i) => { const a = profile[Math.max(0, i - 1)], b = profile[Math.min(M - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, -dx / l] as P2; }); // outwards, and along the depth
    const v = (k: number, i: number): [P3, P3] => { const [inset, z] = profile[k], o = ring.out[i], p = ring.at[i], f = face[k]; return [[centre[0] + p[0] - o[0] * inset, centre[1] + p[1] - o[1] * inset, z], [o[0] * f[0], o[1] * f[0], f[1]]]; };
    for (let k = 0; k + 1 < M; k++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = v(k, i), b = v(k + 1, i), c = v(k + 1, j), d = v(k, j); three(put, a, b, c, kinds(k)); three(put, a, c, d, kinds(k)); }
    for (const [k, kind] of [[0, cap?.first], [M - 1, cap?.last]] as const) if (kind !== undefined) { const nz: P3 = [0, 0, profile[k][1] > profile[k ? 0 : M - 1][1] || (profile[k][1] > 0 && kind === MADE.front) ? 1 : -1]; for (let i = 0; i < N; i++) three(put, [[centre[0], centre[1], profile[k][1]], nz], [v(k, i)[0], nz], [v(k, (i + 1) % N)[0], nz], kind); }
}

/** The slope from the foot of the plate up to its edge, read off the drawing: how far out (0 at the edge, 1 at the foot) and how high, at the sides and top, and at the bottom. */
const CLIMB: [number, number, number][] = [[0, 2.6, 2.6], [0.006, 2.3, 2.3], [0.03, 1.95, 1.95], [0.09, 1.42, 1.42], [0.2, 0.83, 0.83], [0.43, 0.3, 0.32], [0.69, 0, 0.085], [0.86, -0.22, 0.015], [1, -0.55, -0.03]];
function slope(put: Put, top: { at: P2[]; out: P2[] }, foot: { at: P2[]; out: P2[] }, tc: P2, fc: P2, flat: number, fine: number) {
    const N = top.at.length, rows: [number, number, number][] = [], at = (i: number) => CLIMB[Math.max(0, Math.min(CLIMB.length - 1, i))];
    for (let i = 0; i + 1 < CLIMB.length; i++) for (let k = 0; k < fine; k++) { const t = k / fine, w = [-t * t * t + 2 * t * t - t, 3 * t * t * t - 5 * t * t + 2, -3 * t * t * t + 4 * t * t + t, t * t * t - t * t].map((v) => v / 2); rows.push([0, 1, 2].map((c) => [at(i - 1), at(i), at(i + 1), at(i + 2)].reduce((n, r, j) => n + r[c] * w[j], 0)) as [number, number, number]); }
    rows.push(CLIMB[CLIMB.length - 1]);
    const p = (k: number, i: number): P3 => { const j = (i + N) % N, r = rows[Math.max(0, Math.min(rows.length - 1, k))], a = top.at[j], b = foot.at[j], s = Math.max(0, r[0]), down = Math.min(1, Math.max(0, -top.out[j][1])), low = down * down * (3 - 2 * down); return [a[0] + tc[0] + (b[0] + fc[0] - a[0] - tc[0]) * s, a[1] + tc[1] + (b[1] + fc[1] - a[1] - tc[1]) * s, flat - (r[1] + (r[2] - r[1]) * low)]; };
    const v = (k: number, i: number): [P3, P3] => { const a = p(k - 1, i), b = p(k + 1, i), c = p(k, i - 1), d = p(k, i + 1), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - c[0], d[1] - c[1], d[2] - c[2]]; let n: P3 = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1, f = n[2] > 0 ? -1 / l : 1 / l; n = [n[0] * f, n[1] * f, n[2] * f]; return [p(k, i), n]; };
    for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i < N; i++) { const a = v(k, i), b = v(k + 1, i), c = v(k + 1, i + 1), d = v(k, i + 1); three(put, a, b, c, MADE.slope); three(put, a, c, d, MADE.slope); }
}

/** What each surface is made of, as the shader reads it */
export const MADE = { side: 0, front: 1, back: 2, plateau: 3, ring: 4, lens: 5, button: 6, slope: 7, edge: 8 };

export function phoneMesh(fine = true): Float32Array {
    const o: number[] = [], put: Put = (p, n, k) => o.push(p[0], p[1], p[2], n[0], n[1], n[2], k), steps = fine ? 20 : 12;
    const all = outline(PHONE.w, PHONE.h, CORNER.a, CORNER.n, steps);
    // from the flat of the glass, over its soft edge, round the side and on to the flat of the back
    skin(put, all, [[2.61, 4.38], [1.9, 4.35], [1.2, 4.29]], () => MADE.front, [0, 0], { first: MADE.front });
    skin(put, all, [[1.2, 4.29], [0.9, 4.2], [0.62, 3.98], [0.38, 3.6], [0.17, 2.99], [0.05, 2.25], [0, 1.4], [0, 0], [0, -1.4], [0.05, -2.2], [0.17, -2.86], [0.45, -3.5], [0.97, -4.01], [1.6, -4.24], [2.35, -4.35], [3.79, -4.375]], (k) => (k > 11 ? MADE.back : MADE.side), [0, 0], { last: MADE.back });
    // the raised plate. A hollow slope climbs out of the rounded edge of the body, ends almost upright, and a crisp narrow edge leads to the flat.
    const flat = -4.375, edge = outline(PLATEAU.w, PLATEAU.h, PLATEAU.a, 3, steps), foot = outline(FOOT.w, FOOT.h, FOOT.a, 3.22, steps);
    slope(put, edge, foot, [PLATEAU.cx, PLATEAU.cy], [0, FOOT.cy], flat, fine ? 4 : 2);
    skin(put, edge, [[0, flat - 2.6], [0.2, flat - PLATEAU.up]], () => MADE.edge, [PLATEAU.cx, PLATEAU.cy], { last: MADE.plateau });
    // the cameras: a ring standing on the plate, and on it the glass, a hair prouder than the ring
    const top = flat - PLATEAU.up, turn = fine ? 14 : 8;
    for (const c of CAMERAS) {
        const round = outline(16.58, 16.58, 8.29, 2, turn);
        skin(put, round, ([[-0.05, 0], [0, 0.1], [0, 0.7], [0, 1.36], [0.05, 1.58], [0.16, 1.76], [0.34, 1.88], [0.56, 1.93], [1.1, 1.93], [1.16, 1.9]] as P2[]).map(([i, z]) => [i, top - z]), () => MADE.ring, c);
        skin(put, round, [[1.16, top - 1.9], [1.24, top - 2.04], [1.4, top - 2.11]], () => MADE.lens, c, { last: MADE.lens });
    }
    // the buttons: long pills on the sides, a little proud of the metal
    const key = (side: 1 | -1, fromTop: number, half: number, proud: number, wide = 2.66) => {
        const pill = outline(wide, half * 2, wide / 2, 2, fine ? 7 : 5), flat: number[] = [];
        skin((p, n, k) => flat.push(p[0], p[1], p[2], n[0], n[1], n[2], k), pill, [[0, -0.5], [0, proud - 0.22], [0.07, proud - 0.07], [0.24, proud]], () => MADE.button, [0, 0], { last: MADE.button });
        for (let i = 0; i < flat.length; i += 7) { const [a, y, b, na, ny, nb] = flat.slice(i, i + 6); o.push(side * (X + b), Y - fromTop + y, -side * a, side * nb, ny, -side * na, MADE.button); }
    };
    key(-1, 34.28, 3.45, 0.45); key(-1, 48.43, 5.6, 0.45); key(-1, 62.63, 5.6, 0.45); key(1, 55.53, 8.85, 0.45); key(1, 98.4, 8.55, 0.03, 3.03);
    return new Float32Array(o);
}
