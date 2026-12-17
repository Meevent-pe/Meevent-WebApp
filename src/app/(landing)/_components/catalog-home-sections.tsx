import Image from "next/image";
import Link from "next/link";
import {
    ArrowRight,
    ArrowUpRight,
    BriefcaseBusiness,
    Compass,
    Dumbbell,
    GraduationCap,
    LayoutGrid,
    MicVocal,
    Theater,
    Ticket,
    UsersRound,
    Utensils,
    type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import type { UserRole } from "@/features/auth/lib/session-claims";
import { catalogApi } from "@/features/events/catalog/catalog-api.server";
import { CatalogCard } from "@/features/events/catalog/catalog-card";
import { EventAgeBadge } from "@/features/events/components/event-age-badge";
import type { CatalogCard as EventCard, CatalogFilters } from "@/features/events/catalog/contracts";
import { catalogHref, type CatalogQuery } from "@/features/events/catalog/query";
import { createEventHref } from "@/features/organizer/lib/create-event-link";
import { cn } from "@/shared/lib/utils";
import { CatalogCardCarousel, CatalogCarousel } from "./catalog-carousel";

const categoryStyles: Record<string, { icon: LucideIcon; colors: string }> = {
    musica: { icon: MicVocal, colors: "bg-[#fce5eb] text-[#a52549]" },
    "arte-y-cultura": { icon: Theater, colors: "bg-[#f1e8fd] text-[#694098]" },
    deportes: { icon: Dumbbell, colors: "bg-[#e8f3e9] text-[#326048]" },
    gastronomia: { icon: Utensils, colors: "bg-[#fbecdb] text-[#935017]" },
    "talleres-y-educacion": { icon: GraduationCap, colors: "bg-[#e8effb] text-[#375a8e]" },
    "negocios-y-tecnologia": { icon: BriefcaseBusiness, colors: "bg-[#eae9fb] text-[#534a94]" },
    comunidad: { icon: UsersRound, colors: "bg-[#fbe6df] text-[#984831]" },
};

export function CatalogHero({ events, children }: { events: EventCard[]; children: ReactNode }) {
    const featured = events
        .flatMap((event) => {
            const image = event.squareImageUrl ?? event.bannerUrl;
            return image && event.availability === "ON_SALE" ? [{ event, image }] : [];
        })
        .slice(0, 6);
    const square = featured.some(({ event }) => event.squareImageUrl);
    const slides = featured.map(({ event, image }, index) => {
        const poster = (
            <Link
                key={event.slug}
                href={`/eventos/${event.slug}`}
                aria-label={`Ver evento: ${event.title}${event.adultsOnly ? ", solo 18 años o más" : ""}`}
                className={cn(
                    "relative block overflow-hidden focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white",
                    square ? "aspect-square rounded-lg bg-[#291820]" : "aspect-[2/1]"
                )}
            >
                <Image
                    src={image}
                    alt=""
                    fill
                    preload={index === 0}
                    sizes={
                        square
                            ? "(min-width: 1376px) 316px, (min-width: 1024px) 25vw, 50vw"
                            : "(min-width: 1376px) 1312px, (min-width: 1024px) calc(100vw - 4rem), (min-width: 640px) calc(100vw - 3rem), calc(100vw - 2rem)"
                    }
                    className="object-contain"
                />
                {event.adultsOnly && (
                    <EventAgeBadge className="absolute top-2 right-2 sm:top-3 sm:right-3" />
                )}
            </Link>
        );
        return square ? poster : <li key={event.slug}>{poster}</li>;
    });
    return (
        <div className="mx-auto max-w-[86rem] px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8">
            {featured.length > 0 && (
                <section
                    aria-label="Eventos con entradas disponibles"
                    className={cn(
                        "motion-safe:animate-in motion-safe:fade-in duration-300",
                        !square && "overflow-hidden rounded-lg bg-[#291820] sm:rounded-xl"
                    )}
                >
                    {square ? (
                        <CatalogCardCarousel label="Eventos destacados" rows={1} interval={4000}>
                            {slides}
                        </CatalogCardCarousel>
                    ) : (
                        <CatalogCarousel label="Evento destacado" mode="banner" interval={4000}>
                            {slides}
                        </CatalogCarousel>
                    )}
                </section>
            )}
            <div
                className={cn(
                    featured.length > 0 &&
                        (square ? "mt-3 sm:mt-5" : "relative mt-2 px-2 sm:-mt-4 sm:px-5 lg:px-8")
                )}
            >
                {children}
            </div>
        </div>
    );
}

export function CatalogCategories({
    categories,
    query,
}: {
    categories: CatalogFilters["categories"];
    query: CatalogQuery;
}) {
    if (!categories.length) return null;
    const entries = [{ slug: "", name: "Todas" }, ...categories];
    return (
        <section aria-labelledby="categorias-titulo" className="mt-7 sm:mt-9">
            <h2
                id="categorias-titulo"
                className="mb-3 pr-24 text-lg font-bold tracking-tight text-[#291820] sm:text-xl"
            >
                Categorías
            </h2>
            <CatalogCarousel label="Categoría">
                {entries.map(({ slug, name }) => {
                    const { icon: Icon, colors } = slug
                        ? (categoryStyles[slug] ?? {
                              icon: LayoutGrid,
                              colors: "bg-[#f3edf0] text-[#64515a]",
                          })
                        : { icon: Compass, colors: "bg-[#fbe2e8] text-meevent-ink" };
                    const active = (query.category ?? "") === slug;
                    return (
                        <li
                            key={slug}
                            className="flex min-w-25 flex-[1_0_6.5rem] sm:max-w-40 sm:min-w-28"
                        >
                            <Link
                                href={
                                    catalogHref({ ...query, category: slug || undefined }) +
                                    "#resultados"
                                }
                                prefetch={false}
                                aria-current={active ? "page" : undefined}
                                className={cn(
                                    "hover:border-meevent-ink/50 focus-visible:border-meevent-ink flex min-h-21 w-full flex-col items-center justify-center gap-2 rounded-lg border px-2.5 py-2 text-center text-xs font-semibold text-[#3a2230] transition-colors outline-none focus-visible:border-2 sm:min-h-22",
                                    active
                                        ? "text-meevent-ink border-[#d97e93] bg-[#fff2f5]"
                                        : "border-[#ece0e4] bg-white hover:bg-[#fff7f9]"
                                )}
                            >
                                <span
                                    className={cn(
                                        "grid size-9 shrink-0 place-items-center rounded-lg",
                                        colors
                                    )}
                                >
                                    <Icon className="size-5" aria-hidden="true" />
                                </span>
                                <span>{name}</span>
                            </Link>
                        </li>
                    );
                })}
            </CatalogCarousel>
        </section>
    );
}

export const galleryPageSize = 8;

export function CatalogEventSections({ events }: { events: EventCard[] }) {
    return (
        <CatalogCardCarousel label="Próximos eventos" rows={2} interval={6500}>
            {events.map((event) => (
                <CatalogCard key={event.slug} event={event} storefront />
            ))}
        </CatalogCardCarousel>
    );
}

const homeCategorySlugs = ["musica", "arte-y-cultura", "deportes", "gastronomia"];

export async function CatalogDiscoverySections({
    categories,
    query,
}: {
    categories: CatalogFilters["categories"];
    query: CatalogQuery;
}) {
    const bySlug = new Map(categories.map((category) => [category.slug, category]));
    const previewCategories = homeCategorySlugs.flatMap((slug) => {
        const category = bySlug.get(slug);
        return category ? [category] : [];
    });
    const sections = await Promise.all(
        previewCategories.map(async (category) => {
            const categoryQuery = { ...query, category: category.slug };
            const result = await catalogApi.preview(categoryQuery, 4).catch(() => null);
            return {
                ...category,
                events: result?.content ?? null,
                href: catalogHref(categoryQuery) + "#resultados",
            };
        })
    );

    function renderCategory({ slug, name, events, href }: (typeof sections)[number]) {
        const { icon: Icon, colors } = categoryStyles[slug];
        return (
            <section
                key={slug}
                aria-labelledby={"home-" + slug}
                className={cn("min-w-0", !!events?.length && "sm:col-span-2")}
            >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3
                        id={"home-" + slug}
                        className="text-lg font-bold tracking-tight text-[#291820] sm:text-xl"
                    >
                        {name}
                    </h3>
                    <Link
                        href={href}
                        aria-label={"Explorar " + name.toLowerCase()}
                        className="text-meevent-ink inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
                    >
                        Explorar <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                </div>
                {events?.length ? (
                    <CatalogCardCarousel label={name} rows={1}>
                        {events.map((event) => (
                            <CatalogCard key={event.slug} event={event} storefront />
                        ))}
                    </CatalogCardCarousel>
                ) : (
                    <div className="flex items-center gap-3 rounded-lg border border-[#ebdfe3] bg-white p-4 text-sm text-[#624954]">
                        <span
                            className={cn(
                                "grid size-9 shrink-0 place-items-center rounded-md",
                                colors
                            )}
                        >
                            <Icon className="size-4" aria-hidden="true" />
                        </span>
                        {events
                            ? "Aún no hay próximos eventos en esta categoría."
                            : "Consulta esta categoría en el catálogo."}
                    </div>
                )}
            </section>
        );
    }

    return (
        <section aria-labelledby="descubre-eventos" className="space-y-5 sm:space-y-6">
            <h2
                id="descubre-eventos"
                className="text-2xl font-bold tracking-tight text-[#291820] sm:text-3xl"
            >
                Descubre más eventos
            </h2>
            <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
                {sections.slice(0, 2).map(renderCategory)}
                <Link
                    href="/?price=FREE#resultados"
                    className="group flex items-center gap-3 rounded-lg border border-[#efdae2] bg-[#fcf0f4] p-4 text-[#291820] transition-colors hover:bg-[#fae5ed] sm:col-span-2 sm:gap-4 sm:px-5"
                >
                    <span className="text-meevent-ink grid size-10 shrink-0 place-items-center rounded-md bg-white">
                        <Ticket className="size-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="block font-semibold">Eventos gratuitos</span>
                        <span className="block text-sm text-[#624954]">
                            Encuentra eventos con entradas sin costo.
                        </span>
                    </span>
                    <ArrowRight className="text-meevent-ink size-5 shrink-0" aria-hidden="true" />
                </Link>
                {sections.slice(2).map(renderCategory)}
            </div>
        </section>
    );
}

export function CatalogOrganizerCallout({ role }: { role?: UserRole }) {
    return (
        <Link
            href={createEventHref(role)}
            className="group focus-visible:outline-meevent-ink flex items-center gap-3 rounded-lg border border-[#ebdfe3] bg-white px-4 py-4 transition-colors hover:border-[#d97e93] hover:bg-[#fff4f6] focus-visible:outline-2 sm:gap-4"
        >
            <span className="text-meevent-ink grid size-10 shrink-0 place-items-center rounded-lg bg-rose-50">
                <Ticket className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block font-semibold text-[#291820]">¿Organizas un evento?</span>
                <span className="block text-sm text-[#624954]">
                    Publícalo y gestiona tus entradas con Meevent.
                </span>
            </span>
            <span className="text-meevent-ink flex shrink-0 items-center gap-2 text-sm font-semibold">
                <span className="hidden group-hover:underline sm:inline">Publicar mi evento</span>
                <ArrowUpRight className="size-4" aria-hidden="true" />
            </span>
        </Link>
    );
}
