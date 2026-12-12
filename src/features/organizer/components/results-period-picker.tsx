"use client";

import { CalendarRange, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/shared/components/ui/button";
import {
    Popover,
    PopoverContent,
    PopoverTitle,
    PopoverTrigger,
} from "@/shared/components/ui/popover";
import { cn } from "@/shared/lib/utils";

const dateOptions = { timeZone: "UTC" } as const;
const monthName = new Intl.DateTimeFormat("es-PE", { ...dateOptions, month: "short" });
const monthYear = new Intl.DateTimeFormat("es-PE", {
    ...dateOptions,
    month: "long",
    year: "numeric",
});
const firstYear = 1900;
const lastYear = 9999;

function asDate(value: string) {
    return new Date(`${value}-01T00:00:00Z`);
}

function shiftMonth(value: string, offset: number) {
    const date = asDate(value);
    date.setUTCMonth(date.getUTCMonth() + offset);
    return date.toISOString().slice(0, 7);
}

function MonthPicker({
    label,
    value,
    disabled,
    onSelect,
}: {
    label: string;
    value: string;
    disabled: boolean;
    onSelect: (month: string) => void;
}) {
    const [open, setOpen] = useState(false);
    const [year, setYear] = useState(Number(value.slice(0, 4)));
    const formattedMonth = monthYear.format(asDate(value));

    return (
        <div className="min-w-0 space-y-1.5">
            <p className="text-sm font-medium">{label}</p>
            <Popover
                open={open}
                onOpenChange={(next) => {
                    if (next) setYear(Number(value.slice(0, 4)));
                    setOpen(next);
                }}
            >
                <PopoverTrigger asChild>
                    <Button
                        type="button"
                        variant="outline"
                        disabled={disabled}
                        aria-label={`${label}, ${formattedMonth}`}
                        className="w-full justify-start text-left font-normal"
                    >
                        <CalendarRange className="text-meevent-ink" aria-hidden="true" />
                        <span className="min-w-0 flex-1 truncate first-letter:uppercase">
                            {formattedMonth}
                        </span>
                        <ChevronDown aria-hidden="true" className="text-neutral-500" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent
                    align="start"
                    aria-label={`Seleccionar mes de ${label.toLowerCase()}`}
                    className="w-64 p-3"
                >
                    <div className="mb-2 flex items-center justify-between">
                        <Button
                            variant="ghost"
                            size="sm"
                            className="size-9 p-0"
                            aria-label="Año anterior"
                            disabled={year <= firstYear}
                            onClick={() => setYear(year - 1)}
                        >
                            <ChevronLeft aria-hidden="true" />
                        </Button>
                        <PopoverTitle aria-live="polite" className="tabular-nums">
                            {year}
                        </PopoverTitle>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="size-9 p-0"
                            aria-label="Año siguiente"
                            disabled={year >= lastYear}
                            onClick={() => setYear(year + 1)}
                        >
                            <ChevronRight aria-hidden="true" />
                        </Button>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                        {Array.from({ length: 12 }, (_, index) => {
                            const month = `${year}-${String(index + 1).padStart(2, "0")}`;
                            return (
                                <Button
                                    key={month}
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    aria-pressed={month === value}
                                    aria-label={monthYear.format(asDate(month))}
                                    className={cn(
                                        "capitalize",
                                        month === value &&
                                            "text-meevent-ink bg-rose-50 hover:bg-rose-100"
                                    )}
                                    onClick={() => {
                                        setOpen(false);
                                        onSelect(month);
                                    }}
                                >
                                    {monthName.format(asDate(month))}
                                </Button>
                            );
                        })}
                    </div>
                </PopoverContent>
            </Popover>
        </div>
    );
}

export function ResultsPeriodPicker({ from, to }: { from: string; to: string }) {
    const router = useRouter();
    const [pending, startTransition] = useTransition();

    function select(edge: "from" | "to", month: string) {
        const range = { from, to, [edge]: month };
        if (edge === "from") {
            if (range.to < month) range.to = month;
            else if (month < shiftMonth(range.to, -11)) range.to = shiftMonth(month, 11);
        } else {
            if (range.from > month) range.from = month;
            else if (range.from < shiftMonth(month, -11)) range.from = shiftMonth(month, -11);
        }
        startTransition(() => {
            router.replace(`/organizador/resultados?${new URLSearchParams(range)}`, {
                scroll: false,
            });
        });
    }

    return (
        <fieldset
            className="grid gap-3 rounded-lg border border-neutral-200 bg-white p-4 sm:grid-cols-2"
            aria-busy={pending}
        >
            <legend className="sr-only">Periodo de resultados</legend>
            <MonthPicker
                label="Desde"
                value={from}
                disabled={pending}
                onSelect={(month) => select("from", month)}
            />
            <MonthPicker
                label="Hasta"
                value={to}
                disabled={pending}
                onSelect={(month) => select("to", month)}
            />
            {pending && (
                <p role="status" className="sr-only">
                    Actualizando resultados…
                </p>
            )}
        </fieldset>
    );
}
