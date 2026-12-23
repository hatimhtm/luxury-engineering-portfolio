import { circle, hex, pose, prism, rounded, Solids, type Cam, type M4, type P2, type Solid } from "@/components/world/solids";

/** The letter box: a shell with a door and a flag, and the letter that goes in. */
const W = 0.4, B = -0.36, D = 1.62;
const arch = (r: number, base: number, n = 26): P2[] => { const o: P2[] = [[-r, base], [r, base]]; for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI; o.push([Math.cos(t) * r, Math.sin(t) * r]); } return o; };
export type Post = { door: number; flag: number; jolt: number; letter: null | { m: M4; len: number; wide: number; glow: number } };
export const YC = 2.3;
export function setUp(s: Solids) { s.add("shell", prism(arch(W, B), D, 0.018, arch(W - 0.035, B + 0.035))); s.add("plate", prism(arch(W - 0.004, B + 0.004), 0.036, 0.012)); s.add("post", prism(rounded(0.2, 0.2, 0.03, 4), 1, 0)); s.add("foot", prism(rounded(0.62, 0.62, 0.06, 5), 0.06, 0.02)); s.add("arm", prism(rounded(0.06, 0.5, 0.03, 5), 0.026, 0.008)); s.add("flag", prism(rounded(0.3, 0.2, 0.025, 5), 0.03, 0.009)); s.add("pin", prism(circle(0.055, 24), 0.07, 0.012)); s.add("knob", prism(rounded(0.16, 0.05, 0.025, 6), 0.05, 0.014)); s.add("name", prism(rounded(0.96, 0.26, 0.035, 6), 0.022, 0.006)); s.add("letter", prism(rounded(1, 1, 0.004, 2), 0.02, 0)); }
/** quaternions, to turn a letter from facing the visitor to lying in the box */
type Q = [number, number, number, number];
export function quat(x: number[], y: number[], z: number[]): Q { const t = x[0] + y[1] + z[2]; let q: Q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; } else if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; } else if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; } else { const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; } return q; }
export function slerp(a: Q, b: Q, t: number): Q { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const k = d < 0 ? -1 : 1; d = Math.min(1, Math.abs(d)); const o = Math.acos(d), s = Math.sin(o); const p = s < 1e-4 ? 1 - t : Math.sin((1 - t) * o) / s, q = (s < 1e-4 ? t : Math.sin(t * o) / s) * k; return a.map((v, i) => v * p + b[i] * q) as Q; }
export function placed(q: Q, p: number[], sx: number, sy: number): M4 { const [x, y, z, w] = q; return new Float32Array([(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0, 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0, p[0], p[1], p[2], 1]); }
/** the camera's right, up and towards-the-visitor directions */
export const facing = (c: Cam) => { const ce = Math.cos(c.el), se = Math.sin(c.el), ca = Math.cos(c.az), sa = Math.sin(c.az); return quat([ca, 0, -sa], [-sa * se, ce, -ca * se], [sa * ce, se, ca * ce]); };
/** lying in the box: its length along the box, its face up, its name readable from the front */
export const LYING = quat([0, 0, -1], [-1, 0, 0], [0, 1, 0]);

const BLUE = hex("#2b4be0"), DEEP = hex("#1f39bd"), RED = hex("#ff4b2e"), POLE = hex("#f4f1ea"), PAPER = hex("#fffdf6");
export function draw(s: Solids, dpr: number, p: Post, look: { ground: [number, number, number]; dark: number }) {
    const j = p.jolt, sway = pose(0, 0, 0, -j * 0.045, 0, 0), at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, k: number | [number, number, number] = 1): M4 => { const m = pose(x, y, z, rx, ry, rz, k), a = sway, o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * m[c * 4] + a[4 + r] * m[c * 4 + 1] + a[8 + r] * m[c * 4 + 2] + a[12 + r] * m[c * 4 + 3]; return o; };
    const a = p.door, hy = YC + B + 0.01, hz = D / 2 + 0.014, ca = Math.cos(a), sa = Math.sin(a), h = -B + 0, dy = hy + h * ca - 0.018 * sa, dz = hz + h * sa + 0.018 * ca, f = p.flag, fx = W + 0.05, fz = -0.12, L = 0.25, ang = (1 - f) * -1.5708;
    const list: Solid[] = [
        { g: "foot", m: at(0, 0.03, 0, -Math.PI / 2), c: POLE, gloss: 0.2 }, { g: "post", m: at(0, (YC + B) / 2, 0, -Math.PI / 2, 0, 0, [1, 1, YC + B]), c: POLE, gloss: 0.15, dusk: [0.1, YC - 0.1] },
        { g: "shell", m: at(0, YC, 0), c: BLUE, gloss: 0.8 }, { g: "plate", m: at(0, YC, -D / 2 + 0.02), c: DEEP, gloss: 0.5 },
        { g: "plate", m: at(0, dy, dz, a), c: BLUE, gloss: 0.8 }, { g: "knob", m: at(0, dy + 0.3 * ca - 0.04 * sa, dz + 0.3 * sa + 0.04 * ca, a), c: POLE, gloss: 0.7 },
        { g: "name", m: at(W + 0.008, YC - 0.15, 0.1, 0, Math.PI / 2), c: hex("#ffffff"), tex: 3, gloss: 0.3, uv: [0, 0, 1, 1] },
        { g: "pin", m: at(fx - 0.01, YC - 0.02 + 0.06, fz - 0.44, 0, Math.PI / 2), c: POLE, gloss: 0.7 },
        { g: "arm", m: at(fx + 0.02, YC + 0.04 + Math.cos(ang) * (L - 0.03), fz - 0.44 + Math.sin(ang) * (L - 0.03), ang, 0, 0), c: RED, gloss: 0.5 }, { g: "flag", m: at(fx + 0.02, YC + 0.04 + Math.cos(ang) * 0.42 - Math.sin(ang) * 0.12, fz - 0.44 + Math.sin(ang) * 0.42 + Math.cos(ang) * 0.12, ang, 0, 0).map((v) => v) as M4, c: RED, gloss: 0.5 },
    ];
    // the arm and the flag are thin along x, so they are turned a quarter first
    for (const i of [8, 9]) { const m = list[i].m, q = pose(0, 0, 0, 0, Math.PI / 2, 0), o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = m[r] * q[c * 4] + m[4 + r] * q[c * 4 + 1] + m[8 + r] * q[c * 4 + 2] + m[12 + r] * q[c * 4 + 3]; list[i].m = o; }
    if (p.letter) list.push({ g: "letter", m: p.letter.m, c: PAPER, tex: 2, glow: p.letter.glow, gloss: 0.1 });
    /* the filmed post box: below nothing the flag goes up, above nothing the door opens */ s.place(p.flag > 0.02 ? -p.flag : p.door).draw(dpr, list, { light: [0.34, 1.05, 0.72], mid: [-0.3, 1.35, -0.4], span: 2.6, ground: look.ground, dark: look.dark, shade: [0.04, 0.09, 0.3] });
}
/** the name plate on the side of the box */
export function plate() { const c = document.createElement("canvas"); c.width = 960; c.height = 260; const x = c.getContext("2d")!; x.fillStyle = "#1d2b8f"; x.textAlign = "center"; x.textBaseline = "middle"; const f = getComputedStyle(document.querySelector(".display") ?? document.body).fontFamily; x.font = `700 118px ${f}`; x.fillText("Hatim El Hassak", 480, 136, 880); return c; }
export const STAMPS = [{ id: "app", say: "An app", c: "#ff4b2e" }, { id: "site", say: "A website", c: "#2b4be0" }, { id: "fix", say: "A fix", c: "#0c8f63" }, { id: "film", say: "A film", c: "#7a3bd1" }] as const;
export type StampId = (typeof STAMPS)[number]["id"];
/** what each stamp shows, on a 40 x 48 field */
export const ART: Record<StampId, string> = {
    app: "M13 9h14a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3V12a3 3 0 0 1 3-3zm1 5v17h12V14zm4.5 19.4h3v2h-3z",
    site: "M6 12h28v24H6zm2.6 7v14.4h22.8V19zM9 14.4h2.4v2.2H9zm4 0h2.4v2.2H13zM11 21.4h9v9.6h-9zm11.4 0H29v2h-6.6zm0 3.8H29v2h-6.600z",
    fix: "M27.400 10.200a7.600 7.600 0 0 0-8.700 10.300L9.200 30a3.900 3.900 0 0 0 0 5.500l.3.3a3.900 3.900 0 0 0 5.500 0l9.500-9.500a7.600 7.600 0 0 0 10.200-8.900l-4.700 4.700-4.600-1.200-1.200-4.600z",
    film: "M8 17.500h24V36H8zM7.600 14.400 30.600 8.200l1.100 4.200L8.700 18.600zM17 22v9.600l8-4.800z",
};
/** the outside of the folded letter: its stripes, who it is for, who it is from, its stamp */
export function outside(w: number, h: number, from: string, stamp: StampId, k: number) {
    const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k); const x = c.getContext("2d")!; x.scale(k, k); x.fillStyle = "#fffdf6"; x.fillRect(0, 0, w, h); stripes(x, w, h, w < 480 ? 9 : 12);
    const css = getComputedStyle(document.body), dis = getComputedStyle(document.querySelector(".display") ?? document.body).fontFamily, u = Math.min(1, w / 620); x.fillStyle = "#141826"; x.textBaseline = "alphabetic"; x.font = `600 ${Math.max(15, 17 * u)}px ${css.fontFamily}`; const m = w < 480 ? 24 : 38; x.fillText(from ? `From ${from}` : "", m, m + 14, w * 0.55);
    const y = h * (w < 480 ? 0.62 : 0.68); x.font = `700 ${w < 480 ? 25 : 38 * u}px ${dis}`; x.fillText("Hatim El Hassak", w * (w < 480 ? 0.12 : 0.24), y, w * 0.6); x.font = `500 ${w < 480 ? 17 : 21 * u}px ${css.fontFamily}`; x.fillText("Manila, Philippines", w * (w < 480 ? 0.12 : 0.24), y + (w < 480 ? 26 : 34 * u));
    const S = STAMPS.find((s) => s.id === stamp)!, sw = w < 480 ? 50 : 64, sh = sw * 1.2, sx = w - m - sw, sy = m - 6; x.save(); x.translate(sx, sy); x.fillStyle = "#fff"; x.shadowColor = "rgba(20,24,38,.22)"; x.shadowBlur = 5 * k; x.shadowOffsetY = 1.5 * k; const r = sw / 22, path = new Path2D(); path.rect(0, 0, sw, sh); x.fill(path); x.shadowColor = "transparent"; x.fillStyle = "#fffdf6"; for (let i = 0; i < 9; i++) for (const q of [0, sh]) { x.beginPath(); x.arc((i + 0.5) * (sw / 9), q, r, 0, 7); x.fill(); } for (let i = 0; i < 11; i++) for (const q of [0, sw]) { x.beginPath(); x.arc(q, (i + 0.5) * (sh / 11), r, 0, 7); x.fill(); } x.fillStyle = S.c; x.fillRect(sw * 0.1, sw * 0.1, sw * 0.8, sh - sw * 0.2); x.scale(sw / 40, sw / 40); x.fillStyle = "#fff"; x.fill(new Path2D(ART[stamp]), "evenodd"); x.restore();
    x.strokeStyle = "rgba(20,24,38,.62)"; x.lineWidth = 1.8; const cx = sx - sw * 0.2, cy = sy + sh * 0.62, R = sw * 0.46; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.arc(cx, cy, R * 0.68, 0, 7); x.stroke(); for (let i = 0; i < 4; i++) { x.beginPath(); for (let t = 0; t <= 24; t++) { const px = cx - R - 4 - t * (sw / 26), py = cy - R * 0.5 + i * R * 0.34 + Math.sin(t * 0.7) * 2.2; if (t) x.lineTo(px, py); else x.moveTo(px, py); } x.stroke(); }
    x.font = `700 ${R * 0.42}px ${css.fontFamily}`; x.textAlign = "center"; x.fillStyle = "rgba(20,24,38,.7)"; x.fillText(new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" }).toUpperCase(), cx, cy + R * 0.15); x.textAlign = "left"; return c;
}
export function stripes(x: CanvasRenderingContext2D, w: number, h: number, b: number) { x.save(); x.beginPath(); x.rect(0, 0, w, h); x.rect(b, b, w - 2 * b, h - 2 * b); x.clip("evenodd"); const s = b * 1.5; for (let i = -Math.ceil(h / s) - 4, n = 0; i * s < w + h; i++, n++) { const c = [null, "#ff4b2e", null, "#2b4be0"][((n % 4) + 4) % 4]; if (!c) continue; x.fillStyle = c; x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s + s, 0); x.lineTo(i * s + s - h, h); x.lineTo(i * s - h, h); x.fill(); } x.restore(); }
