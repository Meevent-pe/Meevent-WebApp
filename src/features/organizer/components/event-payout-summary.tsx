import { ArrowUpRight, CalendarClock, Landmark, ShieldCheck, Wallet } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { JourneyError, JourneyStatus } from "@/features/admissions/components/journey-ui";
import { displayDate, soles } from "@/features/admissions/lib/view";
import type { OrganizerEventPayout } from "@/features/organizer/server/results-api.server";
import { buttonVariants } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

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

const percentage = new Intl.NumberFormat("es-PE", {
    style: "percent",
    maximumFractionDigits: 2,
});

export function EventPayoutSummary({ payout }: { payout: OrganizerEventPayout | null }) {
    const transferred = payout?.status === "TRANSFER_RECORDED";
    const transferDate = transferred ? payout.transferredAt : payout?.earliestTransferAt;
    const estimated = Boolean(payout?.unreconciledWebOrders || payout?.estimatedIzipayFeeCents);
    const izipayFee = payout ? payout.confirmedIzipayFeeCents + payout.estimatedIzipayFeeCents : 0;
    const izipayShare =
        payout && payout.retainedTicketSalesCents > 0
            ? percentage.format(izipayFee / payout.retainedTicketSalesCents)
            : null;

    return (
        <section
            aria-labelledby="event-payout-heading"
            className="overflow-hidden rounded-[1.5rem] border border-neutral-200 bg-white shadow-xs"
        >
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 sm:px-6 sm:py-5">
                <div className="flex items-center gap-3">
                    <span className="text-meevent-ink grid size-10 shrink-0 place-items-center rounded-xl bg-rose-50">
                        <Wallet className="size-5" aria-hidden="true" />
                    </span>
                    <h2
                        id="event-payout-heading"
                        className="text-lg font-semibold tracking-tight text-neutral-900"
                    >
                        Abono web
                    </h2>
                </div>
                {payout && (
                    <div className="flex items-center gap-2.5 rounded-xl border border-neutral-200/80 bg-white px-3 py-2">
                        <ShieldCheck className="size-4 shrink-0 text-teal-700" aria-hidden="true" />
                        <span className="text-xs font-medium text-neutral-600">
                            Pagos procesados por
                        </span>
                        <Image
                            src="/izipay-logo.png"
                            alt="Izipay"
                            width={288}
                            height={96}
                            className="h-5 w-auto"
                        />
                    </div>
                )}
            </div>

            {payout ? (
                <>
                    <div className="mx-4 rounded-2xl border border-rose-100 bg-linear-to-br from-rose-50 via-[#fff9fa] to-white px-4 py-5 sm:mx-6 sm:px-6 sm:py-6">
                        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                            <div className="min-w-0">
                                <p className="text-meevent-ink text-sm font-semibold">
                                    {transferred
                                        ? "Monto transferido"
                                        : estimated
                                          ? "Neto web estimado"
                                          : "Neto web calculado"}
                                </p>
                                <p className="mt-1 text-4xl leading-tight font-semibold tracking-[-0.055em] break-words text-[#291820] tabular-nums sm:text-5xl">
                                    {soles(payout.transferredCents ?? payout.estimatedWebNetCents)}
                                </p>
                            </div>
                            <JourneyStatus tone={transferred ? "success" : "brand"}>
                                {statuses[payout.status] ?? payout.status}
                            </JourneyStatus>
                        </div>
                        {transferDate && (
                            <p className="mt-4 flex items-start gap-2 text-sm text-neutral-700">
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
                    </div>

                    <div className="px-4 py-5 sm:px-6 sm:py-6">
                        <h3 className="text-sm font-semibold text-neutral-900">
                            Desglose del abono
                        </h3>
                        <dl className="mt-2 divide-y divide-neutral-100 text-sm">
                            <div className="flex items-baseline justify-between gap-3 py-2.5">
                                <dt className="text-neutral-600">Ventas web brutas</dt>
                                <dd className="shrink-0 font-medium tabular-nums">
                                    {soles(payout.grossTicketSalesCents)}
                                </dd>
                            </div>
                            <div className="flex items-baseline justify-between gap-3 py-2.5">
                                <dt className="text-neutral-600">Devoluciones confirmadas</dt>
                                <dd className="shrink-0 font-medium tabular-nums">
                                    {soles(0 - payout.confirmedRefundsCents)}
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
                                            {soles(payout.estimatedIzipayFeeCents)} estimados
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
                        {!transferred && (
                            <p className="mt-3 max-w-3xl text-xs leading-5 text-neutral-600">
                                {payout.notice}
                            </p>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 bg-neutral-50/70 px-4 py-3.5 sm:px-6">
                        <div className="flex min-w-0 items-center gap-2 text-sm text-neutral-600">
                            <Landmark className="size-4 shrink-0" aria-hidden="true" />
                            <p className="break-words">
                                {payout.accountLastFour
                                    ? `Cuenta terminada en ${payout.accountLastFour}`
                                    : "Cuenta bancaria sin configurar"}
                                {payout.bankReference && ` · Referencia ${payout.bankReference}`}
                            </p>
                        </div>
                        <Link
                            href="/organizador/resultados/datos-de-abono"
                            className={cn(
                                buttonVariants({ variant: "outline", size: "sm" }),
                                "bg-white"
                            )}
                        >
                            {payout.accountLastFour
                                ? "Ver cuenta bancaria"
                                : "Configurar cuenta bancaria"}
                            <ArrowUpRight className="size-3.5" aria-hidden="true" />
                        </Link>
                    </div>
                </>
            ) : (
                <div className="px-4 pb-5 sm:px-6 sm:pb-6">
                    <JourneyError />
                </div>
            )}
        </section>
    );
}
