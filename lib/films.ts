/**
 * Every film on the Films page (/reel).
 * A film is three files in public/work: film-<file>-loop.mp4 (silent, 5 to 16 seconds, its best moment), film-<file>-poster.jpg
 * (the loop's exact first frame) and the whole film with sound (`full`). Leave `full` out for a film that only loops.
 */
export type Film = {
    file: string;
    name: string;
    note: string;
    /** the whole film, opened by a press */
    full?: string;
    /** a lighter copy for phones */
    fullPhone?: string;
    /** a lighter copy of the loop for phones */
    loopPhone?: string;
    /** a 4:5 cut shown on phones in place of the wide one: its file name and its whole film */
    phoneCut?: { file: string; full: string };
    seconds?: number;
    /** which part stays in sight while another film is open: 0 its left edge, 1 its right (the middle when left out) */
    look?: number;
    /** the case study, or the film's own page */
    href?: string;
    hrefLabel?: string;
};

const w = (name: string) => `/work/${name}`;

/** Vertical shorts from The Long Minute. */
export const STORIES: Film[] = [
    { file: "antwerp", name: "The Antwerp diamond heist", note: "Ten layers of security, beaten one by one, and the sandwich that gave them away.", full: w("film-antwerp.mp4"), seconds: 41 },
    { file: "el-chapo", name: "The tunnel under the shower", note: "El Chapo, 2015. The cell, the shaft and a mile of tunnel, cut open.", full: w("film-el-chapo.mp4"), seconds: 29 },
    { file: "mona-lisa", name: "The theft of the Mona Lisa", note: "Paris, 1911. The painting leaves its hooks, and a crowd comes to see the empty wall.", full: w("film-mona-lisa.mp4"), seconds: 31 },
    { file: "cooper", name: "The man who jumped from a jet", note: "D.B. Cooper, 1971. The airliner, the cabin and the back stairs, rebuilt.", full: w("film-cooper.mp4"), seconds: 26 },
];

export const DOCUMENTARY: Film = {
    file: "alcatraz",
    name: "The Alcatraz escape",
    note: "A scene from the episode: the cell house rebuilt in 3D, beside the FBI's own photographs and files.",
    full: w("film-alcatraz.mp4"),
    fullPhone: w("film-alcatraz-phone.mp4"),
    seconds: 51,
    href: "https://youtu.be/bCbLfRowQqs",
    hrefLabel: "Watch the whole episode",
};

export const EXPLAINERS: Film[] = [
    { file: "holland-tunnel", name: "The tunnel that breathes", note: "Why a building stands in the Hudson, and how the Holland Tunnel changes its air.", full: w("film-holland-tunnel.mp4"), fullPhone: w("film-holland-tunnel-phone.mp4"), seconds: 18 },
    { file: "factory", name: "One badge, once a shift", note: "Scenes from a film that explains an idea for a factory floor, made for a company's innovation challenge. In French.", loopPhone: w("film-factory-loop-phone.mp4"), look: 0.77 },
];

export const LAUNCHES: Film[] = [
    { file: "gopilates", name: "GoPilates", note: "Launch film for a client's fitness app.", full: w("gopilates.mp4"), fullPhone: w("gopilates-phone.mp4"), phoneCut: { file: "gopilates-tall", full: w("gopilates-tall.mp4") }, seconds: 42, href: "/work/gopilates", hrefLabel: "Read the case study" },
    { file: "estelle", name: "Estelle", note: "Launch film for my own iPhone app.", full: w("estelle.mp4"), fullPhone: w("estelle-phone.mp4"), seconds: 25, href: "/work/estelle", hrefLabel: "Read the case study" },
];

export const SHOPS: Film[] = [
    { file: "arab-kandora", name: "Arab Kandora, Dubai", note: "Four Gulf cuts drawn in tailor's chalk, then every colour.", full: w("arab-kandora.mp4"), seconds: 23 },
    { file: "le-zent", name: "Le Zent, Dubai", note: "A perfume range, each bottle on its own colour.", full: w("le-zent.mp4"), seconds: 19 },
];

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`;
