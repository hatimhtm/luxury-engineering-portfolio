/* The cloth itself: a net of threads that cannot stretch, hung from a rail. No drawing here.
   Lengths are in window heights, so 1 is the whole window: x to the right, y down, z towards the eye. */
export type Fabric = { /** how hard it is pulled down */ pull: number; /** how much the air holds it */ air: number; /** how much it wants to stay flat */ stiff: number; /** how much a draught moves it */ wind: number; /** the length of thread in one fold */ fold: number };
export type Rail = { /** where the rail begins and ends */ from: number; to: number; y: number };

export class Cloth {
    n: number; p: Float32Array; private o: Float32Array; private dx: number; private dy: number; private seed: Float32Array; private t = 0; private sum: Float32Array; loose = false;
    private held: { i: number; x: number; y: number; w: number }[] = [];
    constructor(public nx: number, public ny: number, public wide: number, public long: number, public f: Fabric) {
        this.n = nx * ny; this.p = new Float32Array(this.n * 4); this.o = new Float32Array(this.n * 4); this.sum = new Float32Array(nx + 1); this.dx = wide / (nx - 1); this.dy = long / (ny - 1);
        // the folds are never regular: each part of the edge gathers a little more or a little less
        this.seed = new Float32Array(nx); let ph = 0; for (let i = 0; i < nx; i++) { const u = i / (nx - 1); ph += this.dx * (1 + 0.42 * Math.sin(u * 9.1 + 1.3) + 0.3 * Math.sin(u * 23.7 + 4)); this.seed[i] = ph; }
    }
    /** where thread i of the top edge hangs on the rail */
    private pin(i: number, r: Rail, out: number[]) { const u = i / (this.nx - 1), g = Math.min(0.995, Math.abs(r.to - r.from) / this.wide), l = this.f.fold, a = (l / 4) * Math.sqrt(1 - g * g) * 1.12; out[0] = r.from + (r.to - r.from) * u; out[1] = r.y; out[2] = a * Math.sin((this.seed[i] / l) * Math.PI * 2); }
    /** a new cloth, all of it above the window, ready to come down */
    hang(r: Rail) { const q = [0, 0, 0], { nx, ny, p, o } = this; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { this.pin(i, r, q); const k = (j * nx + i) * 4, d = j / (ny - 1); p[k] = q[0] + Math.sin(i * 0.21 + j * 0.3) * 0.004; p[k + 1] = q[1] + j * this.dy * 0.985; p[k + 2] = q[2] * (1 + d * 0.5) + Math.sin(i * 0.13 + j * 0.17) * 0.006; p[k + 3] = 1; } o.set(p); this.loose = false; this.held = []; }
    /** take hold of it where the hand is; false when the hand is beside it */
    grab(x: number, y: number, r: number) { this.held = []; let best = 1e9; for (let i = this.nx; i < this.n; i++) { const k = i * 4, d = Math.hypot(this.p[k] - x, this.p[k + 1] - y); if (d < best) best = d; if (d < r) this.held.push({ i, x: this.p[k] - x, y: this.p[k + 1] - y, w: 1 - d / r }); } return best < r * 1.5; }
    drop() { this.held = []; }
    get isHeld() { return this.held.length > 0; }
    /** a hand passing over it: it goes back a little and is carried along */
    brush(x: number, y: number, vx: number, vy: number, r: number) { const { p, o } = this; for (let i = this.nx; i < this.n; i++) { const k = i * 4, dx = p[k] - x, dy = p[k + 1] - y, d = dx * dx + dy * dy; if (d > r * r) continue; const w = (1 - Math.sqrt(d) / r) ** 2; o[k] -= vx * w * 0.32; o[k + 1] -= vy * w * 0.2; o[k + 2] += w * Math.min(0.012, Math.hypot(vx, vy) * 0.5); } }
    step(dt: number, r: Rail, hand: { x: number; y: number }, turns: number, gust = 0) {
        const { nx, ny, n, p, o, f, dx, dy } = this, keep = Math.exp(-f.air * dt), g = f.pull * dt * dt * (this.loose ? 1.5 : 1), T = (this.t += dt), dg = Math.hypot(dx, dy);
        for (let j = 0; j < ny; j++) { const low = j / ny; for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 4, x = p[k], y = p[k + 1], z = p[k + 2], air = (Math.sin(x * 3.1 + T * 0.9) * Math.sin(y * 2.3 - T * 0.7 + x) + 0.6 * Math.sin(x * 7.3 - T * 1.7 + y * 4)) * f.wind * (0.25 + low) * dt * dt;
            p[k] = x + (x - o[k]) * keep + air * 0.35 + gust * dt * dt * low * 0.4; p[k + 1] = y + (y - o[k + 1]) * keep + g; p[k + 2] = z + (z - o[k + 2]) * keep + air + gust * dt * dt * low; o[k] = x; o[k + 1] = y; o[k + 2] = z; } }
        const q = [0, 0, 0];
        const tie = (a: number, b: number, l: number, s: number) => { const X = p[b] - p[a], Y = p[b + 1] - p[a + 1], Z = p[b + 2] - p[a + 2], d = Math.sqrt(X * X + Y * Y + Z * Z) || 1e-6, m = ((d - l) / d) * 0.5 * s; p[a] += X * m; p[a + 1] += Y * m; p[a + 2] += Z * m; p[b] -= X * m; p[b + 1] -= Y * m; p[b + 2] -= Z * m; };
        for (let c = 0; c < turns; c++) {
            for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 4; if (j < ny - 1) tie(k, k + nx * 4, dy, 1); if (i < nx - 1) { tie(k, k + 4, dx, 1); if (j < ny - 1 && (c & 1)) { tie(k, k + nx * 4 + 4, dg, 0.22); tie(k + 4, k + nx * 4, dg, 0.22); } } if (c === 0) { if (i < nx - 2) tie(k, k + 8, dx * 2, f.stiff); if (j < ny - 2) tie(k, k + nx * 8, dy * 2, f.stiff); } }
            if (!this.loose) for (let i = 0; i < nx; i++) { this.pin(i, r, q); const k = i * 4; p[k] = q[0]; p[k + 1] = q[1]; p[k + 2] = q[2]; }
            for (const h of this.held) { const k = h.i * 4, w = 0.35 + 0.65 * h.w; p[k] += (hand.x + h.x - p[k]) * w; p[k + 1] += (hand.y + h.y - p[k + 1]) * w; p[k + 2] += (0.1 * h.w - p[k + 2]) * w * 0.3; }
        }
        // a thread does not stretch, however long the piece is: no point hangs lower than its own length from the rail
        if (!this.loose) for (let i = 0; i < nx; i++) { const a = i * 4; for (let j = 1; j < ny; j++) { const k = (j * nx + i) * 4, X = p[k] - p[a], Y = p[k + 1] - p[a + 1], Z = p[k + 2] - p[a + 2], d = Math.sqrt(X * X + Y * Y + Z * Z), l = j * dy * (this.held.length ? 1.12 : 1.012); if (d > l) { const m = l / d; p[k] = p[a] + X * m; p[k + 1] = p[a + 1] + Y * m; p[k + 2] = p[a + 2] + Z * m; } } }
        for (let i = 0; i < n; i++) { const k = i * 4 + 2; if (p[k] > 0.34) p[k] = 0.34; else if (p[k] < -0.3) p[k] = -0.3; }
    }
    /** how far each point has been carried sideways by its own fold, against the cloth around it. The name is printed by it, so it can still be read when the cloth is gathered */
    print() {
        const { nx, ny, p, dx } = this, reach = Math.max(3, Math.round(this.f.fold / dx)), sum = this.sum; let ax = 0, ay = 0, cx = 0, cy = 0;
        const j0 = Math.round(ny * 0.35), j1 = Math.round(ny * 0.75), side = Math.round(nx * 0.3); for (let j = j0; j < j1; j++) for (let i = 0; i < side; i++) { const l = (j * nx + i) * 4, r = (j * nx + nx - 1 - i) * 4; ax += p[r] - p[l]; ay += p[r + 1] - p[l + 1]; } const m = (j1 - j0) * side, span = (nx - side) / (nx - 1); ax /= m * span; ay /= m * span; const across = Math.hypot(ax, ay) || 1; cx = ax / across; cy = ay / across;
        for (let j = 0; j < ny; j++) { const row = j * nx * 4; sum[0] = 0; for (let i = 0; i < nx; i++) sum[i + 1] = sum[i] + p[row + i * 4] * cx + p[row + i * 4 + 1] * cy; for (let i = 0; i < nx; i++) { const w = Math.min(reach, i, nx - 1 - i), k = row + i * 4; p[k + 3] = (p[k] * cx + p[k + 1] * cy - (sum[i + w + 1] - sum[i - w]) / (w * 2 + 1)) / across; } }
        return across;
    }
    get lowest() { let m = -9; for (let i = 0; i < this.nx; i++) m = Math.max(m, -this.p[i * 4 + 1]); return -m; }
}
