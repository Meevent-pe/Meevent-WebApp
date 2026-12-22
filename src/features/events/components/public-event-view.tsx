import Link from "next/link";
import Image from "next/image";
import {
    BadgeCheck,
    CalendarClock,
    CalendarDays,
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
import { EventDescription } from "./event-description";
import { EventPageSections } from "./event-page-sections";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/components/ui/popover";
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
            <main id="contenido-principal" tabIndex={-1} className="bg-[#faf8f9]">
                <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8">
                    {cover && (
                        <div
                            className={cn(
                                styles.cover,
                                "relative isolate overflow-hidden rounded-lg bg-[#2b1825] shadow-[0_8px_24px_#29182018]"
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
                    {paused && (
                        <div className="relative grid min-h-60 place-items-center overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100 sm:min-h-80">
                            <div
                                aria-hidden="true"
                                className="absolute inset-0 grid place-items-center bg-neutral-200/80"
                            >
                                {event.bannerUrl ? (
                                    <Image
                                        src={event.bannerUrl}
                                        alt=""
                                        fill
                                        sizes="(min-width: 1280px) 1216px, 100vw"
                                        className="object-cover opacity-35 grayscale"
                                    />
                                ) : (
                                    <CalendarClock
                                        className="size-24 text-neutral-300"
                                        strokeWidth={1}
                                    />
                                )}
                            </div>
                            <div className="relative mx-4 max-w-md rounded-lg border border-neutral-200 bg-white/95 p-5 text-center shadow-sm sm:p-7">
                                <CalendarClock
                                    className="text-meevent-ink mx-auto mb-2 size-7"
                                    aria-hidden="true"
                                />
                                <h2 id="actualizacion-evento" className="text-xl font-semibold">
                                    Este evento se está actualizando
                                </h2>
                                <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                                    Las ventas están pausadas. Vuelve pronto para consultar la
                                    información actualizada.
                                </p>
                                <div className="mt-4 flex flex-wrap justify-center gap-2">
                                    <EventLink
                                        href="/"
                                        className="bg-meevent-ink inline-flex min-h-10 items-center rounded-md px-3 text-sm font-semibold text-white"
                                    >
                                        Explorar otros eventos
                                    </EventLink>
                                    <EventLink
                                        href="/cuenta/entradas"
                                        className="text-meevent-ink inline-flex min-h-10 items-center rounded-md border px-3 text-sm font-medium"
                                    >
                                        Mis entradas
                                    </EventLink>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className={cn(styles.content, "pt-5 pb-10 sm:pt-8 sm:pb-16")}>
                        <EventPageSections
                            tickets={
                                showTickets ? (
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
                                ) : undefined
                            }
                            header={
                                <header>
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
                                    <div className="mt-3 flex items-start justify-between gap-3">
                                        <div className="min-w-0 space-y-2">
                                            {event.ageDeclaration && (
                                                <span className="text-meevent-ink w-fit rounded-full bg-rose-100 px-3 py-1 text-sm font-semibold">
                                                    Solo para personas de 18 años o más
                                                </span>
                                            )}
                                            {event.organizerDisplayName && (
                                                <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm wrap-anywhere text-neutral-600 sm:text-base">
                                                    <span>
                                                        Organiza{" "}
                                                        <strong className="font-semibold text-[#291820]">
                                                            {event.organizerDisplayName}
                                                        </strong>
                                                    </span>
                                                    {event.organizerVerified && (
                                                        <Popover>
                                                            <PopoverTrigger asChild>
                                                                <button
                                                                    type="button"
                                                                    aria-label="Organizador verificado"
                                                                    className="text-meevent-ink grid size-7 shrink-0 place-items-center rounded-md hover:bg-rose-50"
                                                                >
                                                                    <BadgeCheck
                                                                        className="size-5"
                                                                        aria-hidden="true"
                                                                    />
                                                                </button>
                                                            </PopoverTrigger>
                                                            <PopoverContent className="w-56 text-sm">
                                                                Organizador verificado por Meevent.
                                                            </PopoverContent>
                                                        </Popover>
                                                    )}
                                                </p>
                                            )}
                                        </div>
                                        {!preview && event.visibility !== "INVITE_ONLY" && (
                                            <EventShare
                                                slug={event.slug}
                                                title={event.title}
                                                image={cover}
                                                date={
                                                    showDate && event.startDate
                                                        ? displayDate(event.startDate)
                                                        : null
                                                }
                                            />
                                        )}
                                    </div>
                                </header>
                            }
                        >
                            {cancelled && (
                                <section
                                    aria-label="Aviso de cancelación"
                                    className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-6 text-rose-950 sm:p-5"
                                >
                                    <CircleAlert
                                        className="mt-0.5 size-5 shrink-0"
                                        aria-hidden="true"
                                    />
                                    <p className="wrap-anywhere">
                                        {event.cancellationReason ||
                                            "El organizador canceló este evento."}
                                    </p>
                                </section>
                            )}

                            {paused && (
                                <div
                                    aria-hidden="true"
                                    className="grid gap-4 opacity-75 lg:grid-cols-[2fr_1fr]"
                                >
                                    <div className="space-y-5">
                                        <div className="grid grid-cols-2 gap-px rounded-lg bg-neutral-200">
                                            <div className="h-20 rounded-l-lg bg-neutral-100" />
                                            <div className="h-20 rounded-r-lg bg-neutral-100" />
                                        </div>
                                        <div className="space-y-3 border-t border-neutral-200 pt-4">
                                            <div className="h-5 w-36 rounded bg-neutral-200" />
                                            {[1, 2, 3].map((i) => (
                                                <div
                                                    key={i}
                                                    className="h-3 rounded bg-neutral-200"
                                                />
                                            ))}
                                        </div>
                                    </div>
                                    <div className="space-y-3 rounded-lg border border-neutral-200 bg-neutral-100 p-4">
                                        <div className="h-5 w-20 rounded bg-neutral-200" />
                                        {[1, 2].map((i) => (
                                            <div key={i} className="h-12 rounded bg-neutral-200" />
                                        ))}
                                    </div>
                                </div>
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

                            {!paused && event.category && (
                                <div className="flex items-center gap-2 text-xs text-neutral-600">
                                    Categoría
                                    <EventLink
                                        href={
                                            "/?" +
                                            new URLSearchParams({ category: event.category.slug })
                                        }
                                        className="text-meevent-ink rounded-md bg-rose-50 px-2.5 py-1 font-semibold hover:underline"
                                    >
                                        {event.category.name}
                                    </EventLink>
                                </div>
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
                                    <EventDescription description={event.description} />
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
                        </EventPageSections>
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
                                {paused
                                    ? "Otros eventos que puedes explorar"
                                    : "Eventos relacionados"}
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
