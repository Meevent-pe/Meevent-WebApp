import type { Metadata } from "next";
import type { z } from "zod";
import type { publicEventSchema } from "@/features/events/schemas/public-event.schemas";
import { trustedCloudinaryImage } from "@/shared/lib/cloudinary-image";
import { siteUrl } from "@/shared/lib/site-url";
import { catalogSocialImage } from "@/shared/lib/social-image";

type PublicEvent = z.infer<typeof publicEventSchema>;

const hiddenMetadata: Metadata = {
    title: "Evento | Meevent",
    robots: { index: false, follow: false },
    referrer: "no-referrer",
};

function descriptionFor(event: PublicEvent) {
    return event.description?.replace(/\s+/g, " ").trim().slice(0, 155) ||
        `Consulta la fecha, el lugar y las entradas de ${event.title} en Meevent.`;
}

export function isIndexableEvent(event: PublicEvent) {
    return event.visibility === "PUBLIC" && event.publicationStatus === "PUBLISHED" &&
        event.salesBlockReason !== "EVENT_UPDATE_PENDING";
}

export function eventMetadata(event: PublicEvent | null): Metadata {
    if (!event || event.salesBlockReason === "EVENT_UPDATE_PENDING" ||
        event.publicationStatus !== "PUBLISHED" ||
        (event.visibility !== "PUBLIC" && event.visibility !== "UNLISTED")) {
        return hiddenMetadata;
    }
    const path = `/eventos/${event.slug}`;
    const title = `${event.title} | Meevent`;
    const description = descriptionFor(event);
    const image = trustedCloudinaryImage(event.bannerUrl) ?? siteUrl(catalogSocialImage.url);
    return {
        ...(event.visibility === "PUBLIC" ? { alternates: { canonical: path } } : hiddenMetadata),
        title,
        description,
        openGraph: {
            type: "website", siteName: "Meevent", locale: "es_PE",
            url: path, title, description, images: [{ url: image, alt: event.title }],
        },
        twitter: { card: "summary_large_image", title, description, images: [image] },
    };
}

export function eventStructuredData(event: PublicEvent, paidCheckoutEnabled: boolean) {
    if (!isIndexableEvent(event) || !event.startDate || !event.location ||
        Number.isNaN(Date.parse(event.startDate))) return null;

    const path = `/eventos/${event.slug}`;
    const image = trustedCloudinaryImage(event.bannerUrl);
    const offers = event.salesEnabled ? event.ticketTypes
        .filter((ticket) => ticket.salesStatus === "ON_SALE" &&
            (paidCheckoutEnabled || ticket.priceCents === 0))
        .map((ticket) => ({
            "@type": "Offer",
            name: ticket.name,
            price: ticket.priceCents / 100,
            priceCurrency: ticket.currency,
            availability: "https://schema.org/InStock",
            url: siteUrl(path + "/inscripcion"),
        })) : [];
    return {
        "@context": "https://schema.org",
        "@type": "Event",
        name: event.title,
        url: siteUrl(path),
        description: descriptionFor(event),
        startDate: event.startDate,
        endDate: event.endDate || undefined,
        eventStatus: "https://schema.org/EventScheduled",
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        location: { "@type": "Place", name: event.location, address: event.location },
        image: image ? [image] : undefined,
        organizer: event.organizerDisplayName ?
            { "@type": "Organization", name: event.organizerDisplayName } : undefined,
        offers: offers.length ? offers : undefined,
    };
}
