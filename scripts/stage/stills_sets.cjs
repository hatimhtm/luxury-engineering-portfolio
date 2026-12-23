/* Photographs each small set (public/work/sets), day and night: its first frame, shown before the live set is ready, and the same set
   opened (-open), for visitors who get no motion.
   PW=$(npm root -g)/playwright node scripts/stage/stills_sets.cjs http://localhost:3000 [SET ...]   (a production build, and cwebp) */
const { chromium } = require(process.env.PW);
const { execFileSync } = require("child_process");
const path = require("path"), fs = require("fs");
const out = path.join(__dirname, "../../public/work/sets");
/* file, page, which .set on it, phone or computer, width and height of the picture, the moment it is open */
const ALL = [
    ["home-wide", "/", 0, 0, 1600, 1000, 3], ["home-wide-mid", "/", 0, 0, 940, 752, 3], ["home-wide-pad", "/", 0, 0, 1200, 900, 3], ["home-tall", "/", 0, 1, 720, 900, 3], ["work-wide", "/work", 0, 0, 1680, 800, 3], ["work-tall", "/work", 0, 1, 750, 495, 3],
    ["seat", "/services", 0, 0, 960, 720, 4], ["app", "/services", 1, 0, 960, 720, 4], ["part", "/services", 2, 0, 960, 720, 4],
    ["stack", "/stack", 0, 0, 1100, 1100, 2], ["about", "/about", 0, 0, 1000, 1000, 4], ["contact", "/contact", 0, 0, 1280, 640, 4],
    ["band-wide", "/", 0, 0, 1600, 1000, 3, 1.7], ["band-tall", "/", 0, 1, 720, 900, 3, 1.8], // the dark band that closes Home: larger, night and open only
];
(async () => {
    const [site = "http://localhost:3000", ...only] = process.argv.slice(2);
    const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--ignore-gpu-blocklist"] });
    const jobs = ALL.filter((a) => !only.length || only.includes(a[0])).flatMap((a) => ["day", "night"].flatMap((when) => [0, 1].map((open) => [...a.slice(0, 7), a[7], when, open]))).filter((j) => !j[7] || (j[8] === "night" && j[9]));
    const one = async ([name, url, nth, phone, w, h, end, big, when, open]) => {
        const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: big || (phone ? 1.4 : 1) });
        await c.addInitScript(([t, th]) => { window.__setFrame = { t, dpr: 2 }; localStorage.setItem("theme-choice", th); }, [open ? end : 0, when === "night" ? "dark" : "light"]);
        const p = await c.newPage(); await p.goto(site + url);
        const set = p.locator(".set").nth(nth); await set.evaluate((el, [w, h]) => {
            document.body.appendChild(el); document.querySelectorAll("body > *").forEach((x) => { if (x !== el) x.style.visibility = "hidden"; });
            el.setAttribute("style", `position:fixed!important;left:0;top:0;width:${w}px!important;height:${h}px!important;aspect-ratio:auto!important;max-height:none!important;border-radius:0!important;z-index:99;visibility:visible`);
            el.querySelectorAll(".stage-prop").forEach((x) => { x.style.opacity = 0; });
        }, [w, h]);
        await p.waitForFunction((n) => { const s = document.querySelector("body > .set canvas"); return s && s.classList.contains("opacity-100"); }, nth, { timeout: 30000 });
        await p.waitForTimeout(1500);
        const file = `still-${name}-${when}${open ? "-open" : ""}`, png = path.join(out, `${file}.png`);
        await p.screenshot({ path: png, clip: { x: 0, y: 0, width: w, height: h } });
        execFileSync("cwebp", ["-quiet", "-q", "86", "-m", "6", png, "-o", png.replace(".png", ".webp")]); fs.unlinkSync(png); await c.close();
        console.log(file, Math.round(fs.statSync(png.replace(".png", ".webp")).size / 1024) + " KB");
    };
    const queue = jobs.slice(); await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = queue.shift()); ) await one(j).catch((e) => console.log("FAILED", j[0], j[8], j[9], e.message.split("\n")[0])); }));
    await b.close();
})();
