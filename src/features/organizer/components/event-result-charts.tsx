import { ChartColumn, Users } from "lucide-react";
import { JourneyError, JourneyStatus } from "@/features/admissions/components/journey-ui";
import { displayDate, soles } from "@/features/admissions/lib/view";
import type { Attendance, Sales } from "@/features/organizer/server/results-api.server";
import { ResultDonut } from "./event-result-motion";

const integer = new Intl.NumberFormat("es-PE");
const percent = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 1 });

const sectionClass = "min-w-0 space-y-4 rounded-lg border border-neutral-200 bg-white p-4 sm:p-5";
const columnsClass = "grid gap-5 @4xl:grid-cols-2 @4xl:gap-0";
const leftColumnClass = "min-w-0 space-y-3 @4xl:pr-5";
const rightColumnClass =
    "min-w-0 space-y-3 border-t border-neutral-200 pt-4 @4xl:border-t-0 @4xl:border-l @4xl:pt-0 @4xl:pl-5";
const subgroupClass = "text-sm font-semibold text-neutral-950";

function ResultLine({ title, value, detail }: { title: string; value: string; detail?: string }) {
    return (
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-0.5 py-2 text-sm">
            <dt className="text-neutral-600">{title}</dt>
            <dd className="shrink-0 text-right font-semibold text-neutral-950 tabular-nums">
                {value}
            </dd>
            {detail && <dd className="col-span-full text-xs text-neutral-600">{detail}</dd>}
        </div>
    );
}

function SalesBreakdown({ sales }: { sales: Sales }) {
    const webTickets = sales.web.paidTickets + sales.web.freeTickets;
    const paid = integer.format(sales.web.paidTickets);
    const free = integer.format(sales.web.freeTickets);
    const web = sales.web.grossTicketSalesCents;
    const external = sales.door.amountCents;
    const total = web + external;
    const webShare = total > 0 ? (web / total) * 100 : 0;
    const leadingShare = Math.max(webShare, 100 - webShare);
    const channels = [
        { label: "Ventas web brutas", amount: web, share: webShare, color: "bg-meevent-ink" },
        {
            label: "Cobros externos",
            amount: external,
            share: 100 - webShare,
            color: "bg-violet-500",
        },
    ];

    return (
        <div className={columnsClass}>
            <div className={leftColumnClass}>
                <div className="flex flex-col items-center gap-4 min-[440px]:flex-row sm:gap-5">
                    {total > 0 && (
                        <ResultDonut
                            segments={[
                                { share: webShare, color: "var(--color-meevent-ink)" },
                                { share: 100 - webShare, color: "var(--color-violet-500)" },
                            ]}
                            value={`${percent.format(leadingShare)}%`}
                            label={web >= external ? "Web" : "Externas"}
                        />
                    )}
                    <dl className="w-full min-w-0 flex-1 divide-y divide-neutral-100 text-sm">
                        {channels.map(({ label, amount, share, color }) => (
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
                                    {soles(amount)}
                                    {total > 0 && (
                                        <span className="ml-2 text-xs font-normal text-neutral-600">
                                            {percent.format(share)}%
                                        </span>
                                    )}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </div>
                {(sales.web.blockedPaymentsCents > 0 || sales.web.pendingRefundsCents > 0) && (
                    <div className="border-t border-neutral-200 pt-3">
                        <h4 className={subgroupClass}>Pagos web por resolver</h4>
                        <dl className="divide-y divide-neutral-100">
                            <ResultLine
                                title="Pagos sin emisión"
                                value={soles(sales.web.blockedPaymentsCents)}
                            />
                            <ResultLine
                                title="Devoluciones pendientes"
                                value={soles(sales.web.pendingRefundsCents)}
                            />
                        </dl>
                    </div>
                )}
            </div>
            <div className={rightColumnClass}>
                <h4 className={subgroupClass}>Pedidos y entradas</h4>
                <dl className="divide-y divide-neutral-100">
                    <ResultLine
                        title="Pedidos web confirmados"
                        value={integer.format(sales.web.confirmedOrders)}
                    />
                    <ResultLine
                        title="Entradas en esos pedidos"
                        value={integer.format(webTickets)}
                        detail={`${paid} ${sales.web.paidTickets === 1 ? "pagada" : "pagadas"} · ${free} ${sales.web.freeTickets === 1 ? "gratuita" : "gratuitas"}`}
                    />
                    <ResultLine
                        title="Entradas de ventas externas"
                        value={integer.format(sales.door.tickets)}
                    />
                </dl>
            </div>
        </div>
    );
}

export function EventSalesChart({ sales }: { sales: Sales | null }) {
    return (
        <section aria-labelledby="event-sales-chart" className={sectionClass}>
            <h3
                id="event-sales-chart"
                className="flex items-center gap-2.5 text-lg font-semibold tracking-tight"
            >
                <ChartColumn className="text-meevent-ink size-5" aria-hidden="true" />
                Ventas por canal
            </h3>
            {sales ? (
                <SalesBreakdown sales={sales} />
            ) : (
                <JourneyError message="No pudimos cargar las ventas de este evento." />
            )}
        </section>
    );
}

function AttendanceBreakdown({ report }: { report: Attendance }) {
    const { attendancePercent: rate, eligibleTickets, totalAttendees, attendanceFinal } = report;
    const rateLabel = rate == null ? null : `${percent.format(rate)}%`;
    const progress = Math.max(0, Math.min(100, rate ?? 0));

    return (
        <div className={columnsClass}>
            <div className={leftColumnClass}>
                <h4 className={subgroupClass}>Entradas registradas en puerta</h4>
                <div className="flex flex-col items-center gap-4 min-[440px]:flex-row sm:gap-5">
                    {rateLabel && eligibleTickets > 0 && (
                        <ResultDonut
                            segments={[{ share: progress, color: "var(--color-meevent-ink)" }]}
                            value={rateLabel}
                            label="Asistencia"
                        />
                    )}
                    <dl className="w-full min-w-0 flex-1 space-y-1">
                        <ResultLine title="Ingresaron" value={integer.format(totalAttendees)} />
                        <ResultLine
                            title="Entradas habilitadas"
                            value={integer.format(eligibleTickets)}
                        />
                        {attendanceFinal && report.absentTickets != null && (
                            <ResultLine
                                title="Ausencias al cierre"
                                value={integer.format(report.absentTickets)}
                            />
                        )}
                    </dl>
                </div>
            </div>
            <div className={rightColumnClass}>
                <h4 className={subgroupClass}>Ingresos por origen de la entrada</h4>
                <dl className="divide-y divide-neutral-100">
                    <ResultLine title="Entradas web" value={integer.format(report.webAttendees)} />
                    <ResultLine
                        title="Entradas de ventas externas"
                        value={integer.format(report.doorAttendees)}
                    />
                </dl>
                {report.checkInClosesAt && (
                    <p className="text-xs text-neutral-600">
                        Cierre de ingreso · {displayDate(report.checkInClosesAt)}
                    </p>
                )}
            </div>
        </div>
    );
}

export function EventAttendanceChart({ report }: { report: Attendance | null }) {
    return (
        <section aria-labelledby="event-attendance-chart" className={sectionClass}>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3
                    id="event-attendance-chart"
                    className="flex items-center gap-2.5 text-lg font-semibold tracking-tight"
                >
                    <Users className="text-meevent-ink size-5" aria-hidden="true" />
                    Asistencia
                </h3>
                {report && (
                    <JourneyStatus tone={report.attendanceFinal ? "neutral" : "brand"}>
                        {report.attendanceFinal ? "Asistencia de cierre" : "Asistencia en curso"}
                    </JourneyStatus>
                )}
            </div>
            {report ? (
                <AttendanceBreakdown report={report} />
            ) : (
                <JourneyError message="No pudimos cargar la asistencia." />
            )}
        </section>
    );
}
