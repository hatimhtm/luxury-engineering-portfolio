/** Text in which a word with a hyphen is never cut in two at the end of a line. */
export default function Whole({ children }: { children: string }) { return <>{children.split(/(\S+-\S+)/).map((w, i) => (i % 2 ? <span key={i} style={{ whiteSpace: "nowrap" }}>{w}</span> : w))}</>; }
