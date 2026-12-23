"use client";
/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";
import type { Life, Set } from "../kit";

/** the three answers, in order */
type S = { said: number[] };
const ASK = [
    { q: "How should she speak to you?", a: [["“You’re allowed to rest here.”", "Gentle"], ["“Get up. She’s waiting.”", "Bold"], ["“Quiet now, listen inward.”", "Soulful"], ["“One small step. Today.”", "Plain"]] },
    { q: "And right now, how is your heart?", a: [["Light"], ["Steady"], ["Tender"], ["Heavy"], ["Hopeful"]] },
    { q: "When should your words find you?", a: [["First light", "7:00"], ["Midday reset", "12:30"], ["Golden hour", "18:00"], ["Before sleep", "22:30"]] },
] as const;
const HEART = ["#e9e6df", "#7d74d6", "#d99a94", "#6d5fa6", "#e8b64c"];
const WORDS = [
    ["Let today be as light as it wants to be.", "You found your pace. You may keep it.", "Be soft with the part of you that is still healing.", "You are allowed to put it down for one night.", "Something good is already on its way to you."],
    ["Good. Now spend that light on something you love.", "You did not get lucky. You got steady.", "Tender is not weak. Walk in like that.", "It is heavy, and you are still standing. Look at you.", "Stop waiting for permission. Go and meet it."],
    ["Nothing to carry. Listen to how quiet that is.", "The river does not hurry, and it arrives.", "What hurts in you is also what loves.", "Even the sky needs the dark to show its stars.", "Under the snow, the field is already green."],
    ["A good day. Notice it.", "Same again today. That is how it is done.", "Drink some water. Call someone kind.", "Do the next small thing. Only that.", "Write the hope down. Then do one line of it."],
];
/** every answer puts three stars in the sky, at places of its own */
const sky = (said: number[]) => said.flatMap((a, q) => [0, 1, 2].map((n) => { const v = Math.abs(Math.sin((q * 31 + a * 7 + n * 13 + 5) * 12.9898) * 43758.5453) % 1; return [6 + (q * 3 + n) * 10.6 + v * 3, 14 + ((v * 977) % 1) * 72] as const; }));
const DUST = Array.from({ length: 90 }, (_, i) => { const r = (n: number) => Math.abs(Math.sin((i + 1) * n) * 43758.5453) % 1; return [(r(12.9) * 100).toFixed(1), (r(78.2) * 100).toFixed(1), 1 + Math.round(r(3.7) * 2)] as const; });
/** the far stars, painted on four sheets (three depths, and one that twinkles) so ninety stars cost four moves and not ninety */
const SHEETS = [1, 2, 3, 0].map((d) => ({ d: d || 2, live: !d, dots: DUST.filter((x, i) => (d ? i % 5 !== 0 && x[2] === d : i % 5 === 0)).map(([x, y, r]) => `${x}vw ${y}vh 0 ${(r - 1) / 2}px`).join(",") }));

const World = ({ s }: { s: S }) => { const st = sky(s.said); return (
    <div className="es-sky">
        {SHEETS.map((x) => <i key={`${x.d}${x.live}`} className={x.live ? "is-live" : ""} style={{ boxShadow: x.dots, "--d": x.d } as CSSProperties} />)}
        <div className="es-mine"><svg viewBox="0 0 100 100" preserveAspectRatio="none">{st.slice(1).map((q, i) => <line key={`${i}${q[0].toFixed(1)}`} x1={st[i][0]} y1={st[i][1]} x2={q[0]} y2={q[1]} vectorEffect="non-scaling-stroke" style={{ animationDelay: `${0.12 + (i % 3) * 0.16}s` }} />)}</svg>
            {st.map((q, i) => <b key={`${i}${q[0].toFixed(1)}`} style={{ left: `${q[0]}%`, top: `${q[1]}%`, animationDelay: `${(i % 3) * 0.16}s` }} />)}</div>
        <u />
    </div>); };
const SCREENS = ["/world/shot/estelle-voice.webp", "/world/shot/estelle-heart.webp", "/world/shot/estelle-when.webp", "/world/estelle.webp"];
/** the phone asks the same question, in the app's own screens */
const Screen = ({ s }: { s: S }) => <div className="es-app">{SCREENS.slice(0, 3).map((u, i) => <img key={u} src={u} alt="" width={402} height={874} className={i === s.said.length ? "is-on" : i < s.said.length ? "is-past" : ""} />)}<div className={s.said.length === 3 ? "is-on" : ""}><img src="/world/case/es-blank.webp" alt="Estelle: the words of the day" width={402} height={874} />{s.said.length === 3 && <><small>9 stars in your sky</small><p>{WORDS[s.said[0]][s.said[1]]}</p></>}</div><img src={SCREENS[3]} alt="" width={402} height={874} className="es-first" /></div>;

function Try({ s, set }: { s: S; set: Set<S> }) {
    const n = s.said.length, done = n === 3, ask = ASK[Math.min(n, 2)];
    return (
        <div className="es-ask" aria-live="polite">
            {done ? <div key="end" className="es-end"><p>{WORDS[s.said[0]][s.said[1]]}</p><small>{ASK[0].a[s.said[0]][1]}, for a {ASK[1].a[s.said[1]][0].toLowerCase()} heart, at {ASK[2].a[s.said[2]][1]}. The nine stars above are yours until you leave.</small><button type="button" onClick={() => set(() => ({ said: [] }))}>Ask me again</button></div>
                : <div key={n}><p className="es-q"><span>{n + 1} of 3</span>{ask.q}</p><div className={`es-a is-${n}`}>{ask.a.map((a, i) => <button key={a[0]} type="button" onClick={() => set((o) => ({ said: [...o.said, i].slice(0, 3) }))} style={{ "--i": i, "--h": HEART[i] } as CSSProperties}>{n === 1 && <i />}<b>{a[0]}</b>{a[1] && <span>{a[1]}</span>}</button>)}</div></div>}
        </div>
    );
}
const life: Life<S> = { first: { said: [] }, World, Screen, Try, shots: [{ src: SCREENS[0], say: "She asks which voice feels like yours." }, { src: "/world/shot/estelle-sky.webp", say: "Your answers become a sky with a name." }, { src: SCREENS[3], say: "Then the words come, at your hour." }] };
export default life;
