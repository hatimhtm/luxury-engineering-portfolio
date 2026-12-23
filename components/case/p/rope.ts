/** a cord that hangs, swings and pulls tight: points held together by their distances */
export class Rope {
    x: number[]; y: number[]; px: number[]; py: number[]; n: number;
    constructor(n: number, public len: number, ax: number, ay: number, bx: number, by: number) { this.n = n; const at = (i: number, a: number, b: number) => a + ((b - a) * i) / (n - 1); this.x = Array.from({ length: n }, (_, i) => at(i, ax, bx)); this.y = Array.from({ length: n }, (_, i) => at(i, ay, by)); this.px = this.x.slice(); this.py = this.y.slice(); }
    /** a is held. b is held too when it is given */
    step(dt: number, a: [number, number], b: [number, number] | null, wind = 0) {
        const { x, y, px, py, n } = this, L = this.len / (n - 1), sub = 2, d = dt / sub; for (let s = 0; s < sub; s++) { for (let i = 1; i < n; i++) { const vx = (x[i] - px[i]) * 0.987, vy = (y[i] - py[i]) * 0.987; px[i] = x[i]; py[i] = y[i]; x[i] += vx + wind * d * d; y[i] += vy + 1900 * d * d; }
            for (let k = 0; k < 14; k++) { x[0] = a[0]; y[0] = a[1]; if (b) { x[n - 1] = b[0]; y[n - 1] = b[1]; } for (let i = 0; i < n - 1; i++) { const dx = x[i + 1] - x[i], dy = y[i + 1] - y[i], l = Math.hypot(dx, dy) || 1, f = (l - L) / l; if (l < L && b) continue; const wa = i === 0 ? 0 : 0.5, wb = b && i === n - 2 ? 0 : i === 0 ? 1 : 0.5; x[i] += dx * f * wa; y[i] += dy * f * wa; x[i + 1] -= dx * f * wb; y[i + 1] -= dy * f * wb; } } x[0] = a[0]; y[0] = a[1]; if (b) { x[n - 1] = b[0]; y[n - 1] = b[1]; } }
    }
    pluck(v: number) { for (let i = 1; i < this.n - 1; i++) this.py[i] -= Math.sin((i / (this.n - 1)) * Math.PI) * v; }
    path(c: CanvasRenderingContext2D) { const { x, y, n } = this; c.beginPath(); c.moveTo(x[0], y[0]); for (let i = 1; i < n - 1; i++) c.quadraticCurveTo(x[i], y[i], (x[i] + x[i + 1]) / 2, (y[i] + y[i + 1]) / 2); c.lineTo(x[n - 1], y[n - 1]); }
    draw(c: CanvasRenderingContext2D, col: string, w: number) { c.lineCap = "round"; c.lineJoin = "round"; this.path(c); c.setLineDash([]); c.save(); c.translate(3, 7); c.strokeStyle = "rgb(60 50 20 / 0.16)"; c.lineWidth = w; c.stroke(); c.restore(); this.path(c); c.strokeStyle = col; c.lineWidth = w; c.stroke(); c.setLineDash([w * 0.5, w * 1.1]); c.lineCap = "butt"; c.strokeStyle = "rgb(255 255 255 / 0.3)"; c.lineWidth = w * 0.62; c.stroke(); c.setLineDash([]); }
}
