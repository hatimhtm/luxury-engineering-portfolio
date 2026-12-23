"use client";

import { forwardRef, type ReactNode } from "react";

const ICON = {
    back: "M313 440 509 244Q521 232 520 216Q520 200 508 188Q496 177 480 176Q464 176 452 188L188 452Q182 458 180 465Q177 472 177 480Q177 488 180 495Q182 502 188 508L452 772Q463 783 480 783Q496 783 508 772Q520 760 520 744Q520 727 508 715L313 520H760Q777 520 788 508Q800 497 800 480Q800 463 788 452Q777 440 760 440Z",
    here: "M480 240 222 130Q209 125 198 128Q186 130 178 138Q170 146 168 158Q165 170 170 183L443 798Q448 810 458 816Q469 822 480 822Q491 822 502 816Q512 810 517 798L790 183Q795 170 792 158Q790 146 782 138Q774 130 762 128Q751 125 738 130Z",
};
const Sym = ({ d, size, className }: { d: string; size: number; className?: string }) => <svg aria-hidden className={className} width={size} height={size} viewBox="0 0 960 960"><path transform="matrix(1 0 0 -1 0 960)" d={d} fill="currentColor" /></svg>;

/** Alone, or with someone on the back: the app's own switch. */
export function Rider({ two, onTwo, name, quiet = false }: { two: boolean; onTwo: (v: boolean) => void; name: string; quiet?: boolean }) {
    const one = (v: boolean, text: ReactNode) => <button type="button" role="radio" aria-checked={two === v} tabIndex={quiet ? -1 : two === v ? 0 : -1} onClick={() => onTwo(v)} className="vv-side">{text}</button>;
    return (
        <div role="radiogroup" aria-label={name} aria-hidden={quiet || undefined} data-two={two || undefined} className="vv-switch" onKeyDown={(e) => { if (e.key.startsWith("Arrow")) { e.preventDefault(); onTwo(!two); const b = e.currentTarget.querySelectorAll<HTMLButtonElement>("button"); b[two ? 0 : 1].focus(); } }}>
            <i aria-hidden />{one(false, "Alone")}{one(true, "With someone")}
        </div>
    );
}

/** The app while riding, laid out 402 by 874 from its own code: the same type, sizes, bands and colours. The streets are invented. */
const Screen = forwardRef<HTMLDivElement, { two: boolean; onTwo: (v: boolean) => void }>(function Screen({ two, onTwo }, ref) {
    const stat = (k: string, label: string, first: string) => <div className="vv-stat"><b data-v={k}>{first}</b><span>{label}</span></div>;
    return (
        <div ref={ref} className="vv">
            <div aria-hidden className="vv-status"><span>9:41</span><span className="vv-signs"><svg width="19" height="13" viewBox="0 0 19 13" fill="currentColor"><rect y="8" width="3.4" height="5" rx="1" /><rect x="5.1" y="5.4" width="3.4" height="7.6" rx="1" /><rect x="10.2" y="2.7" width="3.4" height="10.3" rx="1" /><rect x="15.3" width="3.4" height="13" rx="1" /></svg><svg width="28" height="13" viewBox="0 0 28 13"><rect x=".5" y=".5" width="23.4" height="12" rx="3.8" fill="none" stroke="currentColor" opacity=".4" /><rect x="2" y="2" width="16.5" height="9" rx="2.4" fill="currentColor" /><path d="M25.4 4.4v4.2c.9-.4 1.5-1.2 1.5-2.1s-.6-1.7-1.5-2.1Z" fill="currentColor" opacity=".45" /></svg></span></div>
            <div className="vv-top"><span className="vv-back"><Sym d={ICON.back} size={24} /></span><Rider quiet two={two} onTwo={onTwo} name="Who is riding" /></div>
            <div className="vv-speed"><b data-v="speed">27</b><span>km/h</span></div>
            <div className="vv-row"><span className="vv-pc"><i>≈</i><b data-v="pc">78</b><i>%</i></span><span className="vv-left" data-two={two || undefined}><b data-v="left">28</b> km left</span></div>
            <div className="vv-bar"><i data-bar /></div>
            <div className="vv-stats">{stat("km", "Distance", "0.0 km")}{stat("min", "Time", "0 min")}{stat("up", "Climb", "0 m")}</div>
            <div className="vv-map"><svg aria-hidden viewBox="-181 -120 362 240" width="362" height="240"><g data-map>
                <path className="vv-park" d="M-330 -80 L-60 -150 L-40 -420 L-330 -470Z M90 -560 L330 -620 L360 -930 L120 -900Z M-420 -900 L-130 -960 L-90 -1240 L-420 -1260Z M60 120 L330 160 L330 420 L80 400Z" />
                <path className="vv-water" d="M420 60 C300 -120 420 -330 300 -480 C210 -600 330 -700 420 -720 L900 -720 L900 60Z" />
                <path className="vv-lane" d="M-600 -40 L600 -120 M-600 -300 L120 -250 L600 -330 M-600 -560 L40 -520 L600 -600 M-600 -790 L600 -820 M-600 -1060 L600 -1030 M-600 190 L600 230 M-320 400 L-260 -1500 M-150 400 L-120 -200 L-190 -700 L-160 -1500 M190 400 L160 -160 L210 -640 L180 -1500 M400 400 L390 -1500" />
                <path className="vv-road" d="M20 460 C0 260 0 120 0 0 C0 -160 60 -240 50 -400 C40 -560 -70 -620 -60 -780 C-50 -930 40 -1000 30 -1180 C20 -1320 0 -1400 0 -1560" />
                <path className="vv-way" data-way d="M20 460 C0 260 0 120 0 0 C0 -160 60 -240 50 -400 C40 -560 -70 -620 -60 -780 C-50 -930 40 -1000 30 -1180 C20 -1320 0 -1400 0 -1560" pathLength={1} />
            </g></svg><span className="vv-here"><Sym d={ICON.here} size={26} /></span></div>
            <div className="vv-stop"><span className="vv-disc"><i><svg aria-hidden width="30" height="30" viewBox="0 0 30 30"><rect x="7.5" y="7.5" width="15" height="15" rx="2.6" fill="currentColor" /></svg></i></span><span><b>Hold to stop</b><em>You&rsquo;ll enter the battery % next</em></span></div>
            <i aria-hidden className="vv-home" />
        </div>
    );
});
export default Screen;
