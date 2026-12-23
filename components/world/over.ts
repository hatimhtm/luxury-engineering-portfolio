/** The menu takes the light of what is under it. Each scene says what it is showing up there ("light", "dark" or nothing). */
const said = new Map<string, string>();
let now = "";
export function over(who: string, tone: "" | "light" | "dark") {
    if ((said.get(who) ?? "") === tone) return;
    if (tone) said.set(who, tone); else said.delete(who);
    const next = Array.from(said.values()).pop() ?? "";
    if (next === now) return;
    now = next; if (next) document.documentElement.dataset.over = next; else delete document.documentElement.dataset.over;
}
