import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowUpRight, CalendarDays, MapPin, Ticket } from "lucide-react";

import {
    JourneyEmpty,
    JourneyStatus,
    Pagination,
    linkStyle,
    privatePage,
} from "@/features/admissions/components/journey-ui";
import { TicketPurchaseHelp } from "@/features/admissions/components/ticket-purchase-help";
import { ticketRefundHref } from "@/features/admissions/lib/refunds";
import { TicketQRDialog } from "@/features/admissions/components/ticket-qr-dialog";
import { ticketLabels, type AccountTicket } from "@/features/admissions/contracts";
import { displayDate, pageNumber, soles } from "@/features/admissions/lib/view";
import { readPendingReservations } from "@/features/checkout/server";
import { admissionsApi } from "@/features/admissions/server/admissions-api.server";
import { loadJourney, requireJourneySession } from "@/features/admissions/server/access.server";
import { EVENT_BANNER_ASPECT_RATIO } from "@/features/events/constants/event-banner.constants";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/shared/components/ui/accordion";
import { buttonVariants } from "@/shared/components/ui/button";
import { ScreenSkeleton } from "@/shared/components/ui/screen-skeleton";
import { trustedCloudinaryImage } from "@/shared/lib/cloudinary-image";

const path = "/cuenta/entradas";
export const metadata = { ...privatePage, title: "Mis entradas | Meevent" };

function ticketsByEvent(tickets: AccountTicket[]) {
    const events = new Map<number, AccountTicket[]>();
    for (const ticket of tickets) {
        const group = events.get(ticket.eventId);
        if (group) group.push(ticket);
        else events.set(ticket.eventId, [ticket]);
    }
    return [...events.values()];
}

export default async function TicketsPage({
    searchParams,
}: {
    searchParams: Promise<{ page?: string }>;
}) {
    const [session, params] = await Promise.all([requireJourneySession(path), searchParams]);
    const page = pageNumber(params.page);
    return (
        <>
            <header className="flex items-start gap-3 sm:gap-4">
                <span className="text-meevent-ink grid size-11 shrink-0 place-items-center rounded-lg bg-neutral-100 sm:size-13">
                    <Ticket className="size-5 sm:size-6" aria-hidden="true" />
                </span>
                <div>
                    <h1 className="text-3xl font-bold tracking-[-.045em] sm:text-4xl">
                        Mis entradas
                    </h1>
                    <p className="mt-1 text-sm leading-6 text-neutral-600 sm:text-base">
                        Aquí encuentras los códigos QR para ingresar a tus eventos.
                    </p>
                </div>
            </header>
            <Suspense
                key={page}
                fallback={<ScreenSkeleton label="Cargando tus entradas…" kind="list" />}
            >
                <TicketList token={session.accessToken} page={page} />
            </Suspense>
        </>
    );
}

async function TicketList({ token, page }: { token: string; page: number }) {
    const [tickets, reservations] = await Promise.all([
        loadJourney(path, () => admissionsApi.tickets(token, page)),
        page === 0 ? readPendingReservations(token).catch(() => null) : Promise.resolve([]),
    ]);

    return (
        <>
            <div className="space-y-5 sm:space-y-6">
                {page === 0 && <PendingReservations reservations={reservations} />}
                {!tickets.content.length && (
                    <JourneyEmpty
                        title={
                            page === 0
                                ? reservations?.length
                                    ? "Tus entradas estarán disponibles al confirmar el pago"
                                    : "Aún no tienes entradas"
                                : "No hay entradas en esta página"
                        }
                        action={
                            page === 0 &&
                            !reservations?.length && (
                                <Link
                                    href="/"
                                    className={buttonVariants({
                                        className: "bg-meevent-ink hover:bg-meevent-ink/90 h-10",
                                    })}
                                >
                                    Explorar eventos
                                </Link>
                            )
                        }
                    >
                        {page === 0 && !reservations?.length && (
                            <p>
                                Si compraste como invitado, inicia sesión con el mismo correo
                                verificado que usaste para comprar.
                            </p>
                        )}
                    </JourneyEmpty>
                )}
                {ticketsByEvent(tickets.content).map(([event, ...rest]) => (
                    <TicketEvent key={event.eventId} event={event} tickets={[event, ...rest]} />
                ))}
                <Pagination
                    path={path}
                    current={tickets.page.number}
                    total={tickets.page.totalPages}
                    section="contenido-principal"
                />
            </div>
        </>
    );
}

function PendingReservations({
    reservations,
}: {
    reservations: Awaited<ReturnType<typeof readPendingReservations>> | null;
}) {
    if (!reservations)
        return (
            <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm">
                No pudimos consultar tus reservas pendientes. Vuelve a cargar la página.
            </p>
        );
    if (!reservations.length) return null;
    return (
        <section
            id="reservas-pendientes"
            className="space-y-3 rounded-lg border border-[#ebdfe3] bg-white p-4 sm:p-5"
            aria-labelledby="reservas-pendientes-titulo"
        >
            <h2 id="reservas-pendientes-titulo" className="text-lg font-semibold">
                Reservas pendientes de pago
            </h2>
            <div className="divide-y">
                {reservations.map((reservation) => (
                    <div
                        key={reservation.orderNumber}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                        <div className="min-w-0 flex-1">
                            <p className="font-semibold wrap-anywhere">{reservation.title}</p>
                            <p className="text-xs text-neutral-600">
                                {reservation.orderNumber} · Hasta{" "}
                                {displayDate(reservation.expiresAt)}
                            </p>
                        </div>
                        <span className="text-meevent-ink font-semibold">
                            {soles(reservation.totalCents)}
                        </span>
                        <Link
                            href={`/pago/${reservation.orderNumber}`}
                            className={buttonVariants({
                                className: "bg-meevent-ink hover:bg-meevent-ink/90",
                            })}
                        >
                            Continuar compra <ArrowUpRight className="size-4" />
                        </Link>
                    </div>
                ))}
            </div>
        </section>
    );
}

function TicketEvent({ event, tickets }: { event: AccountTicket; tickets: AccountTicket[] }) {
    const headingId = `evento-${event.eventId}`;
    const banner = trustedCloudinaryImage(event.eventBannerUrl ?? null);
    const orders = new Map<string, AccountTicket[]>();
    for (const ticket of tickets) {
        const entries = orders.get(ticket.orderNumber);
        if (entries) entries.push(ticket);
        else orders.set(ticket.orderNumber, [ticket]);
    }

    return (
        <section
            aria-labelledby={headingId}
            className="overflow-hidden rounded-lg border border-neutral-200 bg-white"
        >
            <header className="grid bg-neutral-50 sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-center sm:gap-4 sm:p-3 lg:grid-cols-[12rem_minmax(0,1fr)]">
                <div
                    className="relative grid w-full place-items-center overflow-hidden bg-neutral-100 sm:rounded-md"
                    style={{ aspectRatio: EVENT_BANNER_ASPECT_RATIO }}
                >
                    {banner ? (
                        <Image
                            src={banner}
                            fill
                            sizes="(min-width: 1024px) 192px, (min-width: 640px) 160px, calc(100vw - 2rem)"
                            alt=""
                            className="object-cover"
                        />
                    ) : (
                        <Ticket className="text-meevent-ink size-8" aria-hidden="true" />
                    )}
                </div>
                <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3 sm:px-0">
                    <div className="min-w-0 space-y-1.5 text-sm text-neutral-700">
                        <h2
                            id={headingId}
                            className="text-lg font-semibold tracking-tight wrap-anywhere text-[#291820] sm:text-xl"
                        >
                            {event.eventTitle}
                        </h2>
                        <time className="flex items-start gap-2" dateTime={event.startsAt}>
                            <CalendarDays
                                className="text-meevent-ink mt-0.5 size-4 shrink-0"
                                aria-hidden="true"
                            />
                            {displayDate(event.startsAt, event.timezone)}
                        </time>
                        {event.venueName && (
                            <p className="flex items-start gap-2 wrap-anywhere">
                                <MapPin
                                    className="text-meevent-ink mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                {event.venueName}
                            </p>
                        )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <Link
                            className={`${linkStyle} inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold`}
                            href={`/eventos/${encodeURIComponent(event.eventSlug)}`}
                        >
                            Ver evento <ArrowUpRight className="size-4" aria-hidden="true" />
                        </Link>
                        <TicketPurchaseHelp orders={[...orders.keys()]} />
                    </div>
                </div>
            </header>
            <Accordion type="single" collapsible>
                <AccordionItem value="entradas" className="border-t border-neutral-200">
                    <AccordionTrigger className="text-meevent-ink group items-center rounded-none px-4 py-3.5 font-semibold hover:bg-neutral-50 hover:no-underline focus-visible:ring-inset sm:px-5">
                        <span className="inline-flex items-center gap-2">
                            <Ticket className="size-4 shrink-0" aria-hidden="true" />
                            <span className="group-data-[state=open]:hidden">Ver entradas</span>
                            <span className="hidden group-data-[state=open]:inline">
                                Ocultar entradas
                            </span>
                            <span className="sr-only">de {event.eventTitle}</span>
                        </span>
                    </AccordionTrigger>
                    <AccordionContent className="divide-y divide-neutral-200 border-t border-neutral-200 pb-0">
                        {[...orders].map(([orderNumber, entries]) => (
                            <div key={orderNumber} className="px-4 py-2 sm:px-5">
                                <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-1 py-1 text-xs">
                                    <p className="font-medium wrap-anywhere text-neutral-700">
                                        Pedido {orderNumber}
                                    </p>
                                    <Link
                                        className={linkStyle + " inline-flex items-center gap-1.5"}
                                        href={ticketRefundHref(orderNumber)}
                                        aria-label={
                                            "Ayuda y devoluciones del pedido " + orderNumber
                                        }
                                    >
                                        Ayuda y devoluciones
                                        <ArrowUpRight
                                            className="size-3 shrink-0"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </div>
                                <ul className="divide-y divide-neutral-100 border-t border-neutral-100">
                                    {entries.map((ticket) => (
                                        <TicketRow key={ticket.id} ticket={ticket} />
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </section>
    );
}

function TicketRow({ ticket }: { ticket: AccountTicket }) {
    return (
        <li className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
            <div className="grid min-w-0 gap-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,10rem)] sm:items-center sm:gap-x-3">
                <p className="text-sm leading-snug font-semibold wrap-anywhere">
                    {ticket.ticketTypeName}
                </p>
                <div>
                    <JourneyStatus
                        tone={
                            ticket.qrCode
                                ? "success"
                                : ticket.status === "CANCELLED"
                                  ? "danger"
                                  : "neutral"
                        }
                    >
                        {ticket.qrCode || ticket.status !== "VALID"
                            ? ticketLabels[ticket.status]
                            : "QR no disponible"}
                    </JourneyStatus>
                    {ticket.usedAt && (
                        <p className="text-xs text-neutral-600">
                            Ingreso: {displayDate(ticket.usedAt, ticket.timezone)}
                        </p>
                    )}
                </div>
            </div>
            {ticket.qrCode && (
                <TicketQRDialog
                    code={ticket.qrCode}
                    eventTitle={ticket.eventTitle}
                    date={displayDate(ticket.startsAt, ticket.timezone)}
                    ticketType={ticket.ticketTypeName}
                />
            )}
        </li>
    );
}
