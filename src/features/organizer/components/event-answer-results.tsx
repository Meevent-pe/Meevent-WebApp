import { ClipboardList } from "lucide-react";
import Link from "next/link";
import { JourneyError } from "@/features/admissions/components/journey-ui";
import { workflowApi } from "@/features/events/server/workflow-api.server";
import { readEventForOrganizerView } from "@/features/organizer/server/event-view.server";
import { buttonVariants } from "@/shared/components/ui/button";
import { ResultBarFill } from "./event-result-motion";

const integer = new Intl.NumberFormat("es-PE");
const filters = [
    { attendedOnly: false, label: "Todos los pedidos" },
    { attendedOnly: true, label: "Pedidos con ingreso" },
];

export async function EventAnswerResults({
    eventId,
    token,
    attendedOnly,
}: {
    eventId: number;
    token: string;
    attendedOnly: boolean;
}) {
    const event = await readEventForOrganizerView(eventId, token).catch(() => null);
    if (event && !event.firstPublishedAt) return null;
    const summary = await workflowApi.answerSummary(token, eventId, attendedOnly).catch(() => null);

    return (
        <section
            id="respuestas-del-formulario"
            aria-labelledby="event-answer-results"
            className="min-w-0 scroll-mt-20 space-y-4 rounded-lg border border-neutral-200 bg-white p-4 sm:p-5"
        >
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h3
                    id="event-answer-results"
                    className="flex items-center gap-2.5 text-lg font-semibold tracking-tight"
                >
                    <ClipboardList
                        className="text-meevent-ink size-5 shrink-0"
                        aria-hidden="true"
                    />
                    Respuestas del formulario
                </h3>
                <nav aria-label="Filtrar resumen de respuestas" className="flex flex-wrap gap-2">
                    {filters.map((filter) => (
                        <Link
                            key={filter.label}
                            aria-current={filter.attendedOnly === attendedOnly ? "page" : undefined}
                            className={buttonVariants({
                                variant: filter.attendedOnly === attendedOnly ? "outline" : "ghost",
                                size: "sm",
                            })}
                            href={`${filter.attendedOnly ? "?attendedOnly=true" : "?attendedOnly=false"}#respuestas-del-formulario`}
                            prefetch={false}
                        >
                            {filter.label}
                        </Link>
                    ))}
                </nav>
            </div>
            {summary === null ? (
                <JourneyError message="No pudimos cargar el resumen de respuestas." />
            ) : summary.length === 0 ? (
                <p className="text-sm text-neutral-600">Aún no hay preguntas para este filtro.</p>
            ) : (
                <ul
                    aria-label="Resumen por pregunta"
                    className="divide-y divide-neutral-100 border-t border-neutral-200"
                >
                    {summary.map((row) => {
                        const options = Object.entries(row.optionCounts).sort(
                            (left, right) => right[1] - left[1]
                        );
                        return (
                            <li
                                key={`${row.schemaId}-${row.key}`}
                                className="space-y-2 py-3 last:pb-0"
                            >
                                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                                    <h4 className="min-w-0 text-sm font-semibold wrap-anywhere">
                                        {row.label}{" "}
                                        <span className="text-xs font-normal whitespace-nowrap text-neutral-600">
                                            v{row.schemaVersion}
                                        </span>
                                    </h4>
                                    <p className="text-sm text-neutral-600 tabular-nums">
                                        <strong className="font-semibold text-neutral-950">
                                            {integer.format(row.answeredOrders)}
                                        </strong>
                                        {" / "}
                                        {integer.format(row.confirmedOrders)} pedidos respondieron
                                    </p>
                                </div>
                                {options.length > 0 && (
                                    <dl className="grid gap-x-6 gap-y-2 rounded-md bg-neutral-50 px-3 py-2.5 @3xl:grid-cols-2">
                                        {options.map(([option, count]) => (
                                            <div
                                                key={option}
                                                className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1.5 text-sm"
                                            >
                                                <dt className="wrap-anywhere text-neutral-700">
                                                    {row.type === "checkbox"
                                                        ? option === "true"
                                                            ? "Sí"
                                                            : "No"
                                                        : option}
                                                </dt>
                                                <dd className="font-semibold tabular-nums">
                                                    {integer.format(count)}
                                                </dd>
                                                {options.length > 1 && row.answeredOrders > 0 && (
                                                    <dd
                                                        aria-hidden="true"
                                                        className="col-span-full h-1.5 overflow-hidden rounded-full bg-neutral-200"
                                                    >
                                                        <ResultBarFill
                                                            width={Math.min(
                                                                100,
                                                                (count / row.answeredOrders) * 100
                                                            )}
                                                            className="bg-meevent-ink rounded-full"
                                                        />
                                                    </dd>
                                                )}
                                            </div>
                                        ))}
                                    </dl>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}
