import { ArrowUpRight, CalendarClock, ChevronRight, Wallet } from "lucide-react";
import Link from "next/link";
import { JourneyError, JourneyStatus } from "@/features/admissions/components/journey-ui";
import { displayDate, soles } from "@/features/admissions/lib/view";
import type { OrganizerEventPayout } from "@/features/organizer/server/results-api.server";
import { buttonVariants } from "@/shared/components/ui/button";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/shared/components/ui/sheet";
import { ResultAmount } from "./event-result-motion";

const statuses: Record<string, string> = {
    AWAITING_EVENT_END: "En espera del fin del evento",
    AWAITING_PAYOUT_WINDOW: "En espera de la fecha mínima",
    REFUNDS_PENDING: "Devoluciones pendientes",
    PROCESSING_FEES_PENDING: "Cargos de Izipay pendientes de confirmar",
    BANK_ACCOUNT_REQUIRED: "Falta configurar una cuenta bancaria",
    NO_WEB_PROCEEDS: "Sin saldo web por transferir",
    EVENT_UNAVAILABLE: "Evento fuera del proceso de abono",
    TRANSFER_RECORDED: "Transferencia registrada",
    PENDING_TRANSFER: "Pendiente de transferencia por Meevent",
};

export function organizerPayoutStatusLabel(status: string) {
    return statuses[status] ?? "Estado por confirmar";
}

const percentage = new Intl.NumberFormat("es-PE", {
    style: "percent",
    maximumFractionDigits: 2,
});

export function EventPayoutSummary({
    eventId,
    payout,
}: {
    eventId: number;
    payout: OrganizerEventPayout | null;
}) {
    const transferred = payout?.status === "TRANSFER_RECORDED";
    const transferDate = transferred ? payout.transferredAt : payout?.earliestTransferAt;
    const estimated = Boolean(payout?.unreconciledWebOrders || payout?.estimatedIzipayFeeCents);
    const izipayFee = payout ? payout.confirmedIzipayFeeCents + payout.estimatedIzipayFeeCents : 0;
    const refundsApplied = payout
        ? payout.grossTicketSalesCents - payout.retainedTicketSalesCents
        : 0;
    const otherConfirmedRefunds = payout ? payout.confirmedRefundsCents - refundsApplied : 0;
    const izipayShare =
        payout && payout.retainedTicketSalesCents > 0
            ? percentage.format(izipayFee / payout.retainedTicketSalesCents)
            : null;

    return (
        <section
            id="abono-web"
            aria-labelledby="event-payout-heading"
            className="flex min-w-0 scroll-mt-20 flex-col rounded-lg border border-neutral-200 bg-white p-4 sm:p-5"
        >
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <div className="flex items-center gap-3">
                    <span className="text-meevent-ink grid size-8 shrink-0 place-items-center rounded-md bg-rose-50">
                        <Wallet className="size-4" aria-hidden="true" />
                    </span>
                    <h3
                        id="event-payout-heading"
                        className="text-lg font-semibold tracking-tight text-neutral-900"
                    >
                        Abono web
                    </h3>
                </div>
                {payout && (
                    <JourneyStatus tone={transferred ? "success" : "brand"}>
                        {payout.status === "BANK_ACCOUNT_REQUIRED"
                            ? "Abono pendiente"
                            : organizerPayoutStatusLabel(payout.status)}
                    </JourneyStatus>
                )}
            </div>

            {payout ? (
                <>
                    <div className="mt-3">
                        <p className="text-3xl leading-tight font-semibold tracking-tight wrap-anywhere tabular-nums sm:text-4xl">
                            <ResultAmount>
                                {soles(payout.transferredCents ?? payout.estimatedWebNetCents)}
                            </ResultAmount>
                        </p>
                        <p className="mt-1 text-xs text-neutral-600">
                            {transferred
                                ? "Monto transferido"
                                : estimated
                                  ? "Neto web estimado"
                                  : "Neto web calculado"}
                        </p>
                    </div>

                    <div className="mt-auto pt-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 pt-3">
                            {transferDate && (
                                <p className="flex items-start gap-2 text-xs text-neutral-700">
                                    <CalendarClock
                                        className="mt-0.5 size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                    <span>
                                        {transferred ? "Transferido el" : "Fecha mínima de abono"}{" "}
                                        {displayDate(transferDate)}
                                    </span>
                                </p>
                            )}
                            <Sheet>
                                <SheetTrigger
                                    className={buttonVariants({
                                        variant: "outline",
                                        size: "sm",
                                        className: "ml-auto",
                                    })}
                                >
                                    Desglose del abono
                                    <ChevronRight className="size-4" aria-hidden="true" />
                                </SheetTrigger>
                                <SheetContent className="w-full gap-0 bg-white sm:max-w-lg">
                                    <SheetHeader className="border-b border-neutral-200 p-5 pr-12 sm:p-6 sm:pr-12">
                                        <SheetTitle className="text-lg">
                                            Desglose del abono
                                        </SheetTitle>
                                        <SheetDescription>
                                            Ventas web, devoluciones y comisiones de este evento.
                                        </SheetDescription>
                                    </SheetHeader>
                                    <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3 sm:px-6">
                                        <dl className="divide-y divide-neutral-100 text-sm">
                                            <div className="flex items-baseline justify-between gap-3 py-2.5">
                                                <dt className="text-neutral-600">
                                                    Ventas web brutas
                                                </dt>
                                                <dd className="shrink-0 font-medium tabular-nums">
                                                    {soles(payout.grossTicketSalesCents)}
                                                </dd>
                                            </div>
                                            <div className="flex items-start justify-between gap-3 py-2.5">
                                                <dt className="text-neutral-600">
                                                    Devoluciones confirmadas
                                                    <Link
                                                        href={`/organizador/eventos/${eventId}/pedidos?status=REFUNDED#lista-de-pedidos`}
                                                        className="text-meevent-ink mt-1 flex w-fit items-center gap-1 rounded-sm text-xs font-medium underline-offset-4 hover:underline focus-visible:underline"
                                                    >
                                                        Ver pedidos devueltos
                                                        <ArrowUpRight
                                                            className="size-3"
                                                            aria-hidden="true"
                                                        />
                                                    </Link>
                                                    {otherConfirmedRefunds > 0 && (
                                                        <span className="mt-1 block text-xs">
                                                            {soles(otherConfirmedRefunds)}{" "}
                                                            confirmados fuera de este subtotal.
                                                        </span>
                                                    )}
                                                </dt>
                                                <dd className="shrink-0 font-medium tabular-nums">
                                                    −{soles(refundsApplied)}
                                                </dd>
                                            </div>
                                            <div className="flex items-baseline justify-between gap-3 py-2.5 font-semibold text-neutral-900">
                                                <dt>Ventas tras devoluciones</dt>
                                                <dd className="shrink-0 tabular-nums">
                                                    {soles(payout.retainedTicketSalesCents)}
                                                </dd>
                                            </div>
                                            <div className="flex items-baseline justify-between gap-3 py-2.5">
                                                <dt className="flex flex-wrap items-center gap-x-2 gap-y-1 text-neutral-700">
                                                    Comisión Meevent
                                                    <span className="text-meevent-ink rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold">
                                                        5 %
                                                    </span>
                                                </dt>
                                                <dd className="shrink-0 font-medium tabular-nums">
                                                    {soles(0 - payout.meeventFeeCents)}
                                                </dd>
                                            </div>
                                            <div className="flex items-start justify-between gap-3 py-2.5">
                                                <dt>
                                                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-neutral-700">
                                                        Procesamiento Izipay
                                                        {izipayShare && (
                                                            <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-800">
                                                                {izipayShare} del saldo
                                                            </span>
                                                        )}
                                                    </span>
                                                    {estimated && (
                                                        <span className="mt-1 block text-xs leading-5 text-neutral-600">
                                                            {payout.confirmedIzipayFeeCents > 0 &&
                                                                `${soles(payout.confirmedIzipayFeeCents)} confirmados · `}
                                                            {soles(payout.estimatedIzipayFeeCents)}{" "}
                                                            estimados
                                                            {payout.unreconciledWebOrders > 0 &&
                                                                ` · ${payout.unreconciledWebOrders} ${payout.unreconciledWebOrders === 1 ? "orden pendiente" : "órdenes pendientes"}`}
                                                        </span>
                                                    )}
                                                </dt>
                                                <dd className="shrink-0 font-medium tabular-nums">
                                                    {soles(0 - izipayFee)}
                                                </dd>
                                            </div>
                                        </dl>
                                        {!transferred &&
                                            payout.notice &&
                                            payout.status !== "BANK_ACCOUNT_REQUIRED" && (
                                                <p className="border-t border-neutral-100 px-3 py-3 text-xs leading-5 text-neutral-600">
                                                    {payout.notice}
                                                </p>
                                            )}
                                    </div>
                                </SheetContent>
                            </Sheet>
                        </div>
                    </div>
                    {transferred && payout.bankReference && (
                        <p className="text-sm text-neutral-600">
                            Referencia de transferencia {payout.bankReference}
                        </p>
                    )}
                </>
            ) : (
                <div className="mt-3">
                    <JourneyError />
                </div>
            )}
        </section>
    );
}
