"use client";

import { formatISO, isValid, parseISO, setMonth, setYear } from "date-fns";
import { es } from "date-fns/locale";
import { CalendarDays, Clock3 } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { useDayPicker, type DropdownProps } from "react-day-picker";

import { Button } from "@/shared/components/ui/button";
import { Calendar } from "@/shared/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/components/ui/popover";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/shared/components/ui/select";
import { cn } from "@/shared/lib/utils";

const displayDate = new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
});

const shortMonth = new Intl.DateTimeFormat("es-PE", { month: "short" });
const longMonth = new Intl.DateTimeFormat("es-PE", { month: "long" });
const hours = Array.from({ length: 24 }, (_, index) => String(index).padStart(2, "0"));
const minutes = Array.from({ length: 60 }, (_, index) => String(index).padStart(2, "0"));

function BirthCalendarSelect({
    options,
    value,
    disabled,
    part,
}: DropdownProps & { part: "month" | "year" }) {
    const { months, goToMonth } = useDayPicker();
    const visibleMonth = months[0].date;
    const isMonth = part === "month";

    return (
        <Select
            value={String(value)}
            disabled={disabled}
            onValueChange={(next) => {
                const change = isMonth ? setMonth : setYear;
                goToMonth(change(visibleMonth, Number(next)));
            }}
        >
            <SelectTrigger
                aria-label={isMonth ? "Mes" : "Año"}
                className={cn(
                    "focus-visible:ring-meevent-primary/40 h-8 gap-1 rounded-md border border-rose-100 bg-rose-50/60 px-1.5 text-sm font-medium text-neutral-800 capitalize focus-visible:ring-2 [&>span]:shrink-0 [&>svg]:size-3",
                    isMonth ? "w-[5.25rem]" : "w-20 tabular-nums"
                )}
            >
                <SelectValue>{isMonth ? shortMonth.format(visibleMonth) : value}</SelectValue>
            </SelectTrigger>
            <SelectContent className="max-h-60">
                {options?.map((option) => (
                    <SelectItem
                        key={option.value}
                        value={String(option.value)}
                        disabled={option.disabled}
                        className="py-1.5 capitalize"
                    >
                        {option.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

function BirthMonthSelect(props: DropdownProps) {
    return <BirthCalendarSelect {...props} part="month" />;
}

function BirthYearSelect(props: DropdownProps) {
    return <BirthCalendarSelect {...props} part="year" />;
}

function parseDay(value: string | undefined) {
    if (!value) return undefined;
    const date = parseISO(value.slice(0, 10));
    return isValid(date) ? date : undefined;
}

type DatePickerProps = Pick<
    ComponentProps<typeof Button>,
    "id" | "ref" | "disabled" | "aria-invalid" | "aria-describedby" | "className"
> & {
    label: string;
    value: string;
    onChange: (value: string) => void;
    min?: string;
    max?: string;
    withTime?: boolean;
    birthDate?: boolean;
};

export function DatePicker({
    label,
    value,
    onChange,
    min,
    max,
    withTime = false,
    birthDate = false,
    className,
    ...triggerProps
}: DatePickerProps) {
    const [open, setOpen] = useState(false);
    const [draftDate, setDraftDate] = useState<string>();
    const [draftHour, setDraftHour] = useState("");
    const [draftMinute, setDraftMinute] = useState("");
    const draftTime = draftHour && draftMinute ? `${draftHour}:${draftMinute}` : "";
    const selected = parseDay(value);
    const minDay = parseDay(min);
    const maxDay = parseDay(max);
    const draft = draftDate && draftTime ? draftDate + "T" + draftTime : "";
    const fromTime = draftDate === min?.slice(0, 10) ? min?.slice(11, 16) || undefined : undefined;
    const toTime = draftDate === max?.slice(0, 10) ? max?.slice(11, 16) || undefined : undefined;
    const validDraft = draft && (!min || draft >= min) && (!max || draft <= max);

    function commit(nextValue: string) {
        onChange(nextValue);
        setOpen(false);
    }

    return (
        <Popover
            open={open && !triggerProps.disabled}
            onOpenChange={(nextOpen) => {
                if (nextOpen) {
                    setDraftDate(value.slice(0, 10) || undefined);
                    setDraftHour(value.slice(11, 13));
                    setDraftMinute(value.slice(14, 16));
                }
                setOpen(nextOpen);
            }}
        >
            <PopoverTrigger asChild>
                <Button
                    {...triggerProps}
                    variant="outline"
                    className={cn(
                        "min-h-10 w-full min-w-0 justify-start gap-2 px-3 text-left font-normal aria-invalid:border-red-500",
                        !selected && "text-neutral-600",
                        className
                    )}
                >
                    <CalendarDays aria-hidden="true" className="text-meevent-ink size-4 shrink-0" />
                    <span className="truncate">
                        {selected
                            ? displayDate.format(selected) +
                              (withTime && value.slice(11, 16) ? " · " + value.slice(11, 16) : "")
                            : withTime
                              ? "Selecciona fecha y hora"
                              : "Selecciona una fecha"}
                    </span>
                </Button>
            </PopoverTrigger>
            <PopoverContent
                align="start"
                sideOffset={6}
                aria-label={label}
                className="w-auto max-w-[calc(100vw-1rem)] gap-0 rounded-xl border-neutral-200 p-0 shadow-lg"
            >
                <Calendar
                    mode="single"
                    locale={es}
                    fixedWeeks={false}
                    className="p-2.5"
                    classNames={{
                        month: "flex w-full flex-col gap-2",
                        week: "mt-0.5 flex w-full",
                        dropdowns: "flex h-8 w-full items-center justify-center gap-1.5",
                        day_button: "h-8 p-0",
                    }}
                    components={
                        birthDate
                            ? { MonthsDropdown: BirthMonthSelect, YearsDropdown: BirthYearSelect }
                            : undefined
                    }
                    showOutsideDays={false}
                    selected={withTime ? parseDay(draftDate) : selected}
                    defaultMonth={
                        selected &&
                        (!minDay || selected >= minDay) &&
                        (!maxDay || selected <= maxDay)
                            ? selected
                            : (maxDay ?? minDay)
                    }
                    startMonth={minDay}
                    endMonth={maxDay}
                    captionLayout={birthDate ? "dropdown" : "label"}
                    reverseYears={birthDate}
                    disabled={[
                        ...(minDay ? [{ before: minDay }] : []),
                        ...(maxDay ? [{ after: maxDay }] : []),
                    ]}
                    labels={{
                        labelNext: () => "Mes siguiente",
                        labelPrevious: () => "Mes anterior",
                        labelMonthDropdown: () => "Mes",
                        labelYearDropdown: () => "Año",
                    }}
                    formatters={{
                        formatMonthDropdown: (date) => longMonth.format(date),
                    }}
                    onSelect={(day) => {
                        if (!day) return;
                        const date = formatISO(day, { representation: "date" });
                        if (withTime) setDraftDate(date);
                        else commit(date);
                    }}
                />
                {(withTime || value) && (
                    <div
                        className={cn(
                            "space-y-3 border-t border-neutral-100 p-3",
                            birthDate && "px-2.5 py-1"
                        )}
                    >
                        {withTime && (
                            <div className="space-y-2">
                                <div className="flex items-center justify-between gap-2 text-xs text-neutral-600">
                                    <span className="flex items-center gap-1.5">
                                        <Clock3 className="size-3.5" aria-hidden="true" />
                                        Hora de Lima
                                    </span>
                                    <span>24 horas</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Select value={draftHour} onValueChange={setDraftHour}>
                                        <SelectTrigger
                                            aria-label="Hora"
                                            className="focus-visible:ring-meevent-primary/40 h-10 flex-1 rounded-lg border border-neutral-200 bg-neutral-50 px-3 text-sm tabular-nums focus-visible:ring-2"
                                        >
                                            <SelectValue placeholder="Hora" />
                                        </SelectTrigger>
                                        <SelectContent className="max-h-56 min-w-20">
                                            {hours.map((hour) => (
                                                <SelectItem
                                                    key={hour}
                                                    value={hour}
                                                    disabled={
                                                        Boolean(
                                                            fromTime && hour < fromTime.slice(0, 2)
                                                        ) ||
                                                        Boolean(toTime && hour > toTime.slice(0, 2))
                                                    }
                                                    className="py-2 tabular-nums"
                                                >
                                                    {hour}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <span className="text-neutral-400" aria-hidden="true">
                                        :
                                    </span>
                                    <Select
                                        value={draftMinute}
                                        onValueChange={setDraftMinute}
                                        disabled={!draftHour}
                                    >
                                        <SelectTrigger
                                            aria-label="Minutos"
                                            className="focus-visible:ring-meevent-primary/40 h-10 flex-1 rounded-lg border border-neutral-200 bg-neutral-50 px-3 text-sm tabular-nums focus-visible:ring-2"
                                        >
                                            <SelectValue placeholder="Minutos" />
                                        </SelectTrigger>
                                        <SelectContent className="max-h-56 min-w-20">
                                            {minutes.map((minute) => (
                                                <SelectItem
                                                    key={minute}
                                                    value={minute}
                                                    disabled={
                                                        Boolean(
                                                            fromTime &&
                                                            `${draftHour}:${minute}` < fromTime
                                                        ) ||
                                                        Boolean(
                                                            toTime &&
                                                            `${draftHour}:${minute}` > toTime
                                                        )
                                                    }
                                                    className="py-2 tabular-nums"
                                                >
                                                    {minute}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        )}
                        {withTime && draft && !validDraft && (
                            <p role="status" className="max-w-56 text-xs text-red-700">
                                Elige una fecha y hora dentro del intervalo permitido.
                            </p>
                        )}
                        <div className="flex flex-wrap justify-end gap-2">
                            {value && (
                                <Button variant="ghost" size="sm" onClick={() => commit("")}>
                                    Limpiar
                                </Button>
                            )}
                            {withTime && (
                                <Button
                                    size="sm"
                                    disabled={!validDraft}
                                    onClick={() => commit(draft)}
                                >
                                    Aplicar
                                </Button>
                            )}
                        </div>
                    </div>
                )}
            </PopoverContent>
        </Popover>
    );
}
