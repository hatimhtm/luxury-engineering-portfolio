import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";

/* Colours are CSS variables (space-separated RGB channels) set in app/globals.css,
   so light and dark mode swap in one place. */
const channel = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
    darkMode: ["class", '[data-theme="dark"]'],
    content: [
        "./app/**/*.{js,ts,jsx,tsx,mdx}",
        "./components/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                page: channel("page"),
                raised: channel("raised"),
                ink: channel("ink"),
                ink2: channel("ink2"),
                ink3: channel("ink3"),
                accent: channel("accent"),
                onaccent: channel("onaccent"),
            },
            borderColor: {
                hairline: "var(--hairline)",
            },
            fontFamily: {
                sans: ["var(--font-satoshi)", "ui-sans-serif", "system-ui", "sans-serif"],
            },
            letterSpacing: {
                display: "-0.04em",
                title: "-0.03em",
            },
            maxWidth: {
                page: "1280px",
            },
            transitionTimingFunction: {
                out: "cubic-bezier(0.16, 1, 0.3, 1)",
            },
        },
    },
    plugins: [
        // `desk`: a screen wide enough for words beside a picture. `tab`: a tablet held upright, where the words go under it.
        // `html &` lets them win over sm:, md: and lg:, which Tailwind always writes after them.
        plugin(({ addVariant }) => {
            addVariant("desk", "@media (min-width: 1100px), (min-width: 960px) and (orientation: landscape) { html & }");
            addVariant("tab", "@media (min-width: 768px) and (max-width: 959.98px), (min-width: 960px) and (max-width: 1099.98px) and (orientation: portrait) { html & }");
            addVariant("side", "@media (min-width: 768px) and (max-width: 959.98px) and (max-height: 480px) { html & }"); // a phone held sideways, on top of `tab`
        }),
    ],
};
export default config;
