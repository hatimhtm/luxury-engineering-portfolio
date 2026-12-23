import { useSyncExternalStore } from "react";
import type { World } from "./engine";

/** One picture machine for the whole page: the first scene starts it, the last scene borrows it (and its canvas) while the first is out of sight. */
export const shared: { world: World | null; canvas: HTMLCanvasElement | null; /** how fine it draws: 1 is full, less on a phone that cannot keep up */ ease: number } = { world: null, canvas: null, ease: 1 };

/** Whether the page shows its still pictures instead: less motion asked for, data saver on, or no way to draw. */
let still = false; const ears = new Set<() => void>();
export const beStill = () => { if (!still) { still = true; ears.forEach((f) => f()); } };
export const useStill = () => useSyncExternalStore((f) => { ears.add(f); return () => { ears.delete(f); }; }, () => still, () => false);
