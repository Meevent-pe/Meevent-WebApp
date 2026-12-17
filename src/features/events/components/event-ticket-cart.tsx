"use client";

import Link from "next/link";
import { ArrowRight, ChevronUp, ShoppingBag, Ticket } from "lucide-react";
import { useState } from "react";
import type { z } from "zod";
import { displayDate, soles } from "@/features/admissions/lib/view";
import { AttendeeLoginDialog } from "@/features/auth/components/attendee-login-dialog";
import { TicketQuantity } from "@/features/checkout/registration-form";
import { orderTicketLimit } from "@/features/checkout/ticket-selection";
import type { publicEventSchema } from "@/features/events/schemas/public-event.schemas";
import { Button, buttonVariants } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

type TicketType = z.infer<typeof publicEventSchema>["ticketTypes"][number];
const states: Record<string, string> = {
    SOLD_OUT: "Agotada",
    NOT_STARTED: "Venta próxima",
    SALES_ENDED: "Venta cerrada",
};
const purchaseButton =
    "bg-meevent-ink hover:bg-meevent-ink/90 text-white h-12 shrink-0 px-3 sm:h-13 sm:px-6";

export function EventTicketCart({
    tickets,
    enabled,
    paidEnabled,
    price,
    unavailable,
    registrationHref,
    authenticated,
    preview,
}: {
    tickets: TicketType[];
    enabled: boolean;
    paidEnabled: boolean;
    price: string | null;
    unavailable: string;
    registrationHref: string;
    authenticated: boolean;
    preview: boolean;
}) {
    const [quantities, setQuantities] = useState<Record<number, number>>({});
    const [summaryOpen, setSummaryOpen] = useState(false);
    const selections = tickets.flatMap((ticket) => {
        const quantity = quantities[ticket.id] ?? 0;
        return quantity &&
            enabled &&
            ticket.salesStatus === "ON_SALE" &&
            (paidEnabled || ticket.priceCents === 0)
            ? [{ ticket, quantity }]
            : [];
    });
    const count = selections.reduce((sum, item) => sum + item.quantity, 0);
    const summaryVisible = summaryOpen && count > 0;
    const total = selections.reduce(
        (sum, { ticket, quantity }) => sum + ticket.priceCents * quantity,
        0
    );
    const totalLabel = total ? soles(total) : "Gratis";
    const query = new URLSearchParams({
        entradas: selections.map(({ ticket, quantity }) => ticket.id + ":" + quantity).join(","),
    });
    const href = registrationHref + "?" + query;

    return (
        <>
            <aside
                aria-labelledby="entradas"
                className="min-w-0 rounded-xl border border-[#e9dce2] bg-white shadow-[0_10px_30px_#43223109] lg:sticky lg:top-20"
            >
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-xl border-b border-[#f1e5ea] bg-[#fdf5f7] p-4 sm:p-5">
                    <div className="flex items-center gap-2.5">
                        <span className="text-meevent-ink grid size-9 place-items-center rounded-lg bg-rose-100/70">
                            <Ticket className="size-4" aria-hidden="true" />
                        </span>
                        <h2
                            id="entradas"
                            className="scroll-mt-32 text-lg font-bold text-[#291820] lg:scroll-mt-20"
                        >
                            Entradas
                        </h2>
                    </div>
                    {price && <p className="text-meevent-ink font-bold tabular-nums">{price}</p>}
                </div>
                <div className="space-y-3 p-4 sm:p-5">
                    {!enabled && (
                        <p className="rounded-md bg-neutral-100 px-3 py-2 text-sm text-neutral-700">
                            {unavailable}
                        </p>
                    )}
                    <ul className="divide-y divide-neutral-100">
                        {tickets.map((ticket) => {
                            const paused =
                                !paidEnabled &&
                                ticket.priceCents > 0 &&
                                ticket.salesStatus === "ON_SALE";
                            const selectable =
                                enabled && !paused && ticket.salesStatus === "ON_SALE";
                            const status = paused ? "Venta pausada" : states[ticket.salesStatus];
                            const quantity = quantities[ticket.id] ?? 0;
                            const limit = Math.min(
                                ticket.maxPerOrder ?? orderTicketLimit,
                                orderTicketLimit - count + quantity
                            );
                            return (
                                <li key={ticket.id} className="space-y-2 py-3 first:pt-0 last:pb-0">
                                    <p className="text-sm font-semibold wrap-anywhere text-[#291820]">
                                        {ticket.name}
                                    </p>
                                    {ticket.description && (
                                        <p className="text-sm leading-5 wrap-anywhere text-neutral-600">
                                            {ticket.description}
                                        </p>
                                    )}
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="text-sm font-semibold tabular-nums">
                                            {ticket.priceCents
                                                ? soles(ticket.priceCents)
                                                : "Gratis"}
                                        </span>
                                        {selectable && (
                                            <TicketQuantity
                                                name={ticket.name}
                                                limit={limit}
                                                value={quantity}
                                                unavailable={preview}
                                                onChange={(next) => {
                                                    setQuantities((previous) => ({
                                                        ...previous,
                                                        [ticket.id]: next,
                                                    }));
                                                    if (count - quantity + next === 0) {
                                                        setSummaryOpen(false);
                                                    }
                                                }}
                                            />
                                        )}
                                        {status && (
                                            <span className="rounded bg-neutral-100 px-2 py-1 text-xs text-neutral-700">
                                                {status}
                                            </span>
                                        )}
                                    </div>
                                    {!selectable &&
                                        ticket.salesStatus === "NOT_STARTED" &&
                                        ticket.effectiveSalesStartAt && (
                                            <p className="text-xs text-neutral-600">
                                                {displayDate(ticket.effectiveSalesStartAt)}
                                            </p>
                                        )}
                                </li>
                            );
                        })}
                    </ul>
                </div>
            </aside>

            {enabled && !preview && (
                <div
                    data-event-cart
                    className="fixed inset-x-0 bottom-0 z-30 border-t border-rose-100 bg-white shadow-[0_-8px_32px_#28142116]"
                >
                    <div className="relative mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
                        <div
                            aria-hidden={!summaryVisible}
                            inert={!summaryVisible}
                            className={cn(
                                "pointer-events-none absolute inset-x-3 bottom-full grid motion-safe:transition-[grid-template-rows,opacity,translate] motion-safe:duration-250 motion-safe:ease-out sm:right-6 sm:left-auto sm:w-[26rem] lg:right-8",
                                summaryVisible
                                    ? "translate-y-0 grid-rows-[1fr] opacity-100"
                                    : "translate-y-2 grid-rows-[0fr] opacity-0"
                            )}
                        >
                            <div className="min-h-0 overflow-hidden">
                                <section
                                    id="resumen-de-entradas"
                                    aria-labelledby="titulo-resumen-de-entradas"
                                    className={cn(
                                        "mb-2 grid max-h-[55dvh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden rounded-xl border border-[#e9dce2] bg-white",
                                        summaryVisible && "pointer-events-auto"
                                    )}
                                >
                                    <h2
                                        id="titulo-resumen-de-entradas"
                                        className="flex items-center gap-2 border-b border-rose-100 bg-[#fdf5f7] px-4 py-3.5 text-sm font-bold text-[#291820] sm:px-5"
                                    >
                                        <Ticket
                                            className="text-meevent-ink size-4"
                                            aria-hidden="true"
                                        />
                                        Resumen de entradas
                                    </h2>
                                    <ul className="divide-y divide-neutral-100 overflow-y-auto overscroll-contain px-4 text-sm sm:px-5">
                                        {selections.map(({ ticket, quantity }) => (
                                            <li
                                                key={ticket.id}
                                                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2.5 py-3"
                                            >
                                                <span className="text-meevent-ink min-w-8 rounded-md bg-rose-50 px-1.5 py-0.5 text-center text-xs leading-5 font-semibold tabular-nums">
                                                    {quantity} ×
                                                </span>
                                                <div className="min-w-0">
                                                    <p className="font-medium wrap-anywhere text-[#291820]">
                                                        {ticket.name}
                                                    </p>
                                                    {quantity > 1 && ticket.priceCents > 0 && (
                                                        <p className="mt-0.5 text-xs text-neutral-600">
                                                            {soles(ticket.priceCents)} por entrada
                                                        </p>
                                                    )}
                                                </div>
                                                <span className="font-semibold whitespace-nowrap tabular-nums">
                                                    {ticket.priceCents
                                                        ? soles(ticket.priceCents * quantity)
                                                        : "Gratis"}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                    <div className="flex items-center justify-between gap-3 border-t border-rose-100 px-4 py-3.5 text-sm font-semibold sm:px-5">
                                        <span>Total</span>
                                        <span className="text-meevent-ink text-base tabular-nums">
                                            {totalLabel}
                                        </span>
                                    </div>
                                </section>
                            </div>
                        </div>
                        <div className="flex min-h-20 flex-wrap items-center justify-between gap-x-2 gap-y-2 pt-3 pb-[max(.75rem,env(safe-area-inset-bottom))] sm:min-h-22 sm:gap-x-4">
                            <div aria-live="polite" className="flex min-w-0 items-center gap-2.5">
                                <span className="text-meevent-ink hidden size-10 shrink-0 place-items-center rounded-lg bg-rose-50 min-[400px]:grid">
                                    <ShoppingBag className="size-5" aria-hidden="true" />
                                </span>
                                <div>
                                    <p className="text-xs text-neutral-600">
                                        {count
                                            ? count + (count === 1 ? " entrada" : " entradas")
                                            : "Tu selección"}
                                    </p>
                                    <p className="text-base font-bold whitespace-nowrap tabular-nums sm:text-lg">
                                        {count ? totalLabel : "Sin entradas"}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-1.5 sm:gap-3">
                                {count > 0 ? (
                                    <>
                                        <Button
                                            variant="outline"
                                            className="h-12 gap-1 px-2.5 sm:h-13 sm:gap-2 sm:px-4"
                                            aria-expanded={summaryVisible}
                                            aria-controls="resumen-de-entradas"
                                            aria-label={
                                                summaryVisible ? "Ocultar resumen" : "Ver resumen"
                                            }
                                            onClick={() => setSummaryOpen((open) => !open)}
                                        >
                                            <span className="hidden sm:inline">
                                                {summaryVisible ? "Ocultar" : "Ver"}
                                            </span>
                                            Resumen{" "}
                                            <ChevronUp
                                                className={cn(
                                                    "size-4 motion-safe:transition-transform",
                                                    summaryVisible && "rotate-180"
                                                )}
                                                aria-hidden="true"
                                            />
                                        </Button>
                                        {authenticated ? (
                                            <Link
                                                href={href}
                                                className={cn(buttonVariants(), purchaseButton)}
                                            >
                                                Reservar{" "}
                                                <ArrowRight className="size-4" aria-hidden="true" />
                                            </Link>
                                        ) : (
                                            <AttendeeLoginDialog
                                                redirectTo={href}
                                                guest
                                                trigger={
                                                    <Button className={purchaseButton}>
                                                        Reservar{" "}
                                                        <ArrowRight
                                                            className="size-4"
                                                            aria-hidden="true"
                                                        />
                                                    </Button>
                                                }
                                            />
                                        )}
                                    </>
                                ) : (
                                    <a
                                        href="#entradas"
                                        className={cn(buttonVariants(), purchaseButton)}
                                    >
                                        Elegir entradas
                                    </a>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
