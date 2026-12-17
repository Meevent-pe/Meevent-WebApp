import Link from "next/link";
import Image from "next/image";
import {
    ArrowLeft,
    BadgeCheck,
    CalendarDays,
    ChevronDown,
    CircleAlert,
    ExternalLink,
    MapPin,
} from "lucide-react";
import type { z } from "zod";

import { AttendeeHeader } from "@/shared/components/attendee/attendee-header";
import { EVENT_BANNER_ASPECT_RATIO } from "@/features/events/constants/event-banner.constants";
import type { publicEventSchema } from "@/features/events/schemas/public-event.schemas";
import { displayDate } from "@/features/admissions/lib/view";
import { EventLocationPreview } from "./event-location-preview";
import { EventTicketCart } from "./event-ticket-cart";
import { EventShare } from "./event-share";
import { CatalogCard } from "@/features/events/catalog/catalog-card";
import type { CatalogCard as CatalogCardData } from "@/features/events/catalog/contracts";
import { cn } from "@/shared/lib/utils";
import styles from "./public-event-view.module.css";

import type { ComponentProps } from "react";
import type { UserRole } from "@/features/auth/lib/session-claims";

type PublicEvent = z.infer<typeof publicEventSchema>;

function InactiveLink({ className, children, "aria-label": label }: ComponentProps<typeof Link>) {
    return (
        <span className={className} aria-label={label}>
            {children}
        </span>
    );
}

export function PublicEventView({
    event,
    role,
    preview = false,
    paidCheckoutEnabled = true,
    categories = [],
    relatedEvents = [],
}: {
    event: PublicEvent;
    role?: UserRole;
    preview?: boolean;
    paidCheckoutEnabled?: boolean;
    categories?: { slug: string; name: string }[];
    relatedEvents?: CatalogCardData[];
}) {
    const EventLink = preview ? InactiveLink : Link;
    const cancelled = event.publicationStatus === "CANCELLED";
    const paused = event.salesBlockReason === "EVENT_UPDATE_PENDING" && !cancelled;
    const salesOpen =
        event.salesEnabled && event.publicationStatus === "PUBLISHED" && !event.salesBlockReason;
    const onSale = event.ticketTypes.filter((ticket) => ticket.salesStatus === "ON_SALE");
    const available = paidCheckoutEnabled
        ? onSale
        : onSale.filter((ticket) => ticket.priceCents === 0);
    const canBook = salesOpen && available.length > 0;
    const eventHref = "/eventos/" + encodeURIComponent(event.slug);
    const registrationHref = eventHref + "/inscripcion";
    const unavailable =
        salesOpen && !paidCheckoutEnabled && onSale.length > 0
            ? "Venta de pago pausada"
            : event.availability === "SOLD_OUT"
              ? "Agotado"
              : event.ticketTypes.some((ticket) => ticket.salesStatus === "NOT_STARTED")
                ? "La venta de entradas aún no abre"
                : "La venta de entradas está cerrada";
    const showTickets = !paused && !cancelled;
    const showDate = !paused && (event.startDate || event.endDate);
    const showLocation = !paused && event.location;
    const mapQuery =
        !paused && event.latitude != null && event.longitude != null
            ? event.latitude + "," + event.longitude
            : showLocation;
    const cover = paused ? null : event.bannerUrl;

    return (
        <>
            <AttendeeHeader
                role={role}
                categories={categories}
                returnTo={eventHref}
                preview={preview}
            />
            <main id="contenido-principal" tabIndex={-1} className="min-h-screen bg-[#faf8f9]">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <EventLink
                        href="/"
                        className="text-meevent-ink my-1 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline-offset-4 hover:underline sm:my-2"
                    >
                        <ArrowLeft className="size-4" aria-hidden="true" /> Explorar eventos
                    </EventLink>

                    {cover && (
                        <div
                            className={cn(
                                styles.cover,
                                "relative isolate overflow-hidden rounded-xl border border-[#412632]/15 bg-[#2b1825] sm:rounded-[1.5rem]"
                            )}
                            style={{ aspectRatio: EVENT_BANNER_ASPECT_RATIO }}
                        >
                            <Image
                                src={cover}
                                alt={"Portada de " + event.title}
                                fill
                                preload
                                sizes="(min-width: 1280px) 1216px, (min-width: 1024px) calc(100vw - 4rem), (min-width: 640px) calc(100vw - 3rem), calc(100vw - 2rem)"
                                className="object-cover"
                            />
                        </div>
                    )}

                    <div
                        className={cn(
                            styles.content,
                            "grid items-start gap-6 pt-5 pb-10 sm:gap-8 sm:pt-8 sm:pb-16",
                            showTickets &&
                                "lg:grid-cols-[minmax(0,1fr)_minmax(19rem,23rem)] lg:gap-10 xl:gap-14"
                        )}
                    >
                        <div className="min-w-0 space-y-6 sm:space-y-8">
                            <header>
                                {!paused && event.category && (
                                    <EventLink
                                        href={
                                            "/?" +
                                            new URLSearchParams({ category: event.category.slug })
                                        }
                                        className="text-meevent-ink mb-3 inline-flex rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold hover:underline"
                                    >
                                        {event.category.name}
                                    </EventLink>
                                )}
                                {(cancelled || paused) && (
                                    <p
                                        className={cn(
                                            "mb-3 inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-semibold",
                                            cancelled
                                                ? "bg-rose-100 text-rose-950"
                                                : "bg-amber-100 text-amber-950"
                                        )}
                                    >
                                        <CircleAlert
                                            className="size-4 shrink-0"
                                            aria-hidden="true"
                                        />
                                        {cancelled ? "Evento cancelado" : "Ventas pausadas"}
                                    </p>
                                )}
                                <h1 className="text-[clamp(1.875rem,4.3vw,3.75rem)] leading-[1.06] font-bold tracking-[-0.045em] wrap-anywhere text-[#291820]">
                                    {event.title}
                                </h1>
                                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                                    {event.ageDeclaration && (
                                        <span className="text-meevent-ink w-fit rounded-full bg-rose-100 px-3 py-1 text-sm font-semibold">
                                            Solo para personas de 18 años o más
                                        </span>
                                    )}
                                    {event.organizerDisplayName && (
                                        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm wrap-anywhere text-neutral-600 sm:text-base">
                                            <span>
                                                Organiza{" "}
                                                <strong className="font-semibold text-[#291820]">
                                                    {event.organizerDisplayName}
                                                </strong>
                                            </span>
                                            {event.organizerVerified && (
                                                <span className="text-meevent-ink inline-flex items-center gap-1 text-xs font-medium">
                                                    <BadgeCheck
                                                        className="size-4"
                                                        aria-hidden="true"
                                                    />
                                                    Verificado
                                                </span>
                                            )}
                                        </p>
                                    )}
                                    {!preview && event.visibility !== "INVITE_ONLY" && (
                                        <EventShare slug={event.slug} title={event.title} />
                                    )}
                                </div>
                            </header>

                            {(cancelled || paused) && (
                                <section
                                    aria-label={
                                        cancelled ? "Aviso de cancelación" : "Aviso de ventas"
                                    }
                                    className={cn(
                                        "flex items-start gap-3 rounded-xl border p-4 text-sm leading-6 sm:p-5",
                                        cancelled
                                            ? "border-rose-200 bg-rose-50 text-rose-950"
                                            : "border-amber-200 bg-amber-50 text-amber-950"
                                    )}
                                >
                                    <CircleAlert
                                        className="mt-0.5 size-5 shrink-0"
                                        aria-hidden="true"
                                    />
                                    <p className="wrap-anywhere">
                                        {cancelled
                                            ? event.cancellationReason ||
                                              "El organizador canceló este evento."
                                            : "Estamos actualizando la información del evento. Vuelve a consultar en unos minutos."}
                                    </p>
                                </section>
                            )}

                            {(showDate || showLocation) && (
                                <dl
                                    className={cn(
                                        "grid gap-px overflow-hidden rounded-xl border border-[#e9dce2] bg-[#e9dce2]",
                                        showDate && showLocation && "sm:grid-cols-2"
                                    )}
                                >
                                    {showDate && (
                                        <div className="relative min-w-0 space-y-1 bg-white p-4 pl-16">
                                            <dt className="text-xs font-medium text-neutral-600">
                                                <span
                                                    className="text-meevent-ink absolute top-4 left-4 grid size-9 place-items-center rounded-lg bg-rose-50"
                                                    aria-hidden="true"
                                                >
                                                    <CalendarDays className="size-4" />
                                                </span>
                                                Fecha y hora · Lima
                                            </dt>
                                            {event.startDate && (
                                                <dd className="text-sm font-semibold wrap-anywhere text-[#291820]">
                                                    <time dateTime={event.startDate}>
                                                        {displayDate(event.startDate)}
                                                    </time>
                                                </dd>
                                            )}
                                            {event.endDate && (
                                                <dd className="text-sm wrap-anywhere text-neutral-600">
                                                    Hasta{" "}
                                                    <time dateTime={event.endDate}>
                                                        {displayDate(event.endDate)}
                                                    </time>
                                                </dd>
                                            )}
                                        </div>
                                    )}
                                    {showLocation && (
                                        <div className="relative min-w-0 space-y-1 bg-white p-4 pl-16">
                                            <dt className="text-xs font-medium text-neutral-600">
                                                <span
                                                    className="text-meevent-ink absolute top-4 left-4 grid size-9 place-items-center rounded-lg bg-rose-50"
                                                    aria-hidden="true"
                                                >
                                                    <MapPin className="size-4" />
                                                </span>
                                                Ubicación
                                            </dt>
                                            <dd className="text-sm font-semibold wrap-anywhere text-[#291820]">
                                                {event.location}
                                            </dd>
                                        </div>
                                    )}
                                </dl>
                            )}

                            {!paused && event.description && (
                                <section
                                    className="min-w-0 space-y-3 border-t border-[#e9dce2] pt-5 sm:pt-7"
                                    aria-labelledby="sobre-el-evento"
                                >
                                    <h2
                                        id="sobre-el-evento"
                                        className="text-xl font-bold tracking-tight text-[#291820] sm:text-2xl"
                                    >
                                        Sobre el evento
                                    </h2>
                                    {event.description.length > 320 ||
                                    event.description.split("\n").length > 4 ? (
                                        <div className="group/description max-w-[68ch]">
                                            <p className="line-clamp-3 leading-7 wrap-anywhere whitespace-pre-wrap text-neutral-700 group-has-[details[open]]/description:hidden">
                                                {event.description.slice(0, 320).trim()}…
                                            </p>
                                            <details className="group">
                                                <summary className="text-meevent-ink flex w-fit cursor-pointer list-none items-center gap-1 py-2 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                                                    <span className="group-open:hidden">
                                                        Leer más
                                                    </span>
                                                    <span className="hidden group-open:inline">
                                                        Leer menos
                                                    </span>
                                                    <ChevronDown
                                                        className="size-4 group-open:rotate-180 motion-safe:transition-transform"
                                                        aria-hidden="true"
                                                    />
                                                </summary>
                                                <p className="leading-7 wrap-anywhere whitespace-pre-wrap text-neutral-700">
                                                    {event.description}
                                                </p>
                                            </details>
                                        </div>
                                    ) : (
                                        <p className="max-w-[68ch] leading-7 wrap-anywhere whitespace-pre-wrap text-neutral-700">
                                            {event.description}
                                        </p>
                                    )}
                                </section>
                            )}
                            {showLocation && mapQuery && (
                                <section
                                    aria-labelledby="ubicacion-evento"
                                    className="space-y-3 border-t border-[#e9dce2] pt-5 sm:pt-7"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <h2
                                            id="ubicacion-evento"
                                            className="text-xl font-bold tracking-tight text-[#291820] sm:text-2xl"
                                        >
                                            Cómo llegar
                                        </h2>
                                        {!preview && (
                                            <a
                                                href={
                                                    "https://www.google.com/maps/search/?" +
                                                    new URLSearchParams({
                                                        api: "1",
                                                        query: mapQuery,
                                                    })
                                                }
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-meevent-ink inline-flex items-center gap-2 text-sm font-semibold hover:underline"
                                            >
                                                Abrir en Google Maps{" "}
                                                <ExternalLink
                                                    className="size-3.5"
                                                    aria-hidden="true"
                                                />
                                            </a>
                                        )}
                                    </div>
                                    <div inert={preview}>
                                        <EventLocationPreview
                                            latitude={event.latitude}
                                            longitude={event.longitude}
                                            address={event.location}
                                            interactive={!preview}
                                            className="h-56 rounded-xl sm:h-72"
                                        />
                                    </div>
                                </section>
                            )}
                        </div>

                        {showTickets && (
                            <EventTicketCart
                                key={event.slug}
                                tickets={event.ticketTypes}
                                enabled={canBook}
                                paidEnabled={paidCheckoutEnabled}
                                unavailable={unavailable}
                                registrationHref={registrationHref}
                                authenticated={Boolean(role)}
                                preview={preview}
                            />
                        )}
                    </div>
                    {relatedEvents.length > 0 && (
                        <section
                            aria-labelledby="eventos-relacionados"
                            className="space-y-4 border-t border-[#e9dce2] pt-6 pb-10 sm:pb-14"
                        >
                            <h2
                                id="eventos-relacionados"
                                className="text-xl font-bold tracking-tight text-[#291820] sm:text-2xl"
                            >
                                Eventos relacionados
                            </h2>
                            <ul className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-3">
                                {relatedEvents.map((item) => (
                                    <li
                                        className="w-[min(78%,19rem)] shrink-0 snap-start sm:w-73"
                                        key={item.slug}
                                    >
                                        <CatalogCard event={item} />
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>
            </main>
        </>
    );
}
