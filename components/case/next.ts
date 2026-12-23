/** The sheet of the next project: how wide its name stands (in ems of the display type, measured), and its picture. */
const EM: Record<string, number> = {
    GoPilates: 4.477, Estelle: 3.125, Tubig: 2.739, Sunz: 2.42, "Night Market": 6.215, Hope: 2.515, Vivi: 1.774, "Cloud Pavilion": 6.569, Nota: 2.25, Lumi: 2.386, McAllister: 4.912, Lorani: 3.072, TryIt: 2.363, Click2Minimize: 7.189, "The driver’s seat": 8.03,
    GymBro: 4.099, Kinetic: 3.273, "Article III": 4.012, "Maison Brume": 6.91, AdPulse: 3.99, Pause: 2.939, Fader: 2.893, Eli: 1.034, Relay: 2.624, Deck: 2.475, LeadSniper: 5.544, "Viral OS": 3.753, "Hope HR": 4.032, "Hope Ledger": 6.164, "China Global Study": 8.838,
    Freelane: 4.242, StudioOS: 4.48, CloneOS: 4.12, "VR Screen": 5.045, "openloops Approvals": 10.19, BoxCalc: 3.956, Mendil: 3.151, "The workshop": 6.952,
};
/** names too long for one line of a phone: where they break, and the width of the longer half */
const HALVES: Record<string, [string, string, number]> = {
    "The driver’s seat": ["The driver’s", "seat", 5.822], "China Global Study": ["China Global", "Study", 5.822], "openloops Approvals": ["openloops", "Approvals", 5.07], "Maison Brume": ["Maison", "Brume", 3.427], "The workshop": ["The", "workshop", 4.964],
};
/** the part of a window a phone can read */
const NEAR: Record<string, string> = { boxcalc: "bc", studentcrm: "cg", cloneos: "co", deck: "de", eli: "el", freelane: "fl", hopehr: "hh", hopeledger: "hl", leadsniper: "ls", relay: "re", viralos: "vo", studioos: "so-in", vrscreen: "vs-apps" };
export const nearOf = (id: string) => (NEAR[id] ? `/world/case/${NEAR[id]}-ph.webp` : null);
/** names whose g, p or y would vanish behind the picture on a computer */
const TAILS = new Set(["Hope", "Relay", "LeadSniper", "Hope HR", "Hope Ledger", "China Global Study", "TryIt", "openloops Approvals"]);
/** small windows stay small next to the big ones */
const WIDE: Record<string, number> = { fader: 0.46, click2minimize: 0.7, practicesync: 0.86 };
export const wideOf = (id: string) => WIDE[id] ?? 1;
export function nameOf(name: string) { const em = EM[name] ?? name.length * 0.62, two = HALVES[name]; return { em, halves: two ? [two[0], two[1]] : null, emPhone: two ? two[2] : em, lines: two ? 2 : 1, dip: TAILS.has(name) ? 0.19 : 0, dipPhone: /[gpqy]/.test(two ? two[1] : name) ? 0.17 : 0 }; }
