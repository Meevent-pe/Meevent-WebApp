"use client";

import { ArrowUpRight, ChevronRight, ClipboardList, Ticket, Undo2, UserRound } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import { displayDate, soles } from "@/features/admissions/lib/view";
import { JourneyStatus } from "@/features/admissions/components/journey-ui";
import {
    OrderDeliveryActions,
    useOrderResend,
} from "@/features/admissions/components/event-row-actions";
import {
    readOrderAnswers,
    readOrderDetails,
} from "@/features/organizer/actions/order-details.actions";
import { Button } from "@/shared/components/ui/button";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/shared/components/ui/accordion";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/shared/components/ui/sheet";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";
import { AssistedTicketDelivery } from "./assisted-ticket-delivery";
import type { OrganizerRefund } from "@/features/admissions/contracts";

type Answers = Awaited<ReturnType<typeof readOrderAnswers>>;
type Tickets = Awaited<ReturnType<typeof readOrderDetails>>["tickets"];
type AssistedDetails = Awaited<ReturnType<typeof readOrderDetails>>["sale"];

function answerLabel(value: unknown) {
    if (value == null || value === "" || (Array.isArray(value) && !value.length))
        return "Sin respuesta";
    if (typeof value === "boolean") return value ? "Sí" : "No";
    if (Array.isArray(value)) return value.join(", ");
    return typeof value === "object" ? JSON.stringify(value) : String(value);
}

export function OrderDetailSheet({
    eventId,
    eventTitle,
    eventDate,
    eventLocation,
    order,
    status,
    initiallyOpen = false,
    saleId,
}: {
    eventId: number;
    eventTitle: string;
    eventDate?: string;
    eventLocation?: string;
    order: {
        orderNumber: string;
        status: string;
        createdAt: string;
        expiresAt?: string | null;
        totalCents: number;
        buyerFullName?: string | null;
        buyerEmail?: string | null;
        refunds?: OrganizerRefund[];
    };
    status: string;
    initiallyOpen?: boolean;
    saleId?: number;
}) {
    const [tickets, setTickets] = useState<Tickets>();
    const [answers, setAnswers] = useState<Answers>();
    const [sale, setSale] = useState<AssistedDetails>();
    const [loading, load] = useTransition();
    const [loadingAnswers, loadAnswers] = useTransition();
    const number = order.orderNumber;
    const resendState = useOrderResend(number);
    const assisted = order.status === "ASSISTED";
    const deliverable = sale ? sale.tickets.some((ticket) => ticket.downloadable) : assisted;
    const canResend = Boolean(order.buyerEmail) && (order.status === "PAID" || deliverable);
    const hasIssuedTickets = order.status === "PAID" || assisted || order.status === "REFUNDED";
    const expiresAt = ["PENDING", "PENDING_VERIFICATION"].includes(order.status)
        ? order.expiresAt
        : null;
    const doorHref = `/organizador/eventos/${eventId}/ingreso?${new URLSearchParams({ search: number })}#lista-de-puerta`;

    const totalCents = order.totalCents;
    const refunds = order.refunds ?? [];
    const loadDetails = useCallback(() => {
        if (!hasIssuedTickets) return;
        load(async () => {
            const details = await readOrderDetails(
                eventId,
                number,
                assisted ? { totalCents, saleId } : undefined
            ).catch(() => ({
                tickets: null,
                answers: null,
                sale: null,
            }));
            setTickets(details.tickets);
            setAnswers(details.answers);
            setSale(details.sale);
        });
    }, [assisted, eventId, hasIssuedTickets, number, saleId, totalCents]);

    useEffect(() => {
        if (initiallyOpen) loadDetails();
    }, [initiallyOpen, loadDetails]);

    function openDetails(open: boolean) {
        if (open && !loading) loadDetails();
        if (!open && initiallyOpen) {
            const url = new URL(window.location.href);
            url.searchParams.delete("pedido");
            url.searchParams.delete("venta");
            window.history.replaceState(null, "", url);
        }
    }

    function moreAnswers(page: number) {
        loadAnswers(async () => {
            setAnswers(await readOrderAnswers(eventId, number, page).catch(() => null));
        });
    }

    return (
        <Sheet defaultOpen={initiallyOpen} onOpenChange={openDetails}>
            <SheetTrigger asChild>
                <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Ver detalle del pedido ${number}`}
                    className="text-meevent-ink hover:text-meevent-ink whitespace-nowrap hover:bg-rose-50"
                >
                    Ver detalle <ChevronRight className="size-3.5" aria-hidden="true" />
                </Button>
            </SheetTrigger>
            <SheetContent className="w-full gap-0 bg-white sm:max-w-lg">
                <SheetHeader className="border-b border-neutral-200 py-5 pr-12 sm:px-6">
                    <SheetTitle className="text-xl tracking-tight">Detalle del pedido</SheetTitle>
                    <SheetDescription>
                        Referencia <span className="font-medium text-neutral-700">{number}</span>
                    </SheetDescription>
                </SheetHeader>
                <div className="min-h-0 flex-1 divide-y divide-neutral-200 overflow-y-auto overscroll-y-contain px-4 sm:px-6">
                    {refunds.length > 0 && (
                        <section
                            className="space-y-3 border-b border-neutral-200 py-5 sm:py-6"
                            aria-label="Devoluciones del pedido"
                        >
                            <h3 className="flex items-center gap-2 font-semibold">
                                <Undo2 className="text-meevent-ink size-4" aria-hidden="true" />
                                Devoluciones del pedido
                            </h3>
                            <dl className="grid grid-cols-2 gap-3 rounded-md bg-neutral-50 p-3">
                                <div>
                                    <dt className="text-xs text-neutral-600">Pendiente</dt>
                                    <dd className="font-semibold tabular-nums">
                                        {soles(
                                            refunds
                                                .filter((refund) => refund.status === "PENDING")
                                                .reduce(
                                                    (sum, refund) => sum + refund.amountCents,
                                                    0
                                                )
                                        )}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-neutral-600">Devuelto</dt>
                                    <dd className="font-semibold tabular-nums">
                                        {soles(
                                            refunds
                                                .filter((refund) => refund.status === "CONFIRMED")
                                                .reduce(
                                                    (sum, refund) => sum + refund.amountCents,
                                                    0
                                                )
                                        )}
                                    </dd>
                                </div>
                            </dl>
                            <ul className="divide-y divide-neutral-100">
                                {refunds.map((refund) => (
                                    <li
                                        key={refund.kind + refund.id}
                                        className="flex flex-wrap items-start justify-between gap-2 py-2"
                                    >
                                        <div className="min-w-0 space-y-1 text-sm">
                                            <p className="font-medium">
                                                {refund.kind === "TICKETS"
                                                    ? `${refund.ticketCount} ${refund.ticketCount === 1 ? "entrada" : "entradas"}`
                                                    : "Saldo del pedido"}{" "}
                                                · {soles(refund.amountCents)}
                                            </p>
                                            <p className="text-xs text-neutral-600">
                                                {displayDate(
                                                    refund.confirmedAt ?? refund.createdAt
                                                )}
                                            </p>
                                            {!!refund.ticketIds?.length && (
                                                <p className="text-xs wrap-anywhere text-neutral-600">
                                                    Entradas{" "}
                                                    {refund.ticketIds
                                                        .map((id) => "#" + id)
                                                        .join(", ")}
                                                </p>
                                            )}
                                        </div>
                                        <JourneyStatus
                                            tone={
                                                refund.status === "CONFIRMED"
                                                    ? "success"
                                                    : "warning"
                                            }
                                        >
                                            {refund.status === "CONFIRMED"
                                                ? refund.amountCents > 0
                                                    ? "Devuelta"
                                                    : "Confirmada"
                                                : "Pendiente"}
                                        </JourneyStatus>
                                    </li>
                                ))}
                            </ul>
                            <p className="text-xs leading-relaxed text-neutral-600">
                                Meevent gestiona el reembolso. Las entradas seleccionadas para
                                devolución quedan invalidadas.
                            </p>
                            {refunds.some((refund) => refund.status === "PENDING") && (
                                <a
                                    className="text-meevent-ink inline-flex text-sm font-medium hover:underline"
                                    href={`mailto:team@meevent.com.pe?subject=${encodeURIComponent("Consulta sobre devolución " + number)}`}
                                >
                                    Consultar con Meevent
                                </a>
                            )}
                        </section>
                    )}
                    <section className="space-y-4 py-5 sm:py-6">
                        <div className="flex items-start gap-3">
                            <span className="text-meevent-ink grid size-9 shrink-0 place-items-center rounded-lg bg-rose-50">
                                <UserRound className="size-4" aria-hidden="true" />
                            </span>
                            <div className="min-w-0 wrap-anywhere">
                                <h3 className="text-xs font-medium text-neutral-600">Comprador</h3>
                                <p className="font-semibold">
                                    {order.buyerFullName ||
                                        order.buyerEmail ||
                                        "Sin datos del comprador"}
                                </p>
                                {order.buyerFullName && order.buyerEmail && (
                                    <p className="text-sm text-neutral-600">{order.buyerEmail}</p>
                                )}
                            </div>
                        </div>
                        <dl className="grid grid-cols-2 items-start gap-4 rounded-lg border border-rose-100 bg-rose-50/45 p-4">
                            <div className="space-y-1">
                                <dt className="text-xs font-medium text-neutral-600">
                                    Total del pedido
                                </dt>
                                <dd className="font-semibold tabular-nums sm:text-lg">
                                    {soles(order.totalCents)}
                                </dd>
                            </div>
                            <div className="space-y-1">
                                <dt className="text-xs font-medium text-neutral-600">Estado</dt>
                                <dd>
                                    <JourneyStatus
                                        tone={
                                            order.status === "PAID"
                                                ? "success"
                                                : assisted
                                                  ? "brand"
                                                  : "neutral"
                                        }
                                    >
                                        {status}
                                    </JourneyStatus>
                                </dd>
                            </div>
                            <div className={cn("space-y-1", !expiresAt && "col-span-2")}>
                                <dt className="text-xs font-medium text-neutral-600">
                                    Fecha del pedido
                                </dt>
                                <dd className="text-sm">
                                    <time dateTime={order.createdAt}>
                                        {displayDate(order.createdAt)}
                                    </time>
                                </dd>
                            </div>
                            {expiresAt && (
                                <div className="space-y-1">
                                    <dt className="text-xs font-medium text-neutral-600">
                                        Reserva hasta
                                    </dt>
                                    <dd className="text-sm">
                                        <time dateTime={expiresAt}>{displayDate(expiresAt)}</time>
                                    </dd>
                                </div>
                            )}
                        </dl>
                    </section>
                    <section className="space-y-4 py-5 sm:py-6">
                        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                            <h3 className="flex items-center gap-2 font-semibold">
                                <Ticket className="text-meevent-ink size-4" aria-hidden="true" />
                                Entradas
                                {tickets?.complete && tickets.count > 0 && (
                                    <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-700 tabular-nums">
                                        {tickets.count}
                                    </span>
                                )}
                            </h3>
                            {hasIssuedTickets && (
                                <Link
                                    href={doorHref}
                                    prefetch={false}
                                    className="text-meevent-ink ml-auto inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md bg-rose-50 px-2.5 text-sm font-medium transition-colors hover:bg-rose-100 focus-visible:outline-2"
                                >
                                    Ver en lista de puerta
                                    <ArrowUpRight
                                        className="size-3.5 shrink-0"
                                        aria-hidden="true"
                                    />
                                </Link>
                            )}
                        </div>
                        {!hasIssuedTickets ? (
                            <p className="text-sm text-neutral-600">
                                Este pedido aún no tiene entradas emitidas.
                            </p>
                        ) : loading || tickets === undefined ? (
                            <Skeleton className="h-9 w-full" aria-label="Cargando entradas" />
                        ) : tickets === null ? (
                            <p className="text-sm text-neutral-600">
                                No pudimos cargar las entradas.
                            </p>
                        ) : tickets.groups.length ? (
                            <div className="overflow-hidden rounded-md border border-neutral-200">
                                <table className="w-full text-sm" aria-label="Entradas por tipo">
                                    <thead className="border-b border-neutral-200 bg-neutral-50 text-xs text-neutral-600">
                                        <tr>
                                            <th
                                                scope="col"
                                                className="px-3 py-2.5 text-left font-medium"
                                            >
                                                Tipo de entrada
                                            </th>
                                            <th
                                                scope="col"
                                                className="w-24 px-3 py-2.5 text-center font-medium"
                                            >
                                                Cantidad
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-neutral-100">
                                        {tickets.groups.map(([name, quantity]) => (
                                            <tr key={name}>
                                                <th
                                                    scope="row"
                                                    className="px-3 py-3 text-left font-medium wrap-anywhere"
                                                >
                                                    {name}
                                                </th>
                                                <td className="px-3 py-3 text-center tabular-nums">
                                                    {quantity}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : tickets.complete ? (
                            <p className="text-sm text-neutral-600">
                                No hay entradas en la lista de puerta para este pedido.
                            </p>
                        ) : null}
                        {tickets?.complete === false && (
                            <p className="text-sm text-neutral-600">
                                Se muestran las entradas de la primera página. Consulta el resto en
                                la lista de puerta.
                            </p>
                        )}
                        {assisted && (
                            <AssistedTicketDelivery
                                sale={sale}
                                eventId={eventId}
                                eventTitle={eventTitle}
                                eventDate={eventDate}
                                eventLocation={eventLocation}
                                ticketTypeName={
                                    sale?.ticketTypeName ??
                                    (tickets?.groups.length === 1
                                        ? tickets.groups[0][0]
                                        : undefined)
                                }
                                orderNumber={number}
                                buyerName={order.buyerFullName}
                            />
                        )}
                    </section>
                    {hasIssuedTickets && (
                        <section className="py-5 sm:py-6" aria-busy={loading || loadingAnswers}>
                            <Accordion
                                type="single"
                                collapsible
                                className="rounded-md border border-neutral-200"
                            >
                                <AccordionItem value="form-answers">
                                    <AccordionTrigger className="items-center gap-2 px-3 py-3 hover:bg-rose-50/60 hover:no-underline">
                                        <span className="flex items-center gap-2">
                                            <ClipboardList
                                                className="text-meevent-ink size-4 shrink-0"
                                                aria-hidden="true"
                                            />
                                            Respuestas del formulario
                                        </span>
                                    </AccordionTrigger>
                                    <AccordionContent className="border-t border-neutral-200 px-3 pt-3 pb-3">
                                        {loading || answers === undefined ? (
                                            <Skeleton
                                                className="h-12 w-full"
                                                aria-label="Cargando respuestas"
                                            />
                                        ) : answers === null ? (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                disabled={loadingAnswers}
                                                onClick={() => moreAnswers(0)}
                                            >
                                                {loadingAnswers
                                                    ? "Buscando…"
                                                    : "Reintentar carga de respuestas"}
                                            </Button>
                                        ) : answers.entry ? (
                                            <dl className="divide-y divide-neutral-200">
                                                {answers.entry.questions.map(({ key, label }) => (
                                                    <div
                                                        key={key}
                                                        className="space-y-1 py-2.5 first:pt-0 last:pb-0"
                                                    >
                                                        <dt className="font-semibold wrap-anywhere">
                                                            {label}
                                                        </dt>
                                                        <dd className="wrap-anywhere whitespace-pre-wrap text-neutral-700">
                                                            {answerLabel(
                                                                answers.entry?.answers[key]
                                                            )}
                                                        </dd>
                                                    </div>
                                                ))}
                                            </dl>
                                        ) : answers.nextPage != null ? (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                disabled={loadingAnswers}
                                                onClick={() => moreAnswers(answers.nextPage ?? 0)}
                                            >
                                                {loadingAnswers
                                                    ? "Buscando…"
                                                    : "Buscar en más respuestas"}
                                            </Button>
                                        ) : (
                                            <p className="text-sm text-neutral-600">
                                                Este pedido no tiene respuestas registradas.
                                            </p>
                                        )}
                                    </AccordionContent>
                                </AccordionItem>
                            </Accordion>
                        </section>
                    )}
                </div>
                {(deliverable || canResend) && (
                    <footer className="border-t border-rose-100 bg-rose-50/45 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
                        <OrderDeliveryActions
                            order={number}
                            downloadable={deliverable}
                            canResend={canResend}
                            resendState={resendState}
                        />
                    </footer>
                )}
            </SheetContent>
        </Sheet>
    );
}
