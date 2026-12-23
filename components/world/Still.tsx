/* eslint-disable @next/next/no-img-element */
/** One still picture of Home, in its two shapes, and in its dark version where there is one (scripts/world/stills.cjs takes them). */
export default function Still({ name, dark = false }: { name: string; dark?: boolean }) {
    const pic = (tone: string, show: string) => (
        <picture className={show}><source media="(max-aspect-ratio: 4/5)" srcSet={`/world/still/${name}-tall${tone}.webp`} /><img src={`/world/still/${name}-wide${tone}.webp`} alt="" className="absolute inset-0 h-full w-full object-cover object-[70%_50%]" /></picture>
    );
    return dark ? <>{pic("", "dark-out")}{pic("-dark", "dark-in")}</> : pic("", "");
}
