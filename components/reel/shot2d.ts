import { clamp } from "@/components/world/story";

/** The film's one shot on a machine that cannot draw it in 3D: the same four layers, the same places of the scroll, the same round window onto the model. Paint sweeps in behind a thin bright edge, the light and the grade come up slowly. */
export function flatShot(c: HTMLCanvasElement, small: boolean, ready: () => void) {
    let v = c, g = c.getContext("2d", { alpha: false }); if (!g) { v = c.cloneNode() as HTMLCanvasElement; c.after(v); c.style.display = "none"; g = v.getContext("2d", { alpha: false }); } let dead = false, was = "";
    const pic: (CanvasImageSource & { width: number; height: number } | null)[] = [null, null, null, null], s = small ? "-s" : "";
    ["model", "paint", "light", "film"].map(async (n, i) => {
        const im = new Image(); im.src = `/work/shot/${n}${s}.webp`; await im.decode(); if (dead) return;
        if (i) { pic[i] = await createImageBitmap(im); } else { // the bare blocks: the model, seen in the dark, a little blue
            const q = document.createElement("canvas"); q.width = im.naturalWidth; q.height = im.naturalHeight; const x = q.getContext("2d")!; x.drawImage(im, 0, 0); x.globalCompositeOperation = "multiply"; x.fillStyle = "#6c7a9f"; x.fillRect(0, 0, q.width, q.height); x.globalCompositeOperation = "overlay"; x.globalAlpha = 0.45; x.drawImage(im, 0, 0); pic[0] = q; }
        was = ""; ready();
    });
    /** p: 0 the blocks, 1 painted, 2 lit, 3 dust, 4 the film. win: the part of the picture that is seen. eye: the round window */
    const draw = (w: number, h: number, dpr: number, p: number, win: { cx: number; cy: number; ww: number; wh: number }, eye: { x: number; y: number; r: number }, bars: { x: number; y: number }) => {
        if (!g || !pic[0]) return; const X = Math.round(w * dpr), Y = Math.round(h * dpr), key = [X, Y, p.toFixed(3), eye.r.toFixed(1), eye.r > 2 ? [eye.x.toFixed(3), eye.y.toFixed(3)] : ""].join(); if (key === was) return; was = key; if (v.width !== X || v.height !== Y) { v.width = X; v.height = Y; } g.setTransform(dpr, 0, 0, dpr, 0, 0);
        const lay = (i: number, a = 1) => { const m = pic[i]; if (!m || a <= 0) return; const W = m.width, H = m.height; g!.globalAlpha = a; g!.drawImage(m, (win.cx - win.ww / 2) * W, (1 - win.cy - win.wh / 2) * H, win.ww * W, win.wh * H, 0, 0, w, h); g!.globalAlpha = 1; }, ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
        const t1 = clamp(p), t2 = clamp(p - 1), t3 = clamp(p - 2); if (t2 < 1) { if (t1 < 1) lay(0); if (t1 > 0) { const x = -h * 0.2 + t1 * (w + h * 0.4), cut = t1 < 1; g.save(); if (cut) { g.beginPath(); g.moveTo(0, 0); g.lineTo(x + h * 0.12, 0); g.lineTo(x - h * 0.12, h); g.lineTo(0, h); g.closePath(); g.clip(); } lay(1); g.restore(); if (cut && pic[1]) { g.strokeStyle = "rgb(120 170 255 / 0.85)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + h * 0.12, 0); g.lineTo(x - h * 0.12, h); g.stroke(); } } } if (t2 > 0 && t3 < 1) lay(2, ease(t2)); lay(3, ease(t3));
        if (eye.r > 2) { const x = eye.x * w, y = eye.y * h; g.save(); g.beginPath(); g.arc(x, y, eye.r, 0, 7); g.clip(); lay(0); g.restore(); g.strokeStyle = "rgb(255 255 255 / 0.95)"; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, eye.r, 0, 7); g.stroke(); }
        const f = g.createLinearGradient(0, h, 0, h * 0.48); f.addColorStop(0, "rgb(0 0 0 / 0.62)"); f.addColorStop(1, "rgb(0 0 0 / 0)"); g.fillStyle = f; g.fillRect(0, h * 0.48, w, h * 0.52); const f2 = g.createLinearGradient(0, 0, 0, h * 0.14); f2.addColorStop(0, "rgb(0 0 0 / 0.25)"); f2.addColorStop(1, "rgb(0 0 0 / 0)"); g.fillStyle = f2; g.fillRect(0, 0, w, h * 0.14);
        g.fillStyle = "#050507"; if (bars.x > 0) g.fillRect(0, 0, w, h * bars.x); if (bars.y > 0) g.fillRect(0, h * (1 - bars.y), w, h * bars.y);
    };
    return { draw, free: () => { dead = true; if (v !== c) v.remove(); } };
}
