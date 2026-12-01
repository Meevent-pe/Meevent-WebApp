import { ChartNoAxesCombined } from "lucide-react";
import { notFound } from "next/navigation";
import {
    JourneyError,
    JourneyBack,
    JourneyHeading,
    JourneyStatus,
    panel,
    privatePage,
} from "@/features/admissions/components/journey-ui";
import { requireJourneySession } from "@/features/admissions/server/access.server";
import { displayDate, numberId, soles } from "@/features/admissions/lib/view";
import { EventPayoutSummary } from "@/features/organizer/components/event-payout-summary";
import { resultsApi } from "@/features/organizer/server/results-api.server";

export const metadata = { ...privatePage, title: "Resultados del evento | Meevent" };

function Metrics({ values }: { values: [string, string | number][] }) {
    return (
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {values.map(([name, value]) => (
                <div
                    key={name}
                    className="rounded-xl border border-neutral-100 bg-neutral-50 p-3.5"
                >
                    <dt className="text-sm text-neutral-600">{name}</dt>
                    <dd className="mt-1 text-xl font-semibold tracking-tight text-[#291820] tabular-nums">
                        {value}
                    </dd>
                </div>
            ))}
        </dl>
    );
}

export default async function EventResults({ params }: { params: Promise<{ id: string }> }) {
    const id = numberId((await params).id);
    if (!id) notFound();
    const { accessToken } = await requireJourneySession(`/organizador/eventos/${id}/resultados`);
    const [sales, attendance, payout] = await Promise.allSettled([
        resultsApi.sales(accessToken, id),
        resultsApi.attendance(accessToken, id),
        resultsApi.payout(accessToken, id),
    ]);
    const web = sales.status === "fulfilled" ? sales.value.web : null;
    const report = attendance.status === "fulfilled" ? attendance.value : null;
    const payment = payout.status === "fulfilled" ? payout.value : null;
    return (
        <div className="space-y-6">
            <JourneyBack href={`/organizador/eventos/${id}`}>Volver al evento</JourneyBack>
            <JourneyHeading
                icon={<ChartNoAxesCombined className="size-5" aria-hidden="true" />}
                title="Resultados del evento"
            >
                {report && <p>{report.title}</p>}
            </JourneyHeading>
            <section className={panel}>
                <h2 className="text-lg font-semibold tracking-tight text-neutral-900">
                    Ventas y stock
                </h2>
                {web && sales.status === "fulfilled" ? (
                    <>
                        <Metrics
                            values={[
                                ["Órdenes web confirmadas", web.confirmedOrders],
                                ["Entradas web pagadas", web.paidTickets],
                                ["Entradas gratuitas", web.freeTickets],
                                ["Bruto web", soles(web.grossTicketSalesCents)],
                                ["Entradas externas", sales.value.door.tickets],
                                ["Cobros externos", soles(sales.value.door.amountCents)],
                                ["Pagos sin emisión", soles(web.blockedPaymentsCents)],
                                ["Devoluciones pendientes", soles(web.pendingRefundsCents)],
                            ]}
                        />
                        <ul className="divide-y">
                            {sales.value.ticketTypes.map((type) => (
                                <li key={type.id} className="py-3 text-sm">
                                    {type.name} · {type.quantityAvailable} disponibles de{" "}
                                    {type.quantityTotal} · {type.quantityReserved} reservadas ·{" "}
                                    {type.quantityPaid} pagadas
                                </li>
                            ))}
                        </ul>
                    </>
                ) : (
                    <JourneyError />
                )}
            </section>
            <section className={panel}>
                <h2 className="text-lg font-semibold tracking-tight text-neutral-900">
                    Asistencia
                </h2>
                {report ? (
                    <>
                        <JourneyStatus tone={report.attendanceFinal ? "neutral" : "brand"}>
                            {report.attendanceFinal
                                ? "Asistencia de cierre"
                                : "Asistencia en curso"}
                        </JourneyStatus>
                        {report.checkInClosesAt && (
                            <p className="text-sm">
                                Cierre de ingreso: {displayDate(report.checkInClosesAt)}
                            </p>
                        )}
                        <Metrics
                            values={[
                                ["Total de asistentes", report.totalAttendees],
                                ["Ingresos web", report.webAttendees],
                                ["Ingresos externos", report.doorAttendees],
                                ["Entradas habilitadas", report.eligibleTickets],
                                ["Ausencias", report.absentTickets ?? "—"],
                                [
                                    "Tasa de asistencia",
                                    report.attendancePercent == null
                                        ? "—"
                                        : `${report.attendancePercent.toLocaleString("es-PE", { maximumFractionDigits: 2 })}%`,
                                ],
                            ]}
                        />
                    </>
                ) : (
                    <JourneyError />
                )}
            </section>
            <EventPayoutSummary payout={payment} />
        </div>
    );
}
