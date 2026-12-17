"use client";

import { Ticket } from "lucide-react";
import { useState } from "react";
import { JourneyEmpty } from "@/features/admissions/components/journey-ui";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/shared/components/ui/select";
import type { Sales } from "@/features/organizer/server/results-api.server";
import { cn } from "@/shared/lib/utils";
import { ResultBarFill } from "./event-result-motion";

const integer = new Intl.NumberFormat("es-PE");
const percent = new Intl.NumberFormat("es-PE", { style: "percent", maximumFractionDigits: 1 });

function ticketMix(type: Sales["ticketTypes"][number]) {
    const door = type.quantityDoor ?? 0;
    const acquired = type.quantityPaid + door;
    const other = Math.max(
        0,
        type.quantityTotal - acquired - type.quantityReserved - type.quantityAvailable
    );
    return {
        acquired,
        segments: [
            { label: "Web confirmadas", number: type.quantityPaid, color: "bg-meevent-ink" },
            { label: "Externas", number: door, color: "bg-indigo-500" },
            { label: "Reservadas", number: type.quantityReserved, color: "bg-amber-400" },
            { label: "Disponibles", number: type.quantityAvailable, color: "bg-neutral-200" },
            { label: "No liberadas", number: other, color: "bg-neutral-500" },
        ].filter(({ label, number }) => label !== "No liberadas" || number > 0),
    };
}

export function EventInventoryResults({ types }: { types: Sales["ticketTypes"] }) {
    const [availability, setAvailability] = useState("all");
    const [ticket, setTicket] = useState("all");
    const visible = types.filter(
        (type) =>
            (ticket === "all" || String(type.id) === ticket) &&
            (availability === "all" ||
                (availability === "available"
                    ? type.quantityAvailable > 0
                    : type.quantityAvailable <= 0))
    );
    const capacity = visible.reduce((sum, type) => sum + type.quantityTotal, 0);
    const openSeats = visible.reduce((sum, type) => sum + type.quantityAvailable, 0);
    const acquired = visible.reduce(
        (sum, type) => sum + type.quantityPaid + (type.quantityDoor ?? 0),
        0
    );

    return (
        <section
            className="min-w-0 space-y-5 rounded-lg border border-neutral-200 bg-white p-4 sm:p-5"
            aria-labelledby="event-inventory-heading"
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <h3
                    id="event-inventory-heading"
                    className="flex items-center gap-2.5 text-lg font-semibold tracking-tight"
                >
                    <Ticket className="text-meevent-ink size-5" aria-hidden="true" />
                    Cupos por tipo de entrada
                </h3>
                {types.length > 0 && (
                    <div className="grid w-full gap-2 sm:w-auto sm:grid-cols-[11rem_10rem]">
                        <Select value={ticket} onValueChange={setTicket}>
                            <SelectTrigger
                                aria-label="Filtrar por tipo de entrada"
                                className="h-9 w-full rounded-md border border-neutral-200 bg-white px-3 text-sm focus-visible:ring-2"
                            >
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todos los tipos</SelectItem>
                                {types.map(({ id, name }) => (
                                    <SelectItem key={id} value={String(id)}>
                                        {name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Select value={availability} onValueChange={setAvailability}>
                            <SelectTrigger
                                aria-label="Filtrar por disponibilidad"
                                className="h-9 w-full rounded-md border border-neutral-200 bg-white px-3 text-sm focus-visible:ring-2"
                            >
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Cualquier cupo</SelectItem>
                                <SelectItem value="available">Con cupo</SelectItem>
                                <SelectItem value="unavailable">Sin cupo</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                )}
            </div>
            {visible.length ? (
                <>
                    <dl className="grid grid-cols-3 gap-3 border-y border-neutral-200 py-3 sm:gap-6">
                        {[
                            ["Cupo total", capacity],
                            ["Adquiridas", acquired],
                            ["Disponibles", openSeats],
                        ].map(([label, value]) => (
                            <div key={label}>
                                <dt className="text-xs text-neutral-600 sm:text-sm">{label}</dt>
                                <dd className="mt-0.5 text-lg font-semibold tabular-nums sm:text-2xl">
                                    {integer.format(Number(value))}
                                </dd>
                            </div>
                        ))}
                    </dl>
                    <ul
                        aria-label="Cupos por tipo de entrada"
                        className="divide-y divide-neutral-100"
                    >
                        {visible.map((type) => {
                            const { acquired, segments } = ticketMix(type);
                            const total = Math.max(
                                type.quantityTotal,
                                segments.reduce((sum, segment) => sum + segment.number, 0)
                            );
                            return (
                                <li key={type.id} className="space-y-2.5 py-3 first:pt-0 last:pb-0">
                                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                                        <h4 className="min-w-0 text-sm font-semibold wrap-anywhere">
                                            {type.name}
                                        </h4>
                                        <p className="text-sm text-neutral-600 tabular-nums">
                                            {integer.format(acquired)} de{" "}
                                            {integer.format(type.quantityTotal)} adquiridas
                                            {type.quantityTotal > 0 && (
                                                <strong className="text-meevent-ink ml-2 font-semibold">
                                                    {percent.format(acquired / type.quantityTotal)}
                                                </strong>
                                            )}
                                        </p>
                                    </div>
                                    {total > 0 && (
                                        <div
                                            aria-hidden="true"
                                            className="h-2.5 overflow-hidden rounded-full bg-neutral-200"
                                        >
                                            <ResultBarFill className="flex">
                                                {segments.map(({ label, number, color }) => (
                                                    <span
                                                        key={label}
                                                        className={cn("h-full", color)}
                                                        style={{
                                                            width: `${(number / total) * 100}%`,
                                                        }}
                                                    />
                                                ))}
                                            </ResultBarFill>
                                        </div>
                                    )}
                                    <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-600">
                                        {segments.map(({ label, number, color }) => (
                                            <div
                                                key={label}
                                                className="flex items-baseline gap-1.5"
                                            >
                                                <dt className="flex items-center gap-1.5">
                                                    <span
                                                        aria-hidden="true"
                                                        className={cn("size-2 rounded-full", color)}
                                                    />
                                                    {label}
                                                </dt>
                                                <dd className="font-medium text-neutral-900 tabular-nums">
                                                    {integer.format(number)}
                                                </dd>
                                            </div>
                                        ))}
                                    </dl>
                                </li>
                            );
                        })}
                    </ul>
                </>
            ) : (
                <JourneyEmpty
                    title={
                        types.length
                            ? "No hay tipos de entrada con este filtro"
                            : "Aún no hay tipos de entrada"
                    }
                />
            )}
        </section>
    );
}
