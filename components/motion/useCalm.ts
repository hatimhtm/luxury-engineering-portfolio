"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";
const listen = (tell: () => void) => {
    const q = window.matchMedia(QUERY);
    q.addEventListener("change", tell);
    return () => q.removeEventListener("change", tell);
};

/** Whether the visitor asked for less motion. It is false while the page wakes up, as on the server, so both draw the same page first. */
export const useCalm = () => useSyncExternalStore(listen, () => window.matchMedia(QUERY).matches, () => false);
