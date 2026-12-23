import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react/ssr";
import Care from "@/components/about/Care";
import Clock from "@/components/about/Clock";
import Face from "@/components/about/Face";
import Years from "@/components/about/Years";
import { meta, og } from "@/lib/meta";
import { BOOK_CALL } from "@/lib/site";
import "../about.css";

export const metadata = meta("About", "Hatim El Hassak, product engineer: how he got here, how he works, and what he's built since 2020.", "/about", og("about"));

export default function AboutPage() {
    return (
        <div className="about">
            <Face />
            <Care />
            <Years />
            <Clock />
            <section className="about-end"><p className="display"><span>Now you know me.</span> <span>What are you building?</span></p><div><a href={BOOK_CALL} target="_blank" rel="noopener noreferrer" className="btn btn-ink">Book a call <span className="dot"><ArrowUpRight size={15} weight="bold" /></span></a><Link href="/work">See what I&rsquo;ve built</Link></div></section>
        </div>
    );
}
