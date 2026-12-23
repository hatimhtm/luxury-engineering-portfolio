"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

/* The front of the phone, in millimetres, from the maker's drawing: body, glass and lit screen one inside the other, corners that bend slowly into the sides. */
const BODY = [71.85, 150.01], GLASS = [69.45, 147.61], LIT = [66.57, 144.73], ISLAND = [15.66, 6.07, 7.99], ROUND = 19.43;
/** left: action, volume up, volume down; right: side, camera. Middle from the top, half its length */
const LEFT = [[34.28, 3.45], [48.43, 5.6], [62.63, 5.6]], RIGHT = [[55.53, 8.85]], FLUSH = [98.4, 8.55];
/** an Android phone: tighter corners, a round camera, every button on the right */
const DROID = { corner: 13.2, eye: [3.9, 6.4], right: [[38.5, 9.6], [59.5, 5.4]] };

/** a rounded shape `w` by `h` at `x`,`y`, its corner the drawing's own curve made as large as `r` */
export function bend(w: number, h: number, r: number, x = 0, y = 0) {
    const k = r / ROUND, q = (a: number) => +(a * k).toFixed(4), P = [[19.43, 0], [15.2, 0], [11.3, 0.08], [8.46, 0.92], [6.6, 1.49], [5, 2.6], [3.8, 3.8], [2.6, 5], [1.49, 6.6], [0.92, 8.46], [0.08, 11.3], [0, 15.2], [0, 19.43]];
    const at = (i: number, fx: boolean, fy: boolean) => `${(x + (fx ? w - q(P[i][0]) : q(P[i][0]))).toFixed(3)} ${(y + (fy ? h - q(P[i][1]) : q(P[i][1]))).toFixed(3)}`;
    const corner = (fx: boolean, fy: boolean, back: boolean) => { const o = Array.from({ length: 13 }, (_, i) => at(back ? 12 - i : i, fx, fy)); let d = o[0]; for (let i = 1; i < 13; i += 3) d += `C${o[i]} ${o[i + 1]} ${o[i + 2]}`; return d; };
    return `M${corner(false, false, true)}L${corner(true, false, false)}L${corner(true, true, true)}L${corner(false, true, false)}Z`;
}
const inset = (s: number[]) => (BODY[0] - s[0]) / 2;

/** A phone seen from the front. Its screen holds whatever is given, laid out 402 by 874. Its width comes from the page. */
export default function PhoneFront({ children, className = "", screen = "#fff", island = "#08080a", droid = false }: { children?: ReactNode; className?: string; screen?: string; island?: string; droid?: boolean }) {
    const id = useId().replace(/:/g, ""), lit = useRef<HTMLDivElement>(null), page = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const l = lit.current!, fit = () => { page.current!.style.transform = `scale(${(l.clientWidth / 402).toFixed(5)})`; };
        fit(); const ro = new ResizeObserver(fit); ro.observe(l); return () => ro.disconnect();
    }, []);
    const CORNER = droid ? DROID.corner : ROUND, hole = droid ? [DROID.eye[0], DROID.eye[0], DROID.eye[1]] : ISLAND;
    const g = inset(GLASS), s = inset(LIT), pc = (a: number, b: number) => `${((a / b) * 100).toFixed(4)}%`;
    const button = (side: "l" | "r", [mid, half]: number[], i: number) => <rect key={side + i} x={side === "l" ? -0.45 : BODY[0] - 0.8} y={mid - half} width={1.25} height={half * 2} rx={0.42} fill={`url(#${id}${side})`} />;
    return (
        <div className={`phone-front ${className}`} style={{ position: "relative", aspectRatio: `${BODY[0]} / ${BODY[1]}` }}>
            <svg aria-hidden viewBox={`0 0 ${BODY[0]} ${BODY[1]}`} width="100%" height="100%" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
                <defs>
                    <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#26272b" /><stop offset=".25" stopColor="#1b1c1f" /><stop offset=".6" stopColor="#17181b" /><stop offset="1" stopColor="#121316" /></linearGradient>
                    <linearGradient id={`${id}n`} x1="0" y1="0" x2="1" y2=".9"><stop offset="0" stopColor="#fff" stopOpacity=".34" /><stop offset=".3" stopColor="#fff" stopOpacity=".16" /><stop offset=".65" stopColor="#fff" stopOpacity=".05" /><stop offset="1" stopColor="#fff" stopOpacity=".12" /></linearGradient>
                    <linearGradient id={`${id}l`} x1="0" x2="1"><stop offset="0" stopColor="#303136" /><stop offset=".6" stopColor="#1c1d20" /><stop offset="1" stopColor="#0e0f11" /></linearGradient>
                    <linearGradient id={`${id}r`} x1="1" x2="0"><stop offset="0" stopColor="#222327" /><stop offset=".6" stopColor="#17181b" /><stop offset="1" stopColor="#0c0d0f" /></linearGradient>
                    <clipPath id={`${id}c`} clipPathUnits="objectBoundingBox"><path transform={`scale(${1 / LIT[0]} ${1 / LIT[1]})`} d={bend(LIT[0], LIT[1], CORNER - s * 0.97)} /></clipPath>
                </defs>
                {!droid && LEFT.map((b, i) => button("l", b, i))}{(droid ? DROID.right : RIGHT).map((b, i) => button("r", b, i))}
                <path d={bend(BODY[0], BODY[1], CORNER)} fill={`url(#${id}m)`} />
                <path d={bend(BODY[0] - 0.24, BODY[1] - 0.24, CORNER - 0.12, 0.12, 0.12)} fill="none" stroke={`url(#${id}n)`} strokeWidth=".2" />
                {!droid && <rect x={BODY[0] - 0.42} y={FLUSH[0] - FLUSH[1]} width=".3" height={FLUSH[1] * 2} rx=".15" fill="#0d0e10" />}
                {[[0, 17.6], [0, BODY[1] - 18.6], [BODY[0] - g, 17.6], [BODY[0] - g, BODY[1] - 18.6]].map(([x, y]) => <rect key={`${x}${y}`} x={x} y={y} width={g} height="1" fill="#0b0c0d" opacity=".8" />)}
                <path d={bend(GLASS[0] + 0.3, GLASS[1] + 0.3, CORNER - g * 0.95, g - 0.15, g - 0.15)} fill="#2a2b2f" />
                <path d={bend(GLASS[0], GLASS[1], CORNER - g * 0.97, g, g)} fill="#050506" />
            </svg>
            <div ref={lit} style={{ position: "absolute", left: pc(s, BODY[0]), top: pc(s, BODY[1]), width: pc(LIT[0], BODY[0]), height: pc(LIT[1], BODY[1]), overflow: "hidden", clipPath: `url(#${id}c)`, background: screen }}>
                <div ref={page} style={{ position: "absolute", left: 0, top: 0, width: 402, height: 874, transformOrigin: "0 0" }}>{children}</div>
            </div>
            <i aria-hidden style={{ position: "absolute", left: pc((BODY[0] - hole[0]) / 2, BODY[0]), top: pc(hole[2] - hole[1] / 2, BODY[1]), width: pc(hole[0], BODY[0]), height: pc(hole[1], BODY[1]), borderRadius: 999, background: droid ? "radial-gradient(circle at 42% 38%, #2b2f3a 0 12%, #0b0c10 34%)" : island, boxShadow: "inset 0 0 0 0.5px rgb(255 255 255 / 0.06)" }} />
        </div>
    );
}
