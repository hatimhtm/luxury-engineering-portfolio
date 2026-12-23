"use client";

import Lost from "@/components/site/Lost";

export default function Broken({ reset }: { error: Error; reset: () => void }) {
    return <Lost title="Something broke. It wasn't Cookie." say="Try again, or go and see what I've built."><button type="button" className="btn btn-ink" onClick={reset}>Try again</button></Lost>;
}
