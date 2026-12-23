"use client";

import { useCalm } from "@/components/motion/useCalm";
import { MOTION_KEY } from "@/lib/motion-script";

const choose = (v: "on" | "off") => { try { localStorage.setItem(MOTION_KEY, v); } catch { return; } window.scrollTo({ top: 0, behavior: "instant" }); window.location.reload(); };

/** At the foot of every page: whether the site moves, for anyone who wants the other thing. */
export function MotionSwitch() {
    const calm = useCalm();
    return <button type="button" className="foot-motion" aria-pressed={!calm} aria-label="Animations" onClick={() => choose(calm ? "on" : "off")}>Animations {calm ? "off" : "on"}<i aria-hidden /></button>;
}
