// The still pictures of Home, for visitors who asked for less motion or whose device cannot draw it. Run it again after any change to components/world:
//   PW=$(npm root -g)/playwright node scripts/world/stills.cjs http://localhost:3119 [wide|tall]
const { chromium } = require(process.env.PW), fs = require("fs"), { execFileSync } = require("child_process");
const SHOTS = [["home", [0, 0]], ["gopilates", [1.7, 2.75]], ["estelle", [4.75, 5.4]], ["tubig", [9.1, 9.35]], ["films", [11.7, 11.8]], ["last", null]], LENGTH = [11.8, 11.9]; // places in the story, for a computer and for a phone
(async () => {
    const [, , site, only] = process.argv, out = "public/world/still"; fs.mkdirSync(out, { recursive: true });
    const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--ignore-gpu-blocklist", "--mute-audio", "--autoplay-policy=no-user-gesture-required"] });
    await Promise.all([["wide", 1440, 900, 1.5], ["tall", 390, 844, 2]].filter((v) => !only || v[0] === only).flatMap(([name, w, h, d]) => ["light", "dark"].map(async (th) => {
        const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, isMobile: w < 600, hasTouch: w < 600 }); await c.addInitScript((t) => localStorage.setItem("theme-choice", t), th);
        const p = await c.newPage(); await p.goto(site + "/"); await p.waitForSelector(".world.is-live"); await p.waitForTimeout(2200);
        await p.addStyleTag({ content: ".world-first,.world-lines,.world-panel,.world .btn,.site-bar,.last-words,.last-spot,nextjs-portal,.foot{opacity:0!important;animation:none!important}" });
        for (const [n, places] of SHOTS) {
            if (th === "dark" && n !== "home" && n !== "last") continue;
            await p.evaluate(([places, tall, len]) => { const s = document.querySelector(places ? ".world" : ".last"), h = s.firstElementChild.offsetHeight, y = s.getBoundingClientRect().top + scrollY; scrollTo({ top: Math.round(y + (places ? (places[tall] / len[tall]) * (s.offsetHeight - h * 2) : h * 1.04)), behavior: "instant" }); }, [places, name === "tall" ? 1 : 0, LENGTH]);
            await p.waitForTimeout(n === "films" ? 2500 : 1400); const f = `${out}/${n}-${name}${th === "dark" ? "-dark" : ""}`; await p.screenshot({ path: f + ".png" });
            execFileSync("python3", ["-c", "import sys\nfrom PIL import Image\nImage.open(sys.argv[1]).convert('RGB').save(sys.argv[2],quality=80,method=6)", f + ".png", f + ".webp"]); fs.unlinkSync(f + ".png");
        }
        await c.close();
    })));
    await b.close(); console.log(fs.readdirSync(out).map((f) => `${f} ${(fs.statSync(`${out}/${f}`).size / 1024).toFixed(0)}k`).join("\n"));
})();
