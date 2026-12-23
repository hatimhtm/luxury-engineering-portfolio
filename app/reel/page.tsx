import { meta, og } from "@/lib/meta";
import { ArrowUpRight } from "@phosphor-icons/react/ssr";
import Reveal from "@/components/v2/Reveal";
import SplitReveal from "@/components/motion/SplitReveal";
import Band from "@/components/reel/Band";
import EndScene from "@/components/reel/EndScene";
import OneShot from "@/components/reel/OneShot";
import "../films.css";
import Panels from "@/components/reel/Panels";
import StageHero from "@/components/reel/stage/StageHero";
import Theater from "@/components/reel/Theater";
import { DOCUMENTARY, EXPLAINERS, LAUNCHES, SHOPS, STORIES } from "@/lib/films";
import { BOOK_CALL, EMAIL } from "@/lib/site";

export const metadata = meta("Films", "3D films by Hatim El Hassak: true stories rebuilt in Blender, explainers, launch films and films for shops.", "/reel", og("films"));


/** The kinds of film on the page, in order: the links at the top and the headings below come from here. */
const KINDS = [
    { id: "stories", name: "True stories", line: "Crimes nobody filmed, rebuilt in 3D for YouTube Shorts." },
    { id: "documentary", name: "Documentary", line: "Thirty-three minutes on one escape, almost minute by minute." },
    { id: "explained", name: "Explainers", line: "For the idea that takes too long to say." },
    { id: "launch", name: "Launch films", line: "For apps, from the first screen to the download." },
    { id: "shops", name: "For shops", line: "Twenty seconds each, made from the shop's own photos, with its name and number. These two are samples." },
] as const;

export default function FilmsPage() {
    return (
        <Theater>
            <h1 className="sr-only">Films by Hatim El Hassak</h1>
            <StageHero films={STORIES}>
                <div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-5 pb-5 md:px-10 md:pb-9 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
                    <p className="max-w-[33rem] text-[17.5px] leading-snug text-ink [text-wrap:balance] md:text-[20px] md:leading-relaxed">
                        I make films in 3D. Everything on this set is from one: press it to watch.
                    </p>
                    <nav aria-label="Kinds of film" className="flex flex-wrap gap-1.5 md:gap-2 lg:flex-nowrap">
                        {KINDS.map((k) => <a key={k.id} href={`#${k.id}`} className="film-chip">{k.name}</a>)}
                    </nav>
                </div>
            </StageHero>

            <Band {...KINDS[0]} ground="#14161f"><Panels films={STORIES} tall label="True stories in 3D" /></Band>
            <Band {...KINDS[1]} ground="#10131c"><OneShot film={DOCUMENTARY} /><div className="band-after"><p>{DOCUMENTARY.note}</p><a href={DOCUMENTARY.href} target="_blank" rel="noopener noreferrer" className="panel-link">{DOCUMENTARY.hrefLabel} <ArrowUpRight size={18} weight="bold" aria-hidden /></a></div></Band>
            <Band {...KINDS[2]} ground="#c4dbe8" light><Panels films={EXPLAINERS} label="Explainers" /></Band>
            <Band {...KINDS[3]} ground="#e9e3c9" light><Panels films={LAUNCHES} label="Launch films" /></Band>
            <Band {...KINDS[4]} ground="#2c3560" beside><Panels films={SHOPS} tall label="Films for shops" /></Band>

            <EndScene>
                <SplitReveal id="end-title" text="Have something to show?" className="display text-[clamp(2.3rem,11vw,2.7rem)] leading-[1.05] text-white md:text-[clamp(3.6rem,6vw,5.2rem)]" />
                <Reveal delay={0.15}>
                    <p className="mt-4 max-w-[36rem] text-[18px] leading-relaxed text-white/75 md:text-[20px]">A story, a product or an idea that is hard to explain. Tell me what it is and I&apos;ll tell you how I&apos;d film it.</p>
                    <div className="mt-7 flex flex-wrap gap-3">
                        <a href={`mailto:${EMAIL}`} className="btn btn-accent">Email me <span className="dot"><ArrowUpRight size={15} weight="bold" /></span></a>
                        <a href={BOOK_CALL} target="_blank" rel="noopener noreferrer" className="btn bg-white text-[#14151a]">Book a call <span className="dot bg-black/10"><ArrowUpRight size={15} weight="bold" /></span></a>
                    </div>
                </Reveal>
            </EndScene>
        </Theater>
    );
}
