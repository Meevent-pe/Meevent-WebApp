import { ArrowRight, Download } from "lucide-react";
import Link from "next/link";
import { DownloadLink } from "@/features/admissions/components/download-link";
import { JourneyEmpty, Pagination } from "@/features/admissions/components/journey-ui";
import { soles } from "@/features/admissions/lib/view";
import type { PeriodSalesReport } from "@/features/organizer/server/results-api.server";
import { Badge } from "@/shared/components/ui/badge";
import { buttonVariants } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";
import { EventRecordCell, eventRecordRow, EventRecordsTable } from "./event-records";
import { ResultBarFill } from "./event-result-motion";

const count = new Intl.NumberFormat("es-PE");
const average = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 1 });
const percent = new Intl.NumberFormat("es-PE", {
    style: "percent",
    maximumFractionDigits: 1,
});
const date = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "America/Lima" });
const panel = "min-w-0 rounded-lg border border-neutral-200 bg-white p-4 sm:p-5";
const monthShort = new Intl.DateTimeFormat("es-PE", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
});

function occupancy(acquired: number, capacity: number) {
    return capacity > 0 ? percent.format(acquired / capacity) : "—";
}

function MonthlyRevenue({ months }: { months: PeriodSalesReport["months"] }) {
    const highest = Math.max(
        0,
        ...months.map(({ webGrossCents, externalCents }) => webGrossCents + externalCents)
    );
    return (
        <section className={panel} aria-labelledby="recaudacion-mensual">
            <h2 id="recaudacion-mensual" className="text-lg font-semibold">
                Recaudación mensual
            </h2>
            <p className="mt-1 text-xs text-neutral-600">
                Ventas web brutas y cobros externos agrupados por mes de inicio del evento.
            </p>
            {highest > 0 ? (
                <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                    {months.map(({ month, webGrossCents, externalCents }) => (
                        <li key={month} className="min-w-0">
                            <div className="mb-1 flex flex-wrap justify-between gap-x-2 text-xs">
                                <time dateTime={month} className="text-neutral-600 capitalize">
                                    {monthShort.format(new Date(`${month}-01T00:00:00Z`))}
                                </time>
                                <span className="font-semibold tabular-nums">
                                    {soles(webGrossCents + externalCents)}
                                </span>
                            </div>
                            <div
                                aria-hidden="true"
                                className="flex h-1.5 overflow-hidden rounded-full bg-neutral-100"
                            >
                                <ResultBarFill
                                    width={(webGrossCents / highest) * 100}
                                    className="bg-meevent-ink"
                                />
                                <ResultBarFill
                                    width={(externalCents / highest) * 100}
                                    className="bg-indigo-500"
                                />
                            </div>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="mt-4 text-sm text-neutral-600">
                    Todavía no hay recaudación en este periodo.
                </p>
            )}
        </section>
    );
}

function WebPayoutBreakdown({ totals }: { totals: PeriodSalesReport["totals"] }) {
    const amounts = [
        { label: "Por abonar (estimado)", cents: totals.webNetCents - totals.transferredCents },
        { label: "Transferido", cents: totals.transferredCents },
        { label: "Comisión Meevent", cents: totals.commissionCents },
        { label: "Procesamiento Izipay", cents: totals.processingCents },
        { label: "Devoluciones confirmadas", cents: totals.confirmedRefundsCents },
    ];
    return (
        <section className={panel} aria-labelledby="abonos-y-cargos">
            <h2 id="abonos-y-cargos" className="text-lg font-semibold">
                Abonos y cargos web
            </h2>
            <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
                {amounts.map(({ label, cents }) => (
                    <div key={label} className="min-w-0 border-t border-neutral-200 pt-2.5">
                        <dt className="text-xs text-neutral-600">{label}</dt>
                        <dd className="mt-1 text-lg font-semibold wrap-anywhere tabular-nums">
                            {soles(cents)}
                        </dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}

export function OrganizerPeriodSales({
    report,
    filters,
}: {
    report: PeriodSalesReport;
    filters: { from: string; to: string };
}) {
    if (report.totalEvents === 0) {
        return (
            <JourneyEmpty title="No hay eventos publicados con fecha de inicio en este periodo" />
        );
    }

    const { totals } = report;
    const gross = totals.webGrossCents + totals.externalCents;
    const webShare = gross > 0 ? totals.webGrossCents / gross : 0;
    const stats = [
        {
            label: "Recaudación bruta",
            value: soles(gross),
            detail: "Antes de devoluciones y comisiones",
            highlight: true,
        },
        {
            label: "Neto web del periodo",
            value: soles(totals.webNetCents),
            detail: "Incluye importes por abonar y transferidos",
        },
        {
            label: "Entradas adquiridas",
            value: count.format(totals.acquired),
            detail: `${average.format(totals.acquired / report.totalEvents)} por evento en promedio`,
        },
        {
            label: "Cupo ocupado",
            value: occupancy(totals.acquired, totals.capacity),
            detail: `${count.format(totals.acquired)} de ${count.format(totals.capacity)} cupos`,
        },
    ];

    return (
        <>
            <dl aria-label="Totales del periodo" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {stats.map(({ label, value, detail, highlight }) => (
                    <div
                        key={label}
                        className={cn(panel, highlight && "border-rose-100 bg-rose-50/70")}
                    >
                        <dt className="text-sm font-medium">{label}</dt>
                        <dd className="mt-1 text-xl font-semibold tracking-tight wrap-anywhere tabular-nums sm:text-2xl">
                            {value}
                        </dd>
                        <dd className="mt-1 text-xs leading-5 text-neutral-600">{detail}</dd>
                    </div>
                ))}
            </dl>
            <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <section className={panel} aria-labelledby="ventas-por-canal">
                    <h2 id="ventas-por-canal" className="text-lg font-semibold">
                        Recaudación por canal
                    </h2>
                    {gross > 0 && (
                        <div
                            aria-hidden="true"
                            className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-neutral-100"
                        >
                            <ResultBarFill width={webShare * 100} className="bg-meevent-ink" />
                            <ResultBarFill width={(1 - webShare) * 100} className="bg-indigo-500" />
                        </div>
                    )}
                    <dl className="mt-3 divide-y divide-neutral-100 text-sm">
                        {[
                            {
                                label: "Ventas web brutas",
                                cents: totals.webGrossCents,
                                color: "bg-meevent-ink",
                            },
                            {
                                label: "Cobros externos",
                                cents: totals.externalCents,
                                color: "bg-indigo-500",
                            },
                        ].map(({ label, cents, color }) => (
                            <div
                                key={label}
                                className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2.5"
                            >
                                <dt className="flex items-center gap-2 text-neutral-700">
                                    <span
                                        aria-hidden="true"
                                        className={`size-2 shrink-0 rounded-full ${color}`}
                                    />
                                    {label}
                                </dt>
                                <dd className="font-semibold tabular-nums">
                                    {soles(cents)}
                                    {gross > 0 && (
                                        <span className="ml-2 text-xs font-normal text-neutral-600">
                                            {percent.format(cents / gross)}
                                        </span>
                                    )}
                                </dd>
                            </div>
                        ))}
                    </dl>
                    <p className="mt-2 text-xs leading-5 text-neutral-600">
                        Promedio bruto por evento {soles(gross / report.totalEvents)}
                    </p>
                </section>
                <MonthlyRevenue months={report.months} />
            </div>
            <WebPayoutBreakdown totals={totals} />
            <section id="recaudacion-por-evento" className="@container scroll-mt-20 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-lg font-semibold tracking-tight">
                            Recaudación por evento
                        </h2>
                        <Badge
                            variant="outline"
                            className="border-neutral-200 bg-white text-neutral-600"
                        >
                            {count.format(report.totalEvents)}{" "}
                            {report.totalEvents === 1 ? "evento" : "eventos"}
                        </Badge>
                    </div>
                    <DownloadLink
                        className={buttonVariants({ variant: "outline", size: "sm" })}
                        href={`/api/organizer/downloads/sales-results?${new URLSearchParams(filters)}`}
                    >
                        <Download className="size-4" aria-hidden="true" /> Descargar CSV
                    </DownloadLink>
                </div>
                <EventRecordsTable
                    label="Recaudación por evento"
                    columns={[
                        "Evento",
                        "Total bruto",
                        "Neto web",
                        "Entradas adquiridas",
                        "Cupo ocupado",
                        "Detalle",
                    ]}
                >
                    {report.events.map((event) => (
                        <tr role="row" key={event.eventId} className={eventRecordRow}>
                            <EventRecordCell primary>
                                <p className="font-medium">{event.title}</p>
                                <time
                                    dateTime={event.startsAt}
                                    className="text-xs text-neutral-600"
                                >
                                    {date.format(new Date(event.startsAt))}
                                </time>
                            </EventRecordCell>
                            <EventRecordCell label="Total bruto">
                                <span className="font-medium tabular-nums">
                                    {soles(event.webGrossCents + event.externalCents)}
                                </span>
                            </EventRecordCell>
                            <EventRecordCell label="Neto web">
                                <span className="text-meevent-ink font-semibold tabular-nums">
                                    {soles(event.webNetCents)}
                                    <span className="block text-xs font-normal text-neutral-600">
                                        {event.transferredCents != null
                                            ? "Transferido"
                                            : "Estimado"}
                                    </span>
                                </span>
                            </EventRecordCell>
                            <EventRecordCell label="Entradas adquiridas">
                                <span className="tabular-nums">{count.format(event.acquired)}</span>
                            </EventRecordCell>
                            <EventRecordCell label="Cupo ocupado">
                                <span className="tabular-nums">
                                    {occupancy(event.acquired, event.capacity)}
                                </span>
                            </EventRecordCell>
                            <EventRecordCell action>
                                <Link
                                    href={`/organizador/eventos/${event.eventId}/resultados`}
                                    prefetch={false}
                                    aria-label={`Ver detalle de ${event.title}`}
                                    className="text-meevent-ink inline-flex min-h-9 items-center gap-1 text-sm font-medium whitespace-nowrap hover:underline"
                                >
                                    Ver detalle <ArrowRight className="size-4" aria-hidden="true" />
                                </Link>
                            </EventRecordCell>
                        </tr>
                    ))}
                </EventRecordsTable>
                <Pagination
                    path="/organizador/resultados"
                    current={report.page}
                    total={report.totalPages}
                    filters={filters}
                    section="recaudacion-por-evento"
                />
            </section>
        </>
    );
}
