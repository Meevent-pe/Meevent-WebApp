"use client";

import { useState, useTransition } from "react";
import { ChartBar } from "lucide-react";
import { soles } from "@/features/admissions/lib/view";
import { JourneyError } from "@/features/admissions/components/journey-ui";
import { readExternalRevenue } from "@/features/organizer/actions/event-revenue.actions";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { ResultBarFill } from "./event-result-motion";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/shared/components/ui/select";

type Grouping = "ticket" | "day";
type RevenueBreakdown = Awaited<ReturnType<typeof readExternalRevenue>>;
const pageSize = 7;
const dayLabel = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "UTC" });
const labels = {
    ticket: "Por tipo de entrada",
    day: "Por día",
} as const;

export function EventRevenueResults({
    eventId,
    ticketTypes,
    initialBreakdown,
}: {
    eventId: number;
    ticketTypes: { id: number; name: string }[];
    initialBreakdown: RevenueBreakdown;
}) {
    const [group, setGroup] = useState<Grouping>("ticket");
    const [retried, setRetried] = useState<RevenueBreakdown | undefined>();
    const breakdown = retried === undefined ? initialBreakdown : retried;
    const [page, setPage] = useState(0);
    const [pending, startTransition] = useTransition();
    const ticketNames = new Map(ticketTypes.map(({ id, name }) => [id, name]));
    const rows =
        group === "ticket"
            ? (breakdown?.byType ?? []).map(([id, value]) => ({
                  key: id,
                  label: ticketNames.get(id) ?? `Tipo #${id}`,
                  value,
              }))
            : (breakdown?.byDay ?? []).map(([day, value]) => ({
                  key: day,
                  label: dayLabel.format(new Date(`${day}T00:00:00Z`)),
                  value,
              }));
    const peak = rows.reduce<(typeof rows)[number] | undefined>(
        (highest, row) => (!highest || row.value > highest.value ? row : highest),
        undefined
    );
    const maximum = peak?.value ?? 0;

    function loadBreakdown() {
        startTransition(async () =>
            setRetried(await readExternalRevenue(eventId).catch(() => null))
        );
    }

    return (
        <section
            aria-labelledby="event-external-revenue"
            className="min-w-0 space-y-4 rounded-lg border border-neutral-200 bg-white p-4 sm:p-5"
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h3
                        id="event-external-revenue"
                        className="flex items-center gap-2.5 text-lg font-semibold tracking-tight"
                    >
                        <ChartBar className="text-meevent-ink size-5 shrink-0" aria-hidden="true" />
                        Detalle de cobros externos
                    </h3>
                    <p className="mt-1 text-sm text-neutral-600">
                        Las ventas web se muestran en el total por canal.
                    </p>
                </div>
                {rows.length > 0 && (
                    <Select
                        value={group}
                        onValueChange={(value: Grouping) => {
                            setGroup(value);
                            setPage(0);
                        }}
                    >
                        <SelectTrigger
                            aria-label="Agrupar recaudación"
                            className="h-9 w-full rounded-md border border-neutral-200 bg-white px-3 text-sm focus-visible:ring-2 sm:w-54"
                        >
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {Object.entries(labels).map(([value, label]) => (
                                <SelectItem key={value} value={value}>
                                    {label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                )}
            </div>
            {pending ? (
                <Skeleton className="h-20 w-full" aria-label="Cargando cobros externos…" />
            ) : breakdown === null ? (
                <div className="space-y-2">
                    <JourneyError message="No pudimos cargar el desglose de cobros externos." />
                    <Button size="sm" variant="outline" onClick={loadBreakdown}>
                        Reintentar
                    </Button>
                </div>
            ) : rows.length ? (
                <>
                    {peak &&
                        maximum > 0 &&
                        rows.filter(({ value }) => value === maximum).length === 1 && (
                            <p className="rounded-md bg-violet-50 px-3 py-2 text-sm text-violet-950">
                                {group === "day"
                                    ? "Día con mayor recaudación"
                                    : "Tipo con mayor recaudación"}
                                {" · "}
                                <strong>{peak.label}</strong>
                                {" · "}
                                {soles(maximum)}
                            </p>
                        )}
                    <dl className="divide-y divide-neutral-100" aria-label={labels[group]}>
                        {rows
                            .slice(page * pageSize, (page + 1) * pageSize)
                            .map(({ key, label, value }) => (
                                <div
                                    key={key}
                                    className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-2 py-2.5 text-sm"
                                >
                                    <dt className="wrap-anywhere text-neutral-600">{label}</dt>
                                    <dd className="font-semibold text-neutral-950 tabular-nums">
                                        {soles(value)}
                                    </dd>
                                    {maximum > 0 && rows.length > 1 && (
                                        <dd
                                            aria-hidden="true"
                                            className="col-span-2 h-2 overflow-hidden rounded-full bg-neutral-100"
                                        >
                                            <ResultBarFill
                                                key={group}
                                                className="rounded-full bg-violet-500"
                                                width={(value / maximum) * 100}
                                            />
                                        </dd>
                                    )}
                                </div>
                            ))}
                    </dl>
                    {rows.length > pageSize && (
                        <nav
                            aria-label="Paginación de cobros externos"
                            className="flex flex-wrap items-center gap-2"
                        >
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={!page}
                                onClick={() => setPage(page - 1)}
                            >
                                Anterior
                            </Button>
                            <span className="text-xs text-neutral-600">
                                {page + 1} de {Math.ceil(rows.length / pageSize)}
                            </span>
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={(page + 1) * pageSize >= rows.length}
                                onClick={() => setPage(page + 1)}
                            >
                                Siguiente
                            </Button>
                        </nav>
                    )}
                </>
            ) : (
                <p className="py-2 text-sm text-neutral-600">
                    Este evento aún no tiene ventas externas registradas.
                </p>
            )}
        </section>
    );
}
