"use client";

import { useId, useState, type FormEvent } from "react";
import type { z } from "zod";

import { amountInCents, soles } from "@/features/admissions/lib/view";
import { toPeruDateTimeInput } from "@/features/events/lib/event-date-time";
import {
    MAX_TICKET_PRICE_CENTS,
    ticketInputSchema,
    type TicketType,
} from "@/features/events/schemas/workflow.schemas";
import { Field } from "@/features/events/components/workflow-controls";
import { toast } from "sonner";
import { FormField } from "@/shared/components/forms/form-field";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/shared/components/ui/accordion";
import { Button } from "@/shared/components/ui/button";
import { DatePicker } from "@/shared/components/ui/date-picker";
import { Input } from "@/shared/components/ui/input";
import { Spinner } from "@/shared/components/ui/spinner";
import { Textarea } from "@/shared/components/ui/textarea";

export type TicketInput = z.infer<typeof ticketInputSchema>;

export type TicketEditorMode =
    | { kind: "create" }
    | { kind: "edit" | "duplicate"; ticket: TicketType };

function ticketValues(mode: TicketEditorMode) {
    const ticket = mode.kind === "create" ? undefined : mode.ticket;
    const copySuffix = " (copia)";
    return {
        name:
            mode.kind === "duplicate"
                ? mode.ticket.name.slice(0, 100 - copySuffix.length).trimEnd() + copySuffix
                : (ticket?.name ?? ""),
        price: ticket ? (ticket.priceCents / 100).toFixed(2) : "",
        quantityTotal: ticket ? String(ticket.quantityTotal) : "",
        maxPerOrder: String(ticket?.maxPerOrder ?? 0),
        salesStartAt: toPeruDateTimeInput(ticket?.salesStartAt ?? null),
        salesEndAt: toPeruDateTimeInput(ticket?.salesEndAt ?? null),
        description: ticket?.description ?? "",
    };
}

function saleDate(
    value: string,
    initial: string,
    original: string | null | undefined,
    keepSavedDate: boolean
) {
    if (!value) return keepSavedDate ? (original ?? undefined) : undefined;
    if (value === initial) return original ?? undefined;
    return value + (value.length === 16 ? ":00" : "") + "-05:00";
}

function TicketSaleDate({
    label,
    value,
    onChange,
    disabled,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    disabled: boolean;
}) {
    const id = useId();
    return (
        <FormField id={id} label={label} optional>
            <DatePicker
                id={id}
                label={label}
                withTime
                value={value}
                onChange={onChange}
                disabled={disabled}
            />
        </FormField>
    );
}

export function TicketTypeEditor({
    mode,
    readOnly,
    capacityOnly,
    pending,
    toastId,
    onSave,
    onClose,
}: {
    mode: TicketEditorMode;
    readOnly: boolean;
    capacityOnly: boolean;
    pending: boolean;
    toastId: string;
    onSave(input: TicketInput): void;
    onClose(): void;
}) {
    const priceId = useId();
    const buyerLimitHelpId = useId();
    const [initial] = useState(() => ticketValues(mode));
    const [values, setValues] = useState(initial);
    const ticket = mode.kind === "create" ? undefined : mode.ticket;
    const creating = mode.kind !== "edit";
    const lockedDetails = readOnly || capacityOnly;
    const priceCents = amountInCents(values.price.replace(/(\d)[.,]$/, "$1"));
    const priceError =
        priceCents !== null && priceCents > MAX_TICKET_PRICE_CENTS
            ? "El precio máximo es " + soles(MAX_TICKET_PRICE_CENTS) + "."
            : undefined;
    const changed =
        Number(values.quantityTotal) !== Number(initial.quantityTotal) ||
        Number(values.maxPerOrder) !== Number(initial.maxPerOrder) ||
        (!lockedDetails &&
            (values.name.trim() !== initial.name.trim() ||
                priceCents !== ticket?.priceCents ||
                values.description !== initial.description ||
                Boolean(values.salesStartAt && values.salesStartAt !== initial.salesStartAt) ||
                Boolean(values.salesEndAt && values.salesEndAt !== initial.salesEndAt)));

    function setField(field: keyof typeof values, value: string) {
        setValues((current) => ({ ...current, [field]: value }));
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending || readOnly || (!creating && !changed)) return;

        if (values.name.trim().length < 3) {
            toast.error("Ingresa un nombre de al menos 3 caracteres.", { id: toastId });
            return;
        }
        if (priceCents === null || priceError) {
            toast.error(priceError ?? "Ingresa un precio en soles con hasta dos decimales.", {
                id: toastId,
            });
            return;
        }
        const maxPerOrder = Number(values.maxPerOrder);
        if (!Number.isInteger(maxPerOrder) || maxPerOrder < 0 || maxPerOrder > 10) {
            toast.error("En Más opciones, escribe 0 para sin límite o un máximo entre 1 y 10.", {
                id: toastId,
            });
            return;
        }

        const parsed = ticketInputSchema.safeParse({
            name: values.name,
            description: values.description,
            priceCents,
            quantityTotal: Number(values.quantityTotal),
            maxPerOrder,
            ...(capacityOnly
                ? {}
                : {
                      salesStartAt: saleDate(
                          values.salesStartAt,
                          initial.salesStartAt,
                          ticket?.salesStartAt,
                          !creating
                      ),
                      salesEndAt: saleDate(
                          values.salesEndAt,
                          initial.salesEndAt,
                          ticket?.salesEndAt,
                          !creating
                      ),
                  }),
        });
        if (!parsed.success) {
            toast.error(parsed.error.issues[0]?.message ?? "Revisa la información de la entrada.", {
                id: toastId,
            });
            return;
        }
        onSave(parsed.data);
    }

    return (
        <form
            method="post"
            onSubmit={submit}
            aria-busy={pending}
            className="flex min-h-0 flex-1 flex-col"
        >
            <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4 sm:px-6">
                <fieldset disabled={pending || readOnly} className="min-w-0 space-y-4">
                    <Field label="Nombre">
                        <Input
                            name="name"
                            required
                            minLength={3}
                            maxLength={100}
                            value={values.name}
                            placeholder="Ej. Entrada general"
                            onChange={(event) => setField("name", event.target.value)}
                            disabled={lockedDetails}
                        />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <FormField
                            id={priceId}
                            label="Precio en soles"
                            hint="Ingresa 0 si es gratuita."
                            error={priceError}
                        >
                            <div className="relative">
                                <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-neutral-500"
                                >
                                    S/
                                </span>
                                <Input
                                    id={priceId}
                                    inputMode="decimal"
                                    className="pl-9 tabular-nums"
                                    placeholder="0.00"
                                    required
                                    value={values.price}
                                    onFocus={(event) => {
                                        if (priceCents === 0) event.currentTarget.select();
                                    }}
                                    onChange={(event) => {
                                        const value = event.target.value;
                                        if (/^\d{0,7}(?:[.,]\d{0,2})?$/.test(value)) {
                                            setField("price", value.replace(/^([.,])/, "0$1"));
                                        }
                                    }}
                                    onBlur={() => {
                                        if (priceCents !== null)
                                            setField("price", (priceCents / 100).toFixed(2));
                                    }}
                                    aria-invalid={Boolean(priceError)}
                                    aria-describedby={priceId + (priceError ? "-error" : "-hint")}
                                    disabled={lockedDetails}
                                />
                            </div>
                        </FormField>
                        <Field label="Cupo total">
                            <Input
                                name="quantityTotal"
                                type="number"
                                required
                                min={1}
                                max={5000}
                                step={1}
                                placeholder="Ej. 100"
                                value={values.quantityTotal}
                                onChange={(event) => setField("quantityTotal", event.target.value)}
                            />
                        </Field>
                    </div>
                </fieldset>
                <Accordion
                    type="single"
                    collapsible
                    defaultValue={
                        mode.kind === "duplicate" && (initial.salesStartAt || initial.salesEndAt)
                            ? "options"
                            : undefined
                    }
                >
                    <AccordionItem value="options" className="border-t border-neutral-200">
                        <AccordionTrigger className="min-h-11 items-center px-1 py-2 text-neutral-700 hover:no-underline">
                            Más opciones
                        </AccordionTrigger>
                        <AccordionContent className="pt-2">
                            <fieldset disabled={pending || readOnly} className="min-w-0 space-y-4">
                                <div className="space-y-1">
                                    <Field label="Máximo por persona">
                                        <Input
                                            name="maxPerOrder"
                                            className="max-w-32"
                                            type="number"
                                            inputMode="numeric"
                                            required
                                            min={0}
                                            max={10}
                                            step={1}
                                            value={values.maxPerOrder}
                                            onChange={(event) =>
                                                setField("maxPerOrder", event.target.value)
                                            }
                                            aria-describedby={buyerLimitHelpId}
                                        />
                                    </Field>
                                    <p id={buyerLimitHelpId} className="text-xs text-neutral-600">
                                        0 = sin límite acumulado por persona para este tipo. Máximo
                                        10 por compra.
                                    </p>
                                </div>
                                <fieldset disabled={pending || lockedDetails} className="space-y-4">
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <TicketSaleDate
                                            label="Apertura de venta"
                                            value={values.salesStartAt}
                                            onChange={(value) => setField("salesStartAt", value)}
                                            disabled={pending || lockedDetails}
                                        />
                                        <TicketSaleDate
                                            label="Cierre de venta"
                                            value={values.salesEndAt}
                                            onChange={(value) => setField("salesEndAt", value)}
                                            disabled={pending || lockedDetails}
                                        />
                                    </div>
                                    {mode.kind === "edit" &&
                                        !lockedDetails &&
                                        (initial.salesStartAt || initial.salesEndAt) && (
                                            <p className="text-xs text-neutral-600">
                                                Dejar una fecha vacía conserva la fecha guardada.
                                            </p>
                                        )}
                                    <Field label="Descripción (opcional)">
                                        <Textarea
                                            name="description"
                                            rows={3}
                                            maxLength={255}
                                            value={values.description}
                                            onChange={(event) =>
                                                setField("description", event.target.value)
                                            }
                                        />
                                    </Field>
                                </fieldset>
                            </fieldset>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            </div>
            <div className="bg-background flex flex-wrap justify-end gap-2 border-t px-4 py-3 sm:px-6">
                <Button variant="outline" disabled={pending} onClick={onClose}>
                    {readOnly ? "Cerrar" : "Cancelar"}
                </Button>
                {!readOnly && (
                    <Button
                        type="submit"
                        disabled={pending || Boolean(priceError) || (!creating && !changed)}
                        className="bg-meevent-ink hover:bg-meevent-ink/90"
                    >
                        {pending && <Spinner aria-hidden="true" />}
                        {pending ? "Guardando…" : creating ? "Agregar entrada" : "Guardar cambios"}
                    </Button>
                )}
            </div>
        </form>
    );
}
