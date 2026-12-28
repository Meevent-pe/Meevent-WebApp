import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/shared/components/ui/skeleton";

import { AttendeeHeader } from "@/shared/components/attendee/attendee-header";
import { getSession } from "@/features/auth/session.server";
import { catalogApi } from "@/features/events/catalog/catalog-api.server";
import { CatalogCard } from "@/features/events/catalog/catalog-card";
import {
    catalogFieldsSchema,
    catalogHref,
    catalogQuerySchema,
} from "@/features/events/catalog/query";
import { buttonVariants } from "@/shared/components/ui/button";
import { catalogSocialImage } from "@/shared/lib/social-image";
import { cn } from "@/shared/lib/utils";
import { CatalogFilterForm } from "./_components/catalog-filter-form";
import cardGridStyles from "./_components/catalog-card-grid.module.css";
import {
    CatalogCategories,
    CatalogDiscoverySections,
    galleryPageSize,
    CatalogHero,
    CatalogEventSections,
    CatalogOrganizerCallout,
} from "./_components/catalog-home-sections";

export const metadata: Metadata = {
    title: "Explora eventos en Perú | Meevent",
    description:
        "Encuentra próximos eventos por ciudad, categoría y fecha. Consulta entradas disponibles y reserva en Meevent.",
    alternates: { canonical: "/" },
    openGraph: {
        type: "website",
        siteName: "Meevent",
        locale: "es_PE",
        title: "Explora eventos en Perú | Meevent",
        description: "Encuentra eventos por ciudad, categoría y fecha.",
        url: "/",
        images: [catalogSocialImage],
    },
    twitter: {
        card: "summary_large_image",
        title: "Explora eventos en Perú | Meevent",
        description: "Encuentra eventos por ciudad, categoría y fecha.",
        images: [catalogSocialImage],
    },
};
export const dynamic = "force-dynamic";

export default async function EventHome({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const rawQuery = await searchParams;
    return (
        <Suspense
            key={JSON.stringify(rawQuery)}
            fallback={
                <main
                    id="contenido-principal"
                    tabIndex={-1}
                    className="mx-auto max-w-[86rem] space-y-5 px-4 py-6 sm:px-6 lg:px-8"
                >
                    <p role="status" className="sr-only">
                        Cargando el catálogo…
                    </p>
                    <div aria-hidden="true" className="space-y-5">
                        <Skeleton className="h-7 w-28 bg-[#f1e6ea]" />
                        <Skeleton className="h-72 rounded-[1.35rem] bg-[#f1e6ea] sm:h-88 sm:rounded-[2rem]" />
                        <Skeleton className="mx-4 h-24 bg-[#f1e6ea]" />
                        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                            {[0, 1, 2, 3].map((index) => (
                                <Skeleton
                                    key={index}
                                    className="aspect-[5/4] rounded-2xl bg-[#f1e6ea]"
                                />
                            ))}
                        </div>
                    </div>
                </main>
            }
        >
            <EventCatalog rawQuery={rawQuery} />
        </Suspense>
    );
}

async function EventCatalog({
    rawQuery,
}: {
    rawQuery: Record<string, string | string[] | undefined>;
}) {
    const parsed = catalogQuerySchema.safeParse(rawQuery);
    const query = parsed.success
        ? parsed.data
        : (catalogFieldsSchema.safeParse(rawQuery).data ?? catalogFieldsSchema.parse({}));
    const hasFilters =
        query.sort !== "AVAILABLE_FIRST" ||
        Object.entries(query).some(
            ([key, value]) => key !== "page" && key !== "sort" && Boolean(value)
        );
    const showHome = !hasFilters && query.page === 0 && parsed.success;
    const [session, filters, results] = await Promise.all([
        getSession(),
        catalogApi.filters().catch(() => null),
        parsed.success
            ? (showHome
                  ? catalogApi.preview(query, galleryPageSize * 3)
                  : catalogApi.list(query)
              ).catch(() => null)
            : Promise.resolve(null),
    ]);
    const categories = filters?.categories ?? [];
    const selectedCategory = categories.find(({ slug }) => slug === query.category);
    const resultsTitle = query.q
        ? `Resultados para «${query.q}»`
        : (selectedCategory?.name ?? "Próximos eventos");
    const filterForm = (
        <CatalogFilterForm
            filters={filters ?? { categories: [], cities: [] }}
            query={query}
            compactOnMobile={showHome}
        />
    );
    return (
        <>
            <AttendeeHeader
                role={session?.role}
                categories={categories}
                searchQuery={query.q}
                primarySearchId="busqueda-catalogo"
            />
            <main
                id="contenido-principal"
                tabIndex={-1}
                className="min-h-screen bg-[#fbf8f9] pb-10 sm:pb-14"
            >
                <h1 className="sr-only">Eventos en Meevent</h1>
                {showHome && (
                    <CatalogHero events={results?.content ?? []} role={session?.role}>
                        {filterForm}
                    </CatalogHero>
                )}
                <div
                    className={cn(
                        "mx-auto max-w-[86rem] px-4 sm:px-6 lg:px-8",
                        !showHome && "pt-4 sm:pt-6"
                    )}
                >
                    {!showHome && filterForm}
                    {showHome && <CatalogCategories categories={categories} query={query} />}
                </div>
                <section
                    id="resultados"
                    tabIndex={-1}
                    className="mx-auto max-w-[86rem] scroll-mt-29 space-y-5 px-4 pt-7 pb-9 sm:px-6 sm:pt-9 sm:pb-12 lg:scroll-mt-16 lg:px-8"
                    aria-labelledby="results-heading"
                >
                    <h2
                        id="results-heading"
                        className="font-sans text-3xl font-bold tracking-[-.045em] wrap-anywhere text-[#291820] sm:text-4xl"
                    >
                        {resultsTitle}
                    </h2>
                    {hasFilters && (
                        <Link
                            href="/#resultados"
                            className="text-meevent-ink inline-flex text-sm font-semibold hover:underline"
                        >
                            Limpiar filtros
                        </Link>
                    )}
                    {!parsed.success ? (
                        <p role="alert" className="rounded-xl border bg-white p-4">
                            {parsed.error.issues[0]?.code === "custom"
                                ? parsed.error.issues[0].message
                                : "Revisa los filtros. Para el precio, usa un monto en soles con hasta dos decimales."}
                        </p>
                    ) : !results ? (
                        <div role="alert" className="space-y-3 rounded-xl border bg-white p-5">
                            <p>No pudimos cargar el catálogo. Vuelve a intentarlo.</p>
                            <a
                                className={buttonVariants({ variant: "outline" })}
                                href={catalogHref(query, query.page)}
                            >
                                Reintentar
                            </a>
                        </div>
                    ) : results.content.length ? (
                        showHome ? (
                            <CatalogEventSections events={results.content} />
                        ) : (
                            <div className={cardGridStyles.grid}>
                                {results.content.map((event) => (
                                    <CatalogCard key={event.slug} event={event} storefront />
                                ))}
                            </div>
                        )
                    ) : (
                        <div className="space-y-3 rounded-2xl border border-[#ebdfe3] bg-white p-8 text-center sm:p-11">
                            <div className="mx-auto grid size-12 place-items-center rounded-xl bg-[#fbe6ed]">
                                <CalendarDays
                                    aria-hidden="true"
                                    className="text-meevent-ink size-6"
                                />
                            </div>
                            <h3 className="font-semibold">
                                {hasFilters
                                    ? "No encontramos eventos con esos filtros"
                                    : "Aún no hay eventos próximos en el catálogo"}
                            </h3>
                            {hasFilters && (
                                <Link
                                    className="text-meevent-primary text-sm font-semibold underline"
                                    href="/"
                                >
                                    Quitar filtros
                                </Link>
                            )}
                        </div>
                    )}
                    {showHome && results && results.page.totalElements > results.content.length && (
                        <Link
                            href={catalogHref({ ...query, sort: "SOONEST" }) + "#resultados"}
                            className={buttonVariants({ variant: "outline" })}
                        >
                            Ver todos los eventos
                        </Link>
                    )}
                    {!showHome && results && (results.page.totalPages > 1 || query.page > 0) && (
                        <nav
                            className="flex flex-wrap items-center justify-center gap-3 border-t border-[#ebdfe3] pt-5"
                            aria-label="Páginas del catálogo"
                        >
                            {query.page > 0 && (
                                <Link
                                    className={buttonVariants({ variant: "outline" })}
                                    href={catalogHref(query, query.page - 1) + "#resultados"}
                                >
                                    <ChevronLeft aria-hidden="true" /> Anterior
                                </Link>
                            )}
                            <span className="text-sm text-neutral-600">
                                Página {query.page + 1}
                            </span>
                            {query.page < 2000 && query.page + 1 < results.page.totalPages && (
                                <Link
                                    className={buttonVariants({ variant: "outline" })}
                                    href={catalogHref(query, query.page + 1) + "#resultados"}
                                >
                                    Siguiente <ChevronRight aria-hidden="true" />
                                </Link>
                            )}
                        </nav>
                    )}
                </section>
                {showHome && (
                    <div className="mx-auto max-w-[86rem] space-y-9 px-4 sm:space-y-12 sm:px-6 lg:px-8">
                        <Suspense fallback={null}>
                            <CatalogDiscoverySections categories={categories} query={query} />
                        </Suspense>
                        <CatalogOrganizerCallout role={session?.role} />
                    </div>
                )}
            </main>
        </>
    );
}
