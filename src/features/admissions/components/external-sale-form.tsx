"use client";

import { useId, useState, type ComponentProps } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/shared/components/ui/input";
import { ScanLine, Ticket } from "lucide-react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/shared/components/ui/select";
import { Button } from "@/shared/components/ui/button";
import { Plus } from "lucide-react";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/shared/components/ui/sheet";
import { recordSale } from "../actions/admissions.actions";
import { assistedOrderHref } from "@/features/organizer/lib/order-detail-path";
import { saleLimits } from "../contracts";
import { Mutation, useRetryIdentifier } from "./mutation";
import type { z } from "zod";
import type { formFieldSchema, ticketSchema } from "@/features/events/schemas/workflow.schemas";

type Question = z.infer<typeof formFieldSchema>;
type TicketOption = Pick<z.infer<typeof ticketSchema>, "id" | "name" | "quantityAvailable">;
const saleModes = [
    {
        value: "assisted",
        label: "Venta asistida",
        description: "Entrega entradas individuales o registra el ingreso.",
        icon: Ticket,
    },
    {
        value: "door",
        label: "Venta rápida en puerta",
        description: "Descuenta cupo y registra la asistencia en el momento.",
        icon: ScanLine,
    },
] as const;

function OptionalQuestion({ question }: { question: Question }) {
    const name = `answer:${question.key}`;
    if (question.type === "multiselect")
        return (
            <fieldset className="space-y-2">
                <legend className="text-sm">{question.label}</legend>
                {question.options?.map((option) => (
                    <label className="flex gap-2 text-sm" key={option}>
                        <input type="checkbox" name={name} value={option} />
                        {option}
                    </label>
                ))}
            </fieldset>
        );
    return (
        <label className="block space-y-1 text-sm">
            {question.label}
            {question.type === "select" || question.type === "checkbox" ? (
                <select
                    className="block h-9 w-full max-w-xs rounded-md border border-neutral-300 bg-white px-2"
                    name={name}
                >
                    <option value="">Omitir</option>
                    {question.type === "checkbox" ? (
                        <>
                            <option value="true">Sí</option>
                            <option value="false">No</option>
                        </>
                    ) : (
                        question.options?.map((option) => <option key={option}>{option}</option>)
                    )}
                </select>
            ) : (
                <Input
                    name={name}
                    className={question.type === "number" ? "block max-w-36" : "block max-w-md"}
                    type={question.type}
                    step={question.type === "number" ? "any" : undefined}
                    min={question.minValue ?? undefined}
                    max={question.maxValue ?? undefined}
                    maxLength={500}
                />
            )}
        </label>
    );
}

function answersFrom(data: FormData, questions: Question[]) {
    const answers: Record<string, string | boolean | number | string[]> = {};
    for (const question of questions) {
        const values = data
            .getAll(`answer:${question.key}`)
            .map(String)
            .filter((value) => value.trim());
        const [first] = values;
        if (first === undefined) continue;
        if (question.type === "multiselect") answers[question.key] = values;
        else if (question.type === "number") answers[question.key] = Number(first);
        else if (question.type === "checkbox") answers[question.key] = first === "true";
        else answers[question.key] = first;
    }
    return Object.keys(answers).length ? JSON.stringify(answers) : "";
}

export function ExternalSaleRegistration(
    props: Omit<ComponentProps<typeof ExternalSaleForm>, "onRecorded">
) {
    const [open, setOpen] = useState(false);
    const router = useRouter();
    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                <Button className="bg-meevent-ink hover:bg-meevent-ink/90">
                    <Plus className="size-4" aria-hidden="true" /> Registrar venta externa
                </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-2xl">
                <SheetHeader className="border-b border-neutral-200 px-4 py-5 pr-12 sm:px-6">
                    <SheetTitle className="text-xl">Registrar venta externa</SheetTitle>
                    <SheetDescription>
                        Registra un cobro que ya recibiste fuera de Meevent.
                    </SheetDescription>
                </SheetHeader>
                <div className="space-y-4 px-4 py-5 sm:px-6">
                    <ExternalSaleForm
                        {...props}
                        onRecorded={(href) => {
                            setOpen(false);
                            router.push(href);
                        }}
                    />
                </div>
            </SheetContent>
        </Sheet>
    );
}

function ExternalSaleForm({
    eventId,
    types,
    questions,
    onRecorded,
}: {
    eventId: number;
    types: TicketOption[];
    questions: Question[];
    onRecorded: (href: string) => void;
}) {
    const [mode, setMode] = useState<"door" | "assisted">("assisted");
    const ticketFieldId = useId();
    const retry = useRetryIdentifier();
    const firstAvailable = types.find((type) => type.quantityAvailable > 0);
    if (!firstAvailable)
        return (
            <p className="rounded-xl bg-neutral-50 p-4 text-sm text-neutral-600">
                No hay tipos de entrada activos con cupo para registrar ventas.
            </p>
        );
    return (
        <>
            <Mutation
                label="Registrar venta externa"
                intent="primary"
                feedback="toast"
                submitClassName="ml-auto flex rounded-md"
                success="Venta registrada. El stock ya fue actualizado."
                submit={async (data) => {
                    const value = (field: string) => String(data.get(field) ?? "").trim();
                    const payload = {
                        type: mode,
                        ticketTypeId: Number(value("ticketTypeId")),
                        quantity: Number(value("quantity")),
                        amount: value("amount"),
                        checkInNow: data.has("checkInNow"),
                        buyerEmail: value("buyerEmail"),
                        buyerFullName: value("buyerFullName"),
                        answers: answersFrom(data, questions),
                    };
                    const result = await recordSale(eventId, {
                        ...payload,
                        requestId: retry.forPayload(payload),
                    });
                    if (result.data) {
                        retry.clear();
                        onRecorded(
                            result.data.assisted
                                ? assistedOrderHref(
                                      eventId,
                                      result.data.sale.orderNumber,
                                      result.data.sale.id
                                  )
                                : `/organizador/eventos/${eventId}/pedidos?vista=puerta#ventas-rapidas`
                        );
                    }
                    return result;
                }}
            >
                <fieldset className="grid gap-3 sm:grid-cols-2">
                    <legend className="mb-2 text-sm font-semibold">Modalidad</legend>
                    {saleModes.map(({ value, label, description, icon: Icon }) => (
                        <label
                            key={value}
                            className="has-[:checked]:border-meevent-ink flex cursor-pointer gap-2.5 rounded-lg border p-3 has-[:checked]:bg-rose-50/70"
                        >
                            <input
                                className="accent-meevent-ink mt-1 size-4 shrink-0"
                                type="radio"
                                name="saleMode"
                                value={value}
                                checked={mode === value}
                                onChange={() => setMode(value)}
                            />
                            <span className="space-y-1">
                                <span className="flex items-center gap-2 text-sm font-semibold">
                                    <Icon className="text-meevent-ink size-4" aria-hidden="true" />
                                    {label}
                                </span>
                                <span className="block text-sm leading-5 text-neutral-600">
                                    {description}
                                </span>
                            </span>
                        </label>
                    ))}
                </fieldset>
                <div className="grid grid-cols-2 items-start gap-3 border-t border-neutral-200 pt-4 sm:grid-cols-[minmax(0,1fr)_7rem_8rem]">
                    <div className="col-span-2 min-w-0 space-y-1.5 sm:col-span-1">
                        <label htmlFor={ticketFieldId} className="text-sm font-medium">
                            Tipo de entrada
                        </label>
                        <Select
                            key={firstAvailable.id}
                            name="ticketTypeId"
                            defaultValue={String(firstAvailable.id)}
                            required
                        >
                            <SelectTrigger
                                id={ticketFieldId}
                                className="border-input focus-visible:ring-ring/50 h-10 rounded-md border bg-white px-3 text-sm focus-visible:ring-2"
                            >
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {types.map((type) => (
                                    <SelectItem
                                        key={type.id}
                                        value={String(type.id)}
                                        disabled={type.quantityAvailable <= 0}
                                    >
                                        {type.name} · {type.quantityAvailable} disponibles
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <label className="block space-y-1.5 text-sm font-medium">
                        Cantidad
                        <Input
                            name="quantity"
                            className="h-10"
                            type="number"
                            min={1}
                            max={saleLimits[mode].quantity}
                            defaultValue={1}
                            required
                        />
                        <span className="block text-xs font-normal text-neutral-600">
                            Máx. {saleLimits[mode].quantity.toLocaleString("es-PE")}
                        </span>
                    </label>
                    <label className="block space-y-1.5 text-sm font-medium">
                        Total cobrado (S/)
                        <Input
                            name="amount"
                            className="h-10"
                            inputMode="decimal"
                            placeholder="0,00"
                            required
                        />
                    </label>
                </div>
                {mode === "assisted" && (
                    <>
                        <label className="flex items-center gap-2 py-1 text-sm">
                            <input type="checkbox" name="checkInNow" /> Marcar el ingreso ahora
                        </label>
                        <details
                            className="rounded-md border border-neutral-200"
                            onInvalidCapture={(event) => {
                                event.currentTarget.open = true;
                            }}
                        >
                            <summary className="cursor-pointer px-3 py-2.5 text-sm font-medium">
                                Datos del comprador{" "}
                                <span className="text-xs font-normal text-neutral-600">
                                    (opcional)
                                </span>
                            </summary>
                            <div className="grid gap-3 border-t border-neutral-200 p-3 sm:grid-cols-2">
                                <label className="block space-y-1 text-sm">
                                    Nombre del comprador
                                    <Input name="buyerFullName" maxLength={150} />
                                </label>
                                <label className="block space-y-1 text-sm">
                                    Correo para enviar las entradas
                                    <Input name="buyerEmail" type="email" maxLength={150} />
                                </label>
                            </div>
                        </details>
                        {questions.length > 0 && (
                            <details
                                className="rounded-md border border-neutral-200"
                                onInvalidCapture={(event) => {
                                    event.currentTarget.open = true;
                                }}
                            >
                                <summary className="cursor-pointer px-3 py-2.5 text-sm font-medium">
                                    Preguntas del evento{" "}
                                    <span className="text-xs font-normal text-neutral-600">
                                        (opcional)
                                    </span>
                                </summary>
                                <div className="grid gap-3 border-t border-neutral-200 p-3 sm:grid-cols-2">
                                    {questions.map((question) => (
                                        <OptionalQuestion key={question.key} question={question} />
                                    ))}
                                </div>
                            </details>
                        )}
                    </>
                )}
            </Mutation>
        </>
    );
}
