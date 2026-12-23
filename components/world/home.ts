/** How the icons stand on the phone's home screens, in points (the screen is 402 x 874). The shader, the buttons over it and the opening all use these numbers. */
export type Grid = { x0: number; y0: number; px: number; py: number; size: number; rows: number; dock: number; dots: number };
export const PT = { w: 402, h: 874 }, COLS = 4;

/** on the phone in the scene: five rows, the four large projects on the dock */
export const DEVICE: Grid = { x0: 24, y0: 84, px: 94, py: 116, size: 72, rows: 5, dock: 4, dots: 716 };

/** on a visitor's own phone the page is the home screen: as many rows as fit between the headline and the button. `top` and `bottom` are pixels, `w` is the page's width. */
export function ownGrid(w: number, top: number, bottom: number): Grid {
    const pt = PT.w / w, y0 = top * pt, room = bottom * pt - y0 - 22, size = 68, rows = Math.max(2, Math.min(6, Math.floor((room + 6) / 99))), py = Math.min(118, (room - size - 22) / Math.max(1, rows - 1));
    return { x0: 21, y0, px: (PT.w - 42 - size) / 3, py, size, rows, dock: 0, dots: y0 + (rows - 1) * py + size + 40 };
}

export const perPage = (g: Grid) => g.rows * COLS;
/** the empty place counts as one more */
export const pagesOf = (g: Grid, apps: number) => Math.max(1, Math.ceil((apps - g.dock + 1) / perPage(g)));
export const pageOf = (g: Grid, i: number) => (i < g.dock ? -1 : Math.floor((i - g.dock) / perPage(g)));

/** the upper left corner of an app's icon, on its own page or on the dock */
export function placeOf(g: Grid, i: number): [number, number] {
    if (i < g.dock) return [g.x0 + g.px * i, 802 - g.size / 2];
    const k = (i - g.dock) % perPage(g); return [g.x0 + (k % COLS) * g.px, g.y0 + Math.floor(k / COLS) * g.py];
}
