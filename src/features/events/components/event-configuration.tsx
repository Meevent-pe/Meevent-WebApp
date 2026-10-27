"use client";
import { useState } from "react";
import { eventWorkflowAction } from "@/features/events/actions/workflow.actions";
import {
    configurationEditable,
    type FormField,
    type TicketType,
} from "@/features/events/schemas/workflow.schemas";
import type { EventResponseDto } from "@/features/events/types/event-api.types";
import { toPeruDateTimeInput } from "@/features/events/lib/event-date-time";
import { MutationForm, Field } from "@/features/events/components/workflow-controls";
import { Input } from "@/shared/components/ui/input";
import { Button } from "@/shared/components/ui/button";
import { workflowLabel } from "@/features/events/lib/workflow-labels";

function TicketEditor({ event, ticket }: { event: EventResponseDto; ticket?: TicketType }) {
    const initial = configurationEditable(event);
    const blocked =
        event.reviewStatus === "IN_REVIEW" ||
        event.deletedAt !== null ||
        ["CANCELLED", "CLOSED"].includes(event.status) ||
        event.situation === "FINISHED";
    return (
        <div className="space-y-4 rounded-lg border p-4">
            {ticket && (
                <p className="text-sm">
                    {ticket.isActive
                        ? workflowLabel(ticket.salesStatus)
                        : "Desactivada (sin reactivación)"}{" "}
                    · Cupo: {ticket.quantityTotal} · Disponible: {ticket.quantityAvailable}
                </p>
            )}
            <MutationForm
                submit={ticket ? "Guardar entrada" : "Añadir tipo de entrada"}
                disabled={blocked || (!ticket && !initial)}
                action={async (data) => {
                    const start = String(data.get("salesStartAt") ?? "");
                    const end = String(data.get("salesEndAt") ?? "");
                    return eventWorkflowAction(event.id, {
                        kind: ticket ? "update-ticket" : "create-ticket",
                        ...(ticket ? { id: ticket.id } : {}),
                        data: {
                            name: initial ? String(data.get("name")) : ticket?.name,
                            description: initial
                                ? String(data.get("description"))
                                : (ticket?.description ?? ""),
                            priceCents: initial
                                ? Number(data.get("priceCents"))
                                : ticket?.priceCents,
                            quantityTotal: Number(data.get("quantityTotal")),
                            maxPerOrder: initial
                                ? Number(data.get("maxPerOrder"))
                                : ticket?.maxPerOrder,
                            ...(start
                                ? {
                                      salesStartAt: `${start.length === 16 ? start + ":00" : start}-05:00`,
                                  }
                                : {}),
                            ...(end
                                ? { salesEndAt: `${end.length === 16 ? end + ":00" : end}-05:00` }
                                : {}),
                        },
                    });
                }}
            >
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Nombre">
                        <Input
                            name="name"
                            required
                            minLength={3}
                            maxLength={100}
                            defaultValue={ticket?.name ?? ""}
                            disabled={!initial}
                        />
                    </Field>
                    <Field label="Precio en céntimos PEN (0 = gratis)">
                        <Input
                            name="priceCents"
                            type="number"
                            required
                            min={0}
                            max={100000}
                            step={1}
                            defaultValue={ticket?.priceCents ?? 0}
                            disabled={!initial}
                        />
                    </Field>
                    <Field label="Cupo total">
                        <Input
                            name="quantityTotal"
                            type="number"
                            required
                            min={1}
                            max={5000}
                            step={1}
                            defaultValue={ticket?.quantityTotal ?? 100}
                        />
                    </Field>
                    <Field label="Máximo por orden">
                        <Input
                            name="maxPerOrder"
                            type="number"
                            required
                            min={1}
                            max={10}
                            step={1}
                            defaultValue={ticket?.maxPerOrder ?? 2}
                            disabled={!initial}
                        />
                    </Field>
                    <Field label="Apertura opcional (Lima)">
                        <Input
                            name="salesStartAt"
                            type="datetime-local"
                            defaultValue={toPeruDateTimeInput(ticket?.salesStartAt ?? null)}
                            disabled={!initial}
                        />
                    </Field>
                    <Field label="Cierre opcional (Lima)">
                        <Input
                            name="salesEndAt"
                            type="datetime-local"
                            defaultValue={toPeruDateTimeInput(ticket?.salesEndAt ?? null)}
                            disabled={!initial}
                        />
                    </Field>
                </div>
                <Field label="Descripción">
                    <Input
                        name="description"
                        maxLength={255}
                        defaultValue={ticket?.description ?? ""}
                        disabled={!initial}
                    />
                </Field>
                {!initial && (
                    <p className="text-sm">
                        Después de la primera publicación solo se modifica el cupo. La API comprueba
                        los compromisos existentes.
                    </p>
                )}
                {initial && ticket && (
                    <p className="text-xs text-neutral-600">
                        Para conservar una ventana configurada, no vacíes su fecha.
                    </p>
                )}
            </MutationForm>
            {ticket && !blocked && (
                <div className="flex flex-wrap gap-3">
                    {ticket.isActive && (
                        <MutationForm
                            submit="Desactivar"
                            confirm="Esta entrada no podrá reactivarse. ¿Continuar?"
                            action={() =>
                                eventWorkflowAction(event.id, {
                                    kind: "deactivate-ticket",
                                    id: ticket.id,
                                })
                            }
                        />
                    )}
                    {initial && (
                        <MutationForm
                            submit="Eliminar tipo"
                            confirm="¿Eliminar este tipo sin compromisos?"
                            action={() =>
                                eventWorkflowAction(event.id, {
                                    kind: "delete-ticket",
                                    id: ticket.id,
                                })
                            }
                        />
                    )}
                </div>
            )}
        </div>
    );
}
export function TicketConfiguration({
    event,
    tickets,
}: {
    event: EventResponseDto;
    tickets: TicketType[];
}) {
    return (
        <section className="space-y-4 rounded-xl border bg-white p-5">
            <h2 className="text-lg font-semibold">Tipos de entrada</h2>
            <p className="text-sm text-neutral-600">
                Configuración del evento. No se habilitan compra ni checkout en esta entrega. S/
                25.50 equivale a 2550 céntimos.
            </p>
            {tickets.map((ticket) => (
                <TicketEditor key={JSON.stringify(ticket)} event={event} ticket={ticket} />
            ))}
            {configurationEditable(event) && (
                <details>
                    <summary className="cursor-pointer font-medium">Añadir entrada</summary>
                    <div className="mt-3">
                        <TicketEditor event={event} />
                    </div>
                </details>
            )}
        </section>
    );
}

export function EventQuestions({
    event,
    questions,
}: {
    event: EventResponseDto;
    questions: FormField[];
}) {
    const [fields, setFields] = useState<FormField[]>(questions);
    const editable = configurationEditable(event);
    const update = (index: number, patch: Partial<FormField>) =>
        setFields((current) => current.map((f, i) => (i === index ? { ...f, ...patch } : f)));
    return (
        <section className="space-y-4 rounded-xl border bg-white p-5">
            <h2 className="text-lg font-semibold">Formulario del evento</h2>
            <p className="text-sm text-neutral-600">
                Opcional, hasta cinco preguntas por compra. Después de la primera publicación no se
                puede añadir, modificar ni eliminar preguntas, incluso si se retira el evento.
            </p>
            <p className="text-sm">
                No solicites DNI, teléfono ni datos privados innecesarios. Meevent revisará la
                finalidad de las preguntas.
            </p>
            <MutationForm
                submit="Guardar preguntas"
                disabled={!editable}
                action={() => eventWorkflowAction(event.id, { kind: "save-form", data: fields })}
            >
                {fields.length === 0 && <p className="text-sm">Sin preguntas adicionales.</p>}
                {fields.map((field, index) => (
                    <div key={index} className="space-y-3 rounded-lg border p-4">
                        <Field label={`Pregunta ${index + 1}`}>
                            <Input
                                value={field.label}
                                required
                                maxLength={250}
                                onChange={(e) => update(index, { label: e.target.value })}
                            />
                        </Field>
                        <Field label="Clave única (minúsculas, números y guion bajo)">
                            <Input
                                value={field.key}
                                required
                                pattern="[a-z][a-z0-9_]{0,49}"
                                onChange={(e) => update(index, { key: e.target.value })}
                            />
                        </Field>
                        <Field label="Tipo">
                            <select
                                className="w-full rounded-md border p-2"
                                value={field.type}
                                onChange={(e) =>
                                    update(index, {
                                        type: e.target.value as FormField["type"],
                                        options: [],
                                        minValue: null,
                                        maxValue: null,
                                    })
                                }
                            >
                                <option value="text">Texto</option>
                                <option value="number">Número</option>
                                <option value="select">Selección única</option>
                                <option value="multiselect">Selección múltiple</option>
                                <option value="checkbox">Confirmación</option>
                            </select>
                        </Field>
                        {(field.type === "select" || field.type === "multiselect") && (
                            <Field label="Opciones (una por línea)">
                                <textarea
                                    className="w-full rounded-md border p-2"
                                    value={(field.options ?? []).join("\n")}
                                    onChange={(e) =>
                                        update(index, { options: e.target.value.split("\n") })
                                    }
                                />
                            </Field>
                        )}
                        {field.type === "number" && (
                            <div className="grid gap-3 sm:grid-cols-2">
                                {(["minValue", "maxValue"] as const).map((key) => (
                                    <Field
                                        key={key}
                                        label={
                                            key === "minValue"
                                                ? "Mínimo opcional"
                                                : "Máximo opcional"
                                        }
                                    >
                                        <Input
                                            type="number"
                                            step="any"
                                            min={-1e9}
                                            max={1e9}
                                            value={field[key] ?? ""}
                                            onChange={(e) =>
                                                update(index, {
                                                    [key]:
                                                        e.target.value === ""
                                                            ? null
                                                            : Number(e.target.value),
                                                })
                                            }
                                        />
                                    </Field>
                                ))}
                            </div>
                        )}
                        <label className="flex items-center gap-2 text-sm">
                            <input
                                type="checkbox"
                                checked={field.required}
                                onChange={(e) => update(index, { required: e.target.checked })}
                            />
                            Obligatoria
                            {field.type === "checkbox" ? " (el comprador debe marcar true)" : ""}
                        </label>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                                setFields((current) => current.filter((_, i) => i !== index))
                            }
                        >
                            Quitar pregunta
                        </Button>
                    </div>
                ))}
                {editable && fields.length < 5 && (
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                            setFields((current) => [
                                ...current,
                                {
                                    key: `pregunta_${Date.now()}`,
                                    label: "",
                                    type: "text",
                                    required: false,
                                },
                            ])
                        }
                    >
                        Añadir pregunta
                    </Button>
                )}
            </MutationForm>
        </section>
    );
}
