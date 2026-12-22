"use client";

import Link from "next/link";
import { ArrowRight, ChevronUp, Minus, Plus, ShoppingBag, Ticket } from "lucide-react";
import { useRef, useState } from "react";
import type { z } from "zod";
import { displayDate, soles } from "@/features/admissions/lib/view";
import { AttendeeLoginDialog } from "@/features/auth/components/attendee-login-dialog";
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

function EventTicketQuantity({
    name,
    limit,
    value,
    disabled,
    onChange,
}: {
    name: string;
    limit: number;
    value: number;
    disabled: boolean;
    onChange(value: number): void;
}) {
    const addButton = useRef<HTMLButtonElement>(null);
    const selected = value > 0;
    const atLimit = value >= limit;

    return (
        <div className={cn("flex shrink-0 items-center rounded-full", selected && "bg-rose-50")}>
            <div
                inert={!selected}
                aria-hidden={!selected}
                className={cn(
                    "flex shrink-0 items-center overflow-hidden motion-safe:transition-[width,opacity] motion-safe:duration-200",
                    selected ? "w-[4.5rem] opacity-100" : "w-0 opacity-0"
                )}
            >
                <Button
                    variant="ghost"
                    className="text-meevent-ink size-10 shrink-0 rounded-full p-0 hover:bg-rose-100 focus-visible:ring-inset"
                    aria-label={`Quitar una entrada ${name}`}
                    disabled={disabled || !selected}
                    onClick={() => {
                        if (value === 1) addButton.current?.focus();
                        onChange(value - 1);
                    }}
                >
                    <Minus className="size-4" aria-hidden="true" />
                </Button>
                <output
                    className="w-8 shrink-0 text-center text-sm font-semibold tabular-nums"
                    aria-label={`Cantidad ${name}`}
                >
                    {value}
                </output>
            </div>
            <Button
                ref={addButton}
                variant="ghost"
                className={cn(
                    "text-meevent-ink size-10 shrink-0 rounded-full p-0 hover:bg-rose-100 aria-disabled:opacity-50",
                    !selected && "bg-rose-50"
                )}
                disabled={disabled}
                aria-disabled={atLimit || undefined}
                aria-label={`Añadir una entrada ${name}`}
                onClick={() => {
                    if (!atLimit) onChange(value + 1);
                }}
            >
                <Plus className="size-4" aria-hidden="true" />
            </Button>
        </div>
    );
}

export function EventTicketCart({
    tickets,
    enabled,
    paidEnabled,
    unavailable,
    registrationHref,
    authenticated,
    preview,
}: {
    tickets: TicketType[];
    enabled: boolean;
    paidEnabled: boolean;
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
                className="min-w-0 rounded-lg border border-[#e9dce2] bg-white px-4 group-data-[section=info]/event-page:hidden lg:sticky lg:top-20 lg:flex! lg:max-h-[calc(100dvh-11rem)] lg:flex-col"
            >
                <div className="flex shrink-0 items-center gap-3 border-b border-[#e9dce2] py-3">
                    <div className="flex items-center gap-2.5">
                        <span className="text-meevent-ink grid size-8 place-items-center rounded-full bg-rose-100/70">
                            <Ticket className="size-4" aria-hidden="true" />
                        </span>
                        <h2
                            id="entradas"
                            className="scroll-mt-32 text-lg font-bold text-[#291820] lg:scroll-mt-20"
                        >
                            Entradas
                        </h2>
                    </div>
                </div>
                <div className="min-h-0 space-y-2 lg:overflow-y-auto lg:overscroll-contain">
                    {!enabled && (
                        <p className="rounded-md bg-neutral-100 px-3 py-2 text-sm text-neutral-700">
                            {unavailable}
                        </p>
                    )}
                    <ul className="divide-y divide-[#eee4e8]">
                        {tickets.map((ticket) => {
                            const paused =
                                !paidEnabled &&
                                ticket.priceCents > 0 &&
                                ticket.salesStatus === "ON_SALE";
                            const selectable =
                                enabled && !paused && ticket.salesStatus === "ON_SALE";
                            const status = paused ? "Venta pausada" : states[ticket.salesStatus];
                            const quantity = quantities[ticket.id] ?? 0;
                            const stock =
                                ticket.quantityTotal === undefined ||
                                ticket.quantitySold === undefined
                                    ? Infinity
                                    : Math.max(0, ticket.quantityTotal - ticket.quantitySold);
                            const limit = Math.min(
                                ticket.maxPerOrder || orderTicketLimit,
                                stock,
                                orderTicketLimit - count + quantity
                            );
                            return (
                                <li
                                    key={ticket.id}
                                    className="flex min-w-0 items-center justify-between gap-2 py-2.5 pr-1 sm:gap-3"
                                >
                                    <div className="min-w-0 space-y-0.5">
                                        <p className="text-sm font-semibold wrap-anywhere text-[#291820]">
                                            {ticket.name}
                                        </p>
                                        <p className="text-sm font-medium text-neutral-700 tabular-nums">
                                            {ticket.priceCents
                                                ? soles(ticket.priceCents)
                                                : "Gratis"}
                                        </p>
                                        {ticket.description && (
                                            <p className="text-xs leading-5 wrap-anywhere text-neutral-600">
                                                {ticket.description}
                                            </p>
                                        )}
                                        {selectable &&
                                            quantity > 0 &&
                                            quantity >=
                                                Math.min(stock, ticket.maxPerOrder || Infinity) && (
                                                <p
                                                    role="status"
                                                    className="animate-in fade-in slide-in-from-top-1 text-xs text-amber-800"
                                                >
                                                    {stock <= quantity
                                                        ? "No quedan más entradas de este tipo."
                                                        : "Alcanzaste el máximo por persona de este tipo."}
                                                </p>
                                            )}
                                        {status && (
                                            <p className="text-xs font-medium text-neutral-600">
                                                {status}
                                            </p>
                                        )}
                                        {!selectable &&
                                            ticket.salesStatus === "NOT_STARTED" &&
                                            ticket.effectiveSalesStartAt && (
                                                <p className="text-xs text-neutral-600">
                                                    {displayDate(ticket.effectiveSalesStartAt)}
                                                </p>
                                            )}
                                    </div>
                                    {selectable && (
                                        <EventTicketQuantity
                                            name={ticket.name}
                                            limit={limit}
                                            value={quantity}
                                            disabled={preview}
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
                                </li>
                            );
                        })}
                    </ul>
                    {count >= orderTicketLimit && (
                        <p
                            role="status"
                            className="animate-in fade-in slide-in-from-top-1 rounded-md bg-amber-50 p-3 text-xs text-amber-900"
                        >
                            Alcanzaste el máximo de 10 entradas por compra.
                        </p>
                    )}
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
