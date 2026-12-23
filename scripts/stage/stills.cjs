/* Photographs the first frame of the stage, day and night, for the picture shown before the stage is ready, and the same set
   opened (-open), for visitors who get no motion. Prints where each prop stands on it, for PROPS in StageHero.tsx.
   PW=$(npm root -g)/playwright node scripts/stage/stills.cjs http://localhost:3000   (a production build, and cwebp) */
const { chromium } = require(process.env.PW);
const { execFileSync } = require("child_process");
const path = require("path");
const out = path.join(__dirname, "../../public/work/stage");
(async () => {
    const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--ignore-gpu-blocklist", "--autoplay-policy=user-gesture-required"] });
    const all = [["wide", 1800, 1400, [0.54, 0.42]], ["tall", 1050, 2200, [0.21, 0.44]]].flatMap(([lay, w, h, tan]) => ["day", "night"].flatMap((when) => [0, 1].map((open) => ({ lay, w, h, tan, when, open }))));
    await Promise.all(all.map(async ({ lay, w, h, tan, when, open }) => {
        const c = await b.newContext({ viewport: { width: w, height: h } });
        await c.addInitScript(([frame, th]) => { window.__stageFrame = frame; localStorage.setItem("theme-choice", th); HTMLMediaElement.prototype.play = () => Promise.resolve(); }, [{ tan, open, dpr: 1.5 }, when === "night" ? "dark" : "light"]);
        const p = await c.newPage();
        await p.goto((process.argv[2] || "http://localhost:3000") + "/reel");
        await p.addStyleTag({ content: `.stage-hero{height:${h}px!important}.stage-hero>*:not(canvas){opacity:0!important}header{display:none!important}` });
        await p.waitForSelector("canvas.opacity-100", { timeout: 30000 });
        await p.waitForTimeout(900);
        const name = `still-${lay}-${when}${open ? "-open" : ""}`, png = path.join(out, `${name}.png`);
        await p.screenshot({ path: png, clip: { x: 0, y: 0, width: w, height: h } });
        execFileSync("cwebp", ["-quiet", "-q", "84", "-m", "6", png, "-o", png.replace(".png", ".webp")]);
        require("fs").unlinkSync(png);
        const spots = open && when === "day" ? await p.evaluate(([w, h]) => [...document.querySelectorAll(".stage-hero > div:not(.stage-still) .stage-prop, .stage-hero > .group\\/play")].map((el) => { const r = el.getBoundingClientRect(); return [el.querySelector("button").getAttribute("aria-label"), [r.left / w, r.top / h, r.width / w, r.height / h].map((v) => +(v * 100).toFixed(1))]; }), [w, h]) : "";
        await c.close();
        console.log(name, JSON.stringify(spots));
    }));
    await b.close();
})();
