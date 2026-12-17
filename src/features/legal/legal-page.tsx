import "server-only";

import { ArrowUpRight, BookOpen, Cookie, FileText, List, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { OrganizerScrollNav } from "@/features/organizer/components/organizer-scroll-nav";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/shared/components/ui/accordion";
import { Badge } from "@/shared/components/ui/badge";
import { buttonVariants } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { MeeventLogo, MeeventMonogram } from "@/shared/components/ui/MeeventLogo";
import { cn } from "@/shared/lib/utils";
import general from "./documents/general.json";
import organizadores from "./documents/organizadores.json";
import privacidad from "./documents/privacidad.json";
import cookies from "./documents/cookies.json";
import { legalLinks, type LegalDocumentId } from "./links";
import styles from "./legal-page.module.css";

const documents = { general, organizadores, privacidad, cookies };
export const indexableLegalPaths = (Object.keys(documents) as LegalDocumentId[])
    .filter((id) => /^\d{4}-\d{2}-\d{2}$/.test(documents[id].updated))
    .map((id) => legalLinks[id].href);
const icons = {
    general: FileText,
    organizadores: BookOpen,
    privacidad: ShieldCheck,
    cookies: Cookie,
};

export function legalMetadata(id: LegalDocumentId): Metadata {
    const href = legalLinks[id].href;
    return {
        title: `${documents[id].title} | Meevent`,
        alternates: { canonical: href },
        robots: { index: indexableLegalPaths.includes(href), follow: true },
    };
}

function LegalProse({ html }: { html: string }) {
    const body = html
        .replaceAll(
            "<table>",
            '<div class="legal-table-scroll" tabindex="0" role="region" aria-label="Tabla del documento"><table>'
        )
        .replaceAll("</table>", "</table></div>");

    return <div className={styles.prose} dangerouslySetInnerHTML={{ __html: body }} />;
}

function DocumentIndex({ sections }: { sections: { id: string; title: string }[] }) {
    return (
        <nav aria-label="Índice del documento" className="space-y-0.5 p-2">
            {sections.map((section) => (
                <a
                    key={section.id}
                    href={"#" + section.id}
                    className="hover:text-meevent-ink focus-visible:outline-meevent-ink block rounded-md px-2.5 py-2 text-sm leading-snug text-neutral-700 hover:bg-rose-50 focus-visible:outline-2 focus-visible:-outline-offset-2"
                >
                    {section.title}
                </a>
            ))}
        </nav>
    );
}

export function LegalPage({ id }: { id: LegalDocumentId }) {
    const { title, version, updated, site, intro, sections } = documents[id];
    const Icon = icons[id];

    return (
        <div className="min-h-screen bg-neutral-50 text-neutral-950">
            <header className="border-b border-neutral-200 bg-white">
                <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-8">
                    <Link href="/" className="flex items-center gap-2" aria-label="Meevent, inicio">
                        <MeeventMonogram className="size-8" />
                        <MeeventLogo className="w-22" showUnderline={false} />
                    </Link>
                    <Link
                        href="/"
                        className={buttonVariants({
                            variant: "ghost",
                            size: "sm",
                            className: "text-meevent-ink",
                        })}
                    >
                        <ArrowUpRight className="size-4" aria-hidden="true" />
                        Ir a Meevent
                    </Link>
                </div>
            </header>

            <main
                id="contenido-principal"
                tabIndex={-1}
                className="mx-auto max-w-7xl px-4 pt-7 pb-12 sm:px-8 sm:pt-10"
            >
                <header className="flex min-w-0 items-start gap-3">
                    <span className="text-meevent-ink grid size-10 shrink-0 place-items-center rounded-lg bg-rose-100/75 sm:size-11">
                        <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                        <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
                            {title}
                        </h1>
                        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-neutral-600">
                            <Badge
                                variant="outline"
                                className="text-meevent-ink border-rose-200 bg-rose-50"
                            >
                                Versión {version}
                            </Badge>
                            {!updated.startsWith("[") && (
                                <span>Última actualización · {updated}</span>
                            )}
                        </div>
                    </div>
                </header>

                <OrganizerScrollNav
                    label="Documentos legales"
                    activeKey={id}
                    className="mt-5 border-b border-neutral-200"
                >
                    {(Object.keys(legalLinks) as LegalDocumentId[]).map((key) => {
                        const { href, label } = legalLinks[key];
                        const TabIcon = icons[key];

                        return (
                            <Link
                                key={key}
                                id={
                                    id === "general" && key === "organizadores"
                                        ? "organizadores"
                                        : undefined
                                }
                                href={href}
                                aria-current={key === id ? "page" : undefined}
                                className="aria-[current=page]:border-meevent-ink aria-[current=page]:text-meevent-ink focus-visible:outline-meevent-ink inline-flex min-h-11 shrink-0 items-center gap-2 rounded-t-md border-b-2 border-transparent px-3 text-sm font-medium whitespace-nowrap text-neutral-700 transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:-outline-offset-2 aria-[current=page]:bg-rose-50/60 sm:px-4"
                            >
                                <TabIcon className="size-4 shrink-0" aria-hidden="true" />
                                {label}
                            </Link>
                        );
                    })}
                </OrganizerScrollNav>

                <div className="mt-6 grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-6">
                    {sections.length > 0 && (
                        <aside className="lg:sticky lg:top-6 lg:col-start-2 lg:row-start-1">
                            <Card className="gap-0 rounded-lg border-neutral-200 bg-white py-0 shadow-none">
                                <Accordion type="single" collapsible className="lg:hidden">
                                    <AccordionItem value="indice">
                                        <AccordionTrigger className="items-center gap-3 px-4 py-3 hover:no-underline">
                                            <span className="flex items-center gap-2">
                                                <List
                                                    className="text-meevent-ink size-4"
                                                    aria-hidden="true"
                                                />
                                                Índice del documento
                                            </span>
                                        </AccordionTrigger>
                                        <AccordionContent className="border-t border-neutral-100 pb-0">
                                            <DocumentIndex sections={sections} />
                                        </AccordionContent>
                                    </AccordionItem>
                                </Accordion>
                                <div className="hidden lg:flex lg:max-h-[calc(100dvh-3rem)] lg:flex-col">
                                    <h2 className="flex items-center gap-2 border-b border-neutral-100 px-4 py-3.5 text-sm font-semibold">
                                        <List
                                            className="text-meevent-ink size-4"
                                            aria-hidden="true"
                                        />
                                        Índice del documento
                                    </h2>
                                    <div className="min-h-0 overflow-y-auto overscroll-contain">
                                        <DocumentIndex sections={sections} />
                                    </div>
                                </div>
                            </Card>
                        </aside>
                    )}

                    <article
                        className={cn(
                            "min-w-0 lg:col-start-1 lg:row-start-1",
                            sections.length === 0 && "lg:col-span-2"
                        )}
                    >
                        <Card className="gap-0 rounded-lg border-neutral-200 bg-white py-0 shadow-none">
                            <div className="px-4 py-5 sm:px-8">
                                <LegalProse html={intro} />
                                <p className="mt-4 text-sm text-neutral-600">
                                    Sitio web oficial ·{" "}
                                    <a
                                        className="text-meevent-ink underline underline-offset-2"
                                        href={site}
                                    >
                                        {site}
                                    </a>
                                </p>
                            </div>
                            {sections.map((section) => (
                                <section
                                    key={section.id}
                                    id={section.id}
                                    tabIndex={-1}
                                    className="scroll-mt-5 border-t border-neutral-100 px-4 py-5 target:bg-rose-50/35 sm:px-8 sm:py-6"
                                >
                                    <h2 className="mb-3 text-lg leading-snug font-semibold tracking-tight">
                                        {section.title}
                                    </h2>
                                    <LegalProse html={section.html} />
                                </section>
                            ))}
                        </Card>
                    </article>
                </div>
            </main>
        </div>
    );
}
