import { ChartNoAxesCombined, CircleDollarSign } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { privatePage } from "@/features/admissions/components/journey-ui";
import { requireJourneySession } from "@/features/admissions/server/access.server";
import { numberId, soles } from "@/features/admissions/lib/view";
import { OrganizerEventHeading } from "@/features/organizer/components/organizer-event-heading";
import {
    EventAttendanceChart,
    EventSalesChart,
} from "@/features/organizer/components/event-result-charts";
import { EventInventoryResults } from "@/features/organizer/components/event-inventory-results";
import { EventAnswerResults } from "@/features/organizer/components/event-answer-results";
import { EventPayoutSummary } from "@/features/organizer/components/event-payout-summary";
import { EventRevenueResults } from "@/features/organizer/components/event-revenue-results";
import { ResultAmount } from "@/features/organizer/components/event-result-motion";
import { readExternalRevenue } from "@/features/organizer/actions/event-revenue.actions";
import type { Sales } from "@/features/organizer/server/results-api.server";
import { resultsApi } from "@/features/organizer/server/results-api.server";
import { Skeleton } from "@/shared/components/ui/skeleton";

export const metadata = { ...privatePage, title: "Resultados del evento | Meevent" };

export default async function EventResults({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ attendedOnly?: string }>;
}) {
    const id = numberId((await params).id);
    if (!id) notFound();
    const { accessToken } = await requireJourneySession(`/organizador/eventos/${id}/resultados`);
    const [sales, attendance, payout] = await Promise.allSettled([
        resultsApi.sales(accessToken, id),
        resultsApi.attendance(accessToken, id),
        resultsApi.payout(accessToken, id),
    ]);
    const summary = sales.status === "fulfilled" ? sales.value : null;
    const report = attendance.status === "fulfilled" ? attendance.value : null;
    const payment = payout.status === "fulfilled" ? payout.value : null;
    const { attendedOnly } = await searchParams;

    return (
        <div className="@container space-y-6">
            <OrganizerEventHeading
                appearance="plain"
                icon={<ChartNoAxesCombined className="size-5" aria-hidden="true" />}
                title="Resultados del evento"
                description="Consulta cuánto generó el evento y de dónde provienen sus ventas."
            />
            <div className={summary ? "grid gap-4 @3xl:grid-cols-2" : undefined}>
                {summary && (
                    <RevenueOverview
                        web={summary.web.grossTicketSalesCents}
                        external={summary.door.amountCents}
                    />
                )}
                <EventPayoutSummary eventId={id} payout={payment} />
            </div>
            <EventSalesChart sales={summary} />
            {summary && (
                <Suspense
                    fallback={<Skeleton className="h-40" aria-label="Cargando cobros externos" />}
                >
                    <ExternalRevenue eventId={id} sales={summary} />
                </Suspense>
            )}
            {summary && <EventInventoryResults types={summary.ticketTypes} />}
            <EventAttendanceChart report={report} />
            <Suspense
                fallback={<Skeleton className="h-32" aria-label="Cargando resumen de respuestas" />}
            >
                <EventAnswerResults
                    eventId={id}
                    token={accessToken}
                    attendedOnly={attendedOnly === "true"}
                />
            </Suspense>
        </div>
    );
}

function RevenueOverview({ web, external }: { web: number; external: number }) {
    return (
        <section
            aria-labelledby="event-revenue-overview"
            className="flex min-w-0 flex-col rounded-lg border border-rose-100 bg-rose-50/50 p-4 sm:p-5"
        >
            <div className="flex items-center gap-3">
                <span className="text-meevent-ink grid size-8 shrink-0 place-items-center rounded-md bg-rose-100/80">
                    <CircleDollarSign className="size-4" aria-hidden="true" />
                </span>
                <h3 id="event-revenue-overview" className="text-lg font-semibold tracking-tight">
                    Recaudación bruta total
                </h3>
            </div>
            <p className="mt-3 text-3xl leading-tight font-semibold tracking-tight wrap-anywhere tabular-nums sm:text-4xl">
                <ResultAmount>{soles(web + external)}</ResultAmount>
            </p>
            <p className="mt-1 text-xs text-neutral-600">Antes de devoluciones y comisiones</p>
            <dl className="mt-auto grid grid-cols-2 gap-3 pt-4 text-sm">
                <div className="min-w-0 border-t border-rose-100 pt-3">
                    <dt className="text-neutral-600">Ventas web brutas</dt>
                    <dd className="mt-0.5 font-semibold wrap-anywhere tabular-nums">
                        {soles(web)}
                    </dd>
                </div>
                <div className="min-w-0 border-t border-rose-100 pt-3">
                    <dt className="text-neutral-600">Cobros externos</dt>
                    <dd className="mt-0.5 font-semibold wrap-anywhere tabular-nums">
                        {soles(external)}
                    </dd>
                </div>
            </dl>
        </section>
    );
}

async function ExternalRevenue({ eventId, sales }: { eventId: number; sales: Sales }) {
    const breakdown =
        sales.door.tickets > 0 || sales.door.amountCents > 0
            ? await readExternalRevenue(eventId)
            : { byType: [], byDay: [] };

    return (
        <EventRevenueResults
            eventId={eventId}
            ticketTypes={sales.ticketTypes.map(({ id, name }) => ({ id, name }))}
            initialBreakdown={breakdown}
        />
    );
}
