import { JourneyEmpty, Pagination } from "@/features/admissions/components/journey-ui";
import { displayDate, soles } from "@/features/admissions/lib/view";
import { loadJourney } from "@/features/admissions/server/access.server";
import { workflowApi } from "@/features/events/server/workflow-api.server";
import type { Sale } from "@/features/admissions/contracts";
import { externalSalesPages } from "@/features/organizer/server/external-sales.server";
import { EventRecordCell, eventRecordRow, EventRecordsTable } from "./event-records";

const pageSize = 10;

export async function QuickDoorSales({
    eventId,
    token,
    path,
    page,
}: {
    eventId: number;
    token: string;
    path: string;
    page: number;
}) {
    const [sales, types] = await Promise.all([
        loadJourney(path, async () => {
            const records: Sale[] = [];
            const seen = new Set<number>();
            let total = 0;
            const start = page * pageSize;
            for await (const batch of externalSalesPages(token, eventId)) {
                for (const sale of batch) {
                    if (sale.assisted || seen.has(sale.id)) continue;
                    seen.add(sale.id);
                    if (total >= start && records.length < pageSize) records.push(sale);
                    total++;
                }
            }
            return { records, total };
        }),
        workflowApi.tickets(token, eventId).catch(() => []),
    ]);
    const names = new Map(types.map(({ id, name }) => [id, name]));

    return (
        <section
            id="ventas-rapidas"
            className="@container scroll-mt-20 space-y-4"
            aria-label="Ventas rápidas en puerta"
        >
            {sales.records.length ? (
                <EventRecordsTable
                    label="Ventas rápidas en puerta"
                    columns={[
                        { label: "Tipo de entrada", className: "text-left" },
                        { label: "Fecha", className: "text-center" },
                        { label: "Cantidad", className: "text-center" },
                        { label: "Total", className: "text-center" },
                    ]}
                >
                    {sales.records.map((sale) => (
                        <tr key={sale.id} role="row" className={eventRecordRow}>
                            <EventRecordCell primary>
                                <span className="font-medium">
                                    {names.get(sale.ticketTypeId) ?? `Tipo #${sale.ticketTypeId}`}
                                </span>
                            </EventRecordCell>
                            <EventRecordCell label="Fecha" align="center">
                                <time dateTime={sale.recordedAt}>
                                    {displayDate(sale.recordedAt, "America/Lima", "compact")}
                                </time>
                            </EventRecordCell>
                            <EventRecordCell label="Cantidad" align="center">
                                {sale.quantity}
                            </EventRecordCell>
                            <EventRecordCell label="Total" align="center">
                                <span className="font-semibold tabular-nums">
                                    {soles(sale.amountCents)}
                                </span>
                            </EventRecordCell>
                        </tr>
                    ))}
                </EventRecordsTable>
            ) : (
                <JourneyEmpty
                    title={
                        sales.total
                            ? "No hay ventas rápidas en esta página"
                            : "Aún no hay ventas rápidas en puerta"
                    }
                />
            )}
            <Pagination
                path={path}
                current={page}
                total={Math.ceil(sales.total / pageSize)}
                filters={{ vista: "puerta" }}
                section="ventas-rapidas"
            />
        </section>
    );
}
