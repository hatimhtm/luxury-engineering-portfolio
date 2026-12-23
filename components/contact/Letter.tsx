"use client";

import Whole from "@/components/ui/Whole";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "@phosphor-icons/react/ssr";
import { clamp } from "@/components/world/story";
import { hex, Solids, type Cam } from "@/components/world/solids";
import { ART, draw, facing, LYING, outside, placed, plate, setUp, slerp, STAMPS, YC, type Post, type StampId } from "./post";
import { iconAt } from "@/components/work4/Fleet";
import { BOOK_CALL, EMAIL, GITHUB, LINKEDIN } from "@/lib/site";

type Form = { name: string; email: string; brief: string };
type State = "write" | "fold" | "wait" | "fly" | "done" | "error";
const WAIT = [{ id: "tubig", name: "Tubig", say: "A cat that reminds you to drink water" }, { id: "estelle", name: "Estelle", say: "Affirmations in a night sky" }, { id: "gymbro", name: "GymBro", say: "Counts your push-ups by itself" }];
const need = (f: Form) => ({ name: f.name.trim().length > 1 ? "" : "Your name goes here.", brief: f.brief.trim().length > 10 ? "" : "One sentence is enough.", email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()) ? "" : f.email.trim() ? "This address looks incomplete." : "Your email, so I can answer." });
const io = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), out = (t: number) => 1 - Math.pow(1 - t, 3), sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Contact: the form is an airmail letter. Sent, the sheet folds into its own envelope, flies into the box, the door shuts and the flag goes up. */
export default function Letter() {
    const root = useRef<HTMLElement>(null), cv = useRef<HTMLCanvasElement>(null), sheet = useRef<HTMLFormElement>(null), fold = useRef<HTMLDivElement>(null), said = useRef<HTMLHeadingElement>(null);
    const [form, put] = useState<Form>({ name: "", email: "", brief: "" }), [stamp, pick] = useState<StampId>("app"), [state, set] = useState<State>("write"), [asked, ask] = useState(false), hints = need(form), show = (k: keyof Form) => (asked ? hints[k] : ""), left = Object.values(hints).filter(Boolean).length;
    const world = useRef({ door: 0.35, doorTo: 0.35, flag: 0, flagV: 0, flagTo: 0, jolt: 0, joltV: 0, nod: 0, px: 0, py: 0, tx: 0, ty: 0, letter: null as Post["letter"], cam: null as Cam | null, s: null as Solids | null, go: () => {}, fly: null as null | ((r: DOMRect) => Promise<void>), locked: false });
    useEffect(() => { const w = world.current; if (state === "write" || state === "error") { w.doorTo = [1.75, 1.2, 0.75, 0.35][left]; w.flagTo = 0; w.nod = 1; w.go(); } }, [left, state]);
    const typed = (k: keyof Form, v: string) => { put({ ...form, [k]: v }); world.current.nod = Math.min(1.4, world.current.nod + 0.35); world.current.go(); if (state === "error") set("write"); };

    useEffect(() => {
        const c = cv.current!, el = root.current!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, w = world.current, s = new Solids(c, 2048, 1.15, "contact", () => w.go()); s.idle = false; if (!s.ok && !s.reel) return; if (process.env.NODE_ENV === "development") (window as unknown as { __post: unknown }).__post = w;
        if (s.ok) setUp(s); s.tex(3, plate()); document.fonts?.ready.then(() => { s.tex(3, plate()); w.go(); }); w.s = s; let raf = 0, last = 0, seen = true, dead = false; const css = getComputedStyle(el);
        const frame = (now: number) => {
            raf = 0; if (dead) return; const dt = last ? Math.min(0.04, (now - last) / 1000) : 1 / 60; last = now; const W = c.clientWidth, H = c.clientHeight, phone = W < 960, y = scrollY - (el.offsetTop || 0); let move = false;
            const k = 1 - Math.exp(-7 * dt); w.door += (w.doorTo - w.door) * k; if (Math.abs(w.doorTo - w.door) > 0.002) move = true; w.flagV += ((w.flagTo - w.flag) * 190 - w.flagV * 15) * dt; w.flag += w.flagV * dt; if (Math.abs(w.flagTo - w.flag) + Math.abs(w.flagV) > 0.004) move = true; w.joltV += (-w.jolt * 420 - w.joltV * 13) * dt; w.jolt += w.joltV * dt; if (Math.abs(w.jolt) + Math.abs(w.joltV) > 0.004) move = true; w.nod *= Math.exp(-6 * dt); if (w.nod > 0.01) move = true; w.px += (w.tx - w.px) * k; w.py += (w.ty - w.py) * k; if (Math.abs(w.tx - w.px) + Math.abs(w.ty - w.py) > 0.002) move = true;
            const box = { x: phone ? 0.725 * W : Math.max(W * 0.785, W / 2 + 330), y: (phone ? 352 : H * 0.44) - y, unit: phone ? 101 : Math.min(H * 0.27, W * 0.17) }, fov = 0.42, dist = H / 2 / Math.tan(fov / 2) / box.unit; w.cam = { x: 0.12, y: YC - 0.12, z: 0, dist, az: 0.66 + w.px * 0.10, el: 0.2 - w.py * 0.04, fov, ox: (box.x / W) * 2 - 1, oy: 1 - (box.y / H) * 2 };
            s.camera(W, H, w.cam); const g = css.getPropertyValue("--air").trim(); draw(s, Math.min(devicePixelRatio || 1, 2), { door: w.door + Math.sin(now / 45) * 0.028 * w.nod * (w.doorTo > 0.1 ? 1 : 0), flag: w.flag, jolt: w.jolt, letter: w.letter }, { ground: hex(g.length === 7 ? g : "#a9c8ff"), dark: document.documentElement.dataset.theme === "dark" ? 0.55 : 0.3 }); if (move || w.locked) w.go(); else last = 0;
        };
        w.go = () => { if (!raf && !dead && seen) raf = requestAnimationFrame(frame); };
        w.fly = async (r) => {
            const cam = w.cam!, R = c.getBoundingClientRect(), len = 1.16, wide = (len * r.height) / r.width, f0 = facing(cam), H = R.height, F = 1 / Math.tan(cam.fov / 2), d0 = cam.dist * 0.86, u0 = (r.width * d0) / F / (H / 2), at = s.ray(r.left - R.left + r.width / 2, r.top - R.top + r.height / 2, d0, cam), pre = [0, YC - 0.2, D2 + 0.86], end = [0, YC - 0.27, 0.05]; w.locked = true; s.camera(R.width, H, cam);
            const run = (ms: number, f: (t: number) => void) => new Promise<void>((done) => { const t0 = performance.now(), step = (n: number) => { const t = clamp((n - t0) / ms); f(t); w.go(); if (t < 1 && !dead) requestAnimationFrame(step); else done(); }; requestAnimationFrame(step); });
            const a0 = at; w.letter = { m: placed(f0, a0, u0, (u0 * r.height) / r.width), len, wide, glow: 1 }; w.go();
            await run(900, (t) => { const e = io(t), p = [0, 1, 2].map((i) => a0[i] + (pre[i] - a0[i]) * e); p[1] += Math.sin(Math.PI * t) * 0.42; const L = u0 + (len - u0) * e; w.letter = { m: placed(slerp(f0, LYING, io(clamp(t * 1.15 - 0.1))), p, L, (L * r.height) / r.width), len, wide, glow: 1 - e }; });
            await run(330, (t) => { const e = t * t * (1.7 - 0.7 * t); w.letter = { m: placed(LYING, pre.map((v, i) => v + (end[i] - v) * e), len, wide), len, wide, glow: 0 }; }); w.joltV = 9; await sleep(110); w.doorTo = 0; await sleep(230); w.letter = null; w.joltV += 3; w.flagTo = 1; w.go(); await sleep(620); w.locked = false;
        };
        if (!s.ok) w.fly = null;
        const D2 = 0.81, mouse = (e: PointerEvent) => { if (e.pointerType !== "mouse" || calm) return; w.tx = (e.clientX / innerWidth) * 2 - 1; w.ty = (e.clientY / innerHeight) * 2 - 1; w.go(); }, ob = new IntersectionObserver(([e]) => { seen = e.isIntersecting; w.go(); }), on = () => w.go(), tone = new MutationObserver(on);
        ob.observe(c); tone.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] }); addEventListener("scroll", on, { passive: true }); addEventListener("resize", on); addEventListener("pointermove", mouse, { passive: true }); w.go();
        return () => { dead = true; cancelAnimationFrame(raf); ob.disconnect(); tone.disconnect(); removeEventListener("scroll", on); removeEventListener("resize", on); removeEventListener("pointermove", mouse); s.free(); w.s = null; w.fly = null; w.go = () => {}; };
    }, []);

    async function submit(e: React.FormEvent) {
        e.preventDefault(); if (state !== "write" && state !== "error") return; const first = (["name", "brief", "email"] as const).find((k) => hints[k]);
        if (first) { ask(true); const q = sheet.current?.querySelector<HTMLElement>(`[name="${first}"]`); q?.focus({ preventScroll: true }); /* the hints make the sheet longer: once they are in, the button stays in the window with the field, and the field wins if there is no room for both */ requestAnimationFrame(() => requestAnimationFrame(() => { const b = sheet.current?.querySelector(".post-send")?.getBoundingClientRect(), t = q?.getBoundingClientRect(); if (b && t) scrollBy({ top: Math.min(t.top - 110, Math.max(b.bottom + 28 - innerHeight, 0)), behavior: "smooth" }); })); return; }
        const post = fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: form.name.trim(), email: form.email.trim(), brief: `About: ${STAMPS.find((x) => x.id === stamp)!.say.toLowerCase()}\n\n${form.brief.trim()}`, budget: "" }) }).then((r) => r.ok, () => false);
        const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, w = world.current; (document.activeElement as HTMLElement | null)?.blur(); set("fold"); if (calm || !w.fly) { const ok = await post; set(ok ? "done" : "error"); if (!ok) requestAnimationFrame(() => sheet.current?.querySelector(".post-send")?.scrollIntoView({ block: "center" })); if (ok) { w.doorTo = 0; w.flagTo = 1; w.go(); said.current?.focus({ preventScroll: true }); scrollTo(0, 0); } return; }
        const sh = sheet.current!, f = fold.current!, W = sh.offsetWidth, H = sh.offsetHeight, h = H / 3, face = outside(W, h, form.name.trim(), stamp, Math.min(2.5, Math.max(2, devicePixelRatio || 1))); w.s!.tex(2, face); f.replaceChildren(); f.style.height = `${H}px`;
        const part = (i: number) => { const p = document.createElement("div"); p.className = `fold-part p${i}`; p.style.cssText = `top:${i * h}px;height:${h}px`; const front = document.createElement("div"); front.className = "fold-front"; const c = sh.cloneNode(true) as HTMLElement; c.removeAttribute("id"); c.style.cssText = `position:absolute;left:0;top:${-i * h}px;width:${W}px;height:${H}px;margin:0;transform:none;visibility:visible`; c.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input,textarea").forEach((x, k) => { const src = sh.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input,textarea")[k]; if (src.type === "radio") { (x as HTMLInputElement).name += `-${i}`; (x as HTMLInputElement).checked = (src as HTMLInputElement).checked; } else x.value = src.value; }); front.append(c); const back = document.createElement("div"); back.className = "fold-back"; if (i === 0) { face.style.cssText = "width:100%;height:100%;display:block"; back.append(face); } p.append(front, back); return p; };
        const P = [part(0), part(1), part(2)]; f.append(P[1], P[2], P[0]); set("wait"); if (scrollY > 4) scrollTo({ top: 0, behavior: "smooth" });
        const ez = "cubic-bezier(0.6,0,0.2,1)"; P[2].animate([{ transform: "rotateX(0deg)" }, { transform: "rotateX(180deg)" }], { duration: 520, easing: ez, fill: "forwards" }); await sleep(330); await P[0].animate([{ transform: "rotateX(0deg) translateZ(0)" }, { transform: "rotateX(-180deg) translateZ(-2px)" }], { duration: 560, easing: ez, fill: "forwards" }).finished; const ok = await post, still = async () => { let y = -1; while (y !== scrollY) { y = scrollY; await sleep(60); } }; await still();
        if (!ok) { P[0].animate([{ transform: "rotateX(-180deg)" }, { transform: "rotateX(0deg)" }], { duration: 460, easing: ez, fill: "forwards" }); await sleep(200); await P[2].animate([{ transform: "rotateX(180deg)" }, { transform: "rotateX(0deg)" }], { duration: 460, easing: ez, fill: "forwards" }).finished; f.replaceChildren(); set("error"); requestAnimationFrame(() => sh.querySelector(".post-send")?.scrollIntoView({ block: "center", behavior: "smooth" })); return; }
        const r = P[1].getBoundingClientRect(), go = w.fly(r); requestAnimationFrame(() => requestAnimationFrame(() => { set("fly"); f.replaceChildren(); })); await go; set("done"); said.current?.focus({ preventScroll: true });
    }
    const again = () => { put({ ...form, brief: "" }); ask(false); set("write"); };
    const busy = state === "fold" || state === "wait" || state === "fly", gone = state === "wait" || state === "fly" || state === "done", ink = "post-ink", sent = state === "done";
    return (
        <section ref={root} className="post" data-state={state} aria-label="Contact">
            <div className="post-air" aria-hidden><canvas ref={cv} /></div>
            <div className="post-in">
                <h1 ref={said} tabIndex={-1} className="post-h display" aria-live="polite"><span className={sent ? "is-past" : "is-on"} aria-hidden={sent}>Let&rsquo;s talk.</span><span className={sent ? "is-on" : ""} aria-hidden={!sent}>It&rsquo;s in the box.</span></h1>
                <div className="post-lead"><p>{sent ? <>I read every letter and reply the same day, from {EMAIL}.</> : <Whole>Write me a letter and I reply the same day. A 30-minute call is faster still.</Whole>}</p>{sent ? <button type="button" onClick={again} className="btn btn-accent is-even">Write another</button> : <a href={BOOK_CALL} target="_blank" rel="noopener noreferrer" className="btn btn-accent">Book a call <span className="dot"><ArrowUpRight size={15} weight="bold" /></span></a>}</div>
                {sent && <nav className="post-next" aria-label="While you wait"><p>While you wait, open one of these.</p>{WAIT.map((x) => <Link key={x.id} href={`/work/${x.id}`}><i style={iconAt(x.id)} aria-hidden /><span><b>{x.name}</b>{x.say}</span></Link>)}</nav>}
                <div className="post-desk">
                    <form ref={sheet} onSubmit={submit} noValidate className={`post-sheet${gone ? " is-gone" : ""}`} inert={busy || sent ? ("" as unknown as boolean) : undefined}>
                        <p className="post-dear display">Dear Hatim,</p>
                        <label className="post-line"><span>I&rsquo;m</span><input name="name" aria-label="Your name" className={ink} placeholder="your name" value={form.name} onChange={(e) => typed("name", e.target.value)} autoComplete="name" maxLength={100} aria-invalid={!!show("name")} aria-describedby="need-name" /></label><Hint id="need-name" text={show("name")} />
                        <fieldset className="post-stamps"><legend>It&rsquo;s about</legend>{STAMPS.map((x) => <label key={x.id} className="stamp"><input type="radio" name="stamp" value={x.id} checked={stamp === x.id} onChange={() => { pick(x.id); world.current.nod = 1; world.current.go(); }} /><span className="stamp-face" style={{ ["--c" as string]: x.c }}><svg viewBox="0 0 40 48" aria-hidden><path d={ART[x.id]} fill="currentColor" fillRule="evenodd" /></svg></span><b>{x.say}</b></label>)}</fieldset>
                        <label className="post-block"><span>Here is what I need:</span><textarea name="brief" aria-label="What you need" rows={3} className={ink} placeholder="the product, and when you need it" value={form.brief} onChange={(e) => { typed("brief", e.target.value); const t = e.target; t.style.height = "auto"; t.style.height = `${t.scrollHeight}px`; }} maxLength={4900} aria-invalid={!!show("brief")} aria-describedby="need-brief" /></label><Hint id="need-brief" text={show("brief")} />
                        <label className="post-line"><span>Write back to</span><input name="email" type="email" aria-label="Your email" className={ink} placeholder="you@work.com" value={form.email} onChange={(e) => typed("email", e.target.value)} autoComplete="email" maxLength={200} aria-invalid={!!show("email")} aria-describedby="need-email" /></label><Hint id="need-email" text={show("email")} />
                        <div className="post-send">{state === "error" ? <p role="alert">It didn&rsquo;t leave. Try again, or write to {EMAIL}.</p> : <i />}<button type="submit" className="btn btn-accent is-even">Send the letter</button></div>
                    </form>
                    <div ref={fold} className="fold" aria-hidden />
                </div>
                <dl className="post-facts"><div><dt>Email</dt><dd><a href={`mailto:${EMAIL}`}>{EMAIL}</a></dd></div><div><dt>Elsewhere</dt><dd><a href={GITHUB} target="_blank" rel="noopener noreferrer">GitHub</a><a href={LINKEDIN} target="_blank" rel="noopener noreferrer">LinkedIn</a></dd></div><div><dt>Hours</dt><dd>European mornings, 3 to 7 PM in Manila</dd></div></dl>
            </div>
        </section>
    );
}
function Hint({ id, text }: { id: string; text: string }) { return text ? <span id={id} className="post-hint">{text}</span> : null; }
