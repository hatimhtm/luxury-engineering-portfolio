/* The picture that comes with a shared link, one per page (public/og): the opening of the page itself, without its menu and small words.
   PW=$(npm root -g)/playwright node scripts/og.cjs http://localhost:3000 [NAME ...]   (a production build; NAME = home, films, about... or a project's slug) */
const { chromium } = require(process.env.PW), path = require("path"), fs = require("fs"), { execFileSync } = require("child_process");
const root = path.join(__dirname, ".."), out = process.env.OUT || path.join(root, "public/og"); fs.mkdirSync(out, { recursive: true });
const slugs = [...fs.readFileSync(path.join(root, "lib/cases.ts"), "utf8").matchAll(/slug: "([\w-]+)"/g)].map((m) => m[1]);
/* name, address, seconds to wait, how far down in window heights */
const ALL = [["home", "/", 5, 0], ["work", "/work", 2.4, 0], ["films", "/reel", 2.6, 0], ["services", "/services", 2.4, 0], ["stack", "/stack", 2.4, 0], ["about", "/about", 2.4, 0], ["contact", "/contact", 2.4, 0], ...slugs.map((s) => [s, `/work/${s}`, 3.6, 0])];
(async () => {
    const [site = "http://localhost:3000", ...only] = process.argv.slice(2), b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--ignore-gpu-blocklist", "--mute-audio"] });
    const c = await b.newContext({ viewport: { width: 1440, height: 756 }, deviceScaleFactor: 1.6667 }); await c.addInitScript(() => localStorage.setItem("theme-choice", "light"));
    for (const [name, url, wait, at] of ALL.filter((x) => !only.length || only.includes(x[0]))) {
        const p = await c.newPage(); await p.goto(site + url, { waitUntil: "load" });
        await p.addStyleTag({ content: "header, .case-lead, [data-og-off] { opacity: 0 !important; } ::-webkit-scrollbar { display: none; }" });
        if (at) await p.evaluate((y) => scrollTo({ top: innerHeight * y, behavior: "instant" }), at); await p.waitForTimeout(wait * 1000);
        const png = path.join(out, `${name}.png`); await p.screenshot({ path: png });
        execFileSync("ffmpeg", ["-v", "error", "-y", "-i", png, "-vf", "scale=1200:630:flags=lanczos", "-q:v", "3", path.join(out, `${name}.jpg`)]); fs.unlinkSync(png); await p.close();
    }
    await b.close();
})();
