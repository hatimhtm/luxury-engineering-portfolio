import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CasePage from "@/components/case";
import { APPS } from "@/lib/apps";
import { CASES, caseOf } from "@/lib/cases";
import { meta, og } from "@/lib/meta";

export function generateStaticParams() {
    return CASES.flatMap((c) => [c.slug, ...(c.also ?? [])]).map((slug) => ({ slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
    const c = caseOf(params.slug);
    if (!c) return {};
    return meta(c.title ?? APPS.find((x) => x.id === c.app)!.name, c.lead, `/work/${c.slug}`, og(c.slug));
}

export default function CaseStudyPage({ params }: { params: { slug: string } }) {
    const c = caseOf(params.slug);
    if (!c) notFound();
    return <CasePage key={c.slug} text={c} next={CASES[(CASES.indexOf(c) + 1) % CASES.length]} />;
}
