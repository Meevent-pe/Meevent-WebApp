import Link from "next/link";
import { notFound } from "next/navigation";
import { readEvent, readEventForVisitor } from "@/features/events/catalog/read-event.server";
import { eventSlugSchema } from "@/features/events/catalog/contracts";
import { PublicEventView } from "@/features/events/components/public-event-view";
import { paidCheckoutEnabled } from "@/features/checkout/availability.server";
import { catalogApi } from "@/features/events/catalog/catalog-api.server";
import { catalogQuerySchema } from "@/features/events/catalog/query";
import { buttonVariants } from "@/shared/components/ui/button";
import { BackendApiError } from "@/shared/services/backend-client.server";
import { eventMetadata, eventStructuredData } from "@/features/events/catalog/event-seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
    const parsed = eventSlugSchema.safeParse((await params).slug);
    const event = parsed.success ? await readEvent(parsed.data).catch(() => null) : null;
    return eventMetadata(event);
}

export default async function PublicEventPage({ params }: { params: Promise<{ slug: string }> }) {
    const slug = eventSlugSchema.safeParse((await params).slug);
    if (!slug.success) notFound();

    const filtersPromise = catalogApi.filters().catch(() => null);
    let details;
    try {
        details = await readEventForVisitor(slug.data);
    } catch (error) {
        if (error instanceof BackendApiError && error.status === 404) notFound();
        return (
            <main
                id="contenido-principal"
                tabIndex={-1}
                className="mx-auto max-w-2xl space-y-4 px-5 py-10"
            >
                <Link href="/" className="text-meevent-ink hover:underline">
                    Explorar eventos
                </Link>
                <h1 className="text-2xl font-semibold">No se pudo cargar el evento</h1>
                <a
                    href={"/eventos/" + slug.data}
                    className={buttonVariants({ variant: "outline" })}
                >
                    Reintentar
                </a>
            </main>
        );
    }

    const event = details.event;
    const updating =
        event.salesBlockReason === "EVENT_UPDATE_PENDING" &&
        event.publicationStatus !== "CANCELLED";
    const relatedQuery =
        (event.visibility === "PUBLIC" || (updating && event.visibility !== "INVITE_ONLY")) &&
        (updating || (event.category && !event.salesBlockReason)) &&
        catalogQuerySchema.safeParse({
            category: event.category?.slug,
            price: paidCheckoutEnabled ? undefined : "FREE",
        });
    const [filters, related] = await Promise.all([
        filtersPromise,
        relatedQuery && relatedQuery.success
            ? catalogApi.list(relatedQuery.data).catch(() => null)
            : null,
    ]);
    let suggestions = related?.content.filter((item) => item.slug !== event.slug) ?? [];
    if (updating && event.visibility !== "INVITE_ONLY" && !suggestions.length) {
        const fallback = catalogQuerySchema.safeParse({
            price: paidCheckoutEnabled ? undefined : "FREE",
        });
        if (fallback.success) {
            const other = await catalogApi.list(fallback.data).catch(() => null);
            suggestions = other?.content.filter((item) => item.slug !== event.slug) ?? [];
        }
    }
    const structuredData = eventStructuredData(event, paidCheckoutEnabled);
    return (
        <>
            {structuredData && (
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
                    }}
                />
            )}
            <PublicEventView
                event={event}
                role={details.session?.role}
                paidCheckoutEnabled={paidCheckoutEnabled}
                categories={filters?.categories ?? []}
                relatedEvents={suggestions.slice(0, 5)}
            />
        </>
    );
}
