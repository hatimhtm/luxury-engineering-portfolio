/** Cookie, the cat of the Tubig app, on her float. She stands in the app's own measures (393 wide), drawn at twice the size so she stays sharp. */
import { forwardRef } from "react";

const POSES = [
    { name: "sleepy", box: [-164, -275], float: 236, say: "Cookie is waiting for your first glass.", bubble: [-46, -300, 236] },
    { name: "neutral", box: [-168, -276], float: 188, say: "Cookie has noticed your glass.", bubble: [102, -214, 142] },
    { name: "delighted", box: [-168, -292], float: 188, say: "Goal reached. Cookie is unbearable now.", bubble: [88, -324, 184] },
] as const;

const Cookie = forwardRef<HTMLDivElement>(function Cookie(_, ref) {
    return (
        <div ref={ref} aria-hidden data-pose="0" className="cookie pointer-events-none absolute left-0 top-0 z-[2] opacity-0">
            <div className="cookie-hop">
                {POSES.map((p) => (
                    <div key={p.name} className="cookie-pose">
                        <svg viewBox="0 0 200 40" className="absolute" style={{ left: -p.float - 12, top: -44, width: (p.float + 12) * 2, height: 80 }} preserveAspectRatio="none">
                            <rect x="6" y="2" width="188" height="36" rx="18" fill="#C9D6DF" /><rect x="6" y="2" width="188" height="29" rx="14.500" fill="#fff" />
                            {[33, 87, 141].map((x) => <g key={x}><rect x={x} y="2" width="27" height="36" fill="#BC2233" /><rect x={x} y="2" width="27" height="29" fill="#EC3B47" /></g>)}
                        </svg>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`/world/cookie-${p.name}.svg`} alt="" className="absolute max-w-none" style={{ left: p.box[0] * 2, top: p.box[1] * 2, width: 680, height: 680 }} />
                    </div>
                ))}
            </div>
            {POSES.map((p) => (
                <p key={p.name} className={`cookie-say ${p.name === "sleepy" ? "from-below" : ""}`} style={{ left: p.bubble[0] * 2, top: p.bubble[1] * 2, width: p.bubble[2] * 2 }}>{p.say}</p>
            ))}
        </div>
    );
});
export default Cookie;
