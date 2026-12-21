"use client";

import { ClipboardList, Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition, type FormEvent, type MouseEvent } from "react";
import { toast } from "sonner";

import { eventWorkflowAction } from "@/features/events/actions/workflow.actions";
import { Field } from "@/features/events/components/workflow-controls";
import {
    configurationEditable,
    formFieldsSchema,
    type FormField,
} from "@/features/events/schemas/workflow.schemas";
import type { EventResponseDto } from "@/features/events/types/event-api.types";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/shared/components/ui/sheet";
import { Textarea } from "@/shared/components/ui/textarea";
import { Spinner } from "@/shared/components/ui/spinner";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/shared/components/ui/select";
import { ConsentCheckbox } from "@/shared/components/forms/consent-checkbox";

const questionTypes = {
    text: "Texto",
    number: "Número",
    select: "Selección única",
    multiselect: "Selección múltiple",
    checkbox: "Confirmación",
} satisfies Record<FormField["type"], string>;

export function EventQuestions({
    event,
    questions,
}: {
    event: EventResponseDto;
    questions: FormField[];
}) {
    const id = useId();
    const toastId = `event-questions-${event.id}`;
    const router = useRouter();
    const heading = useRef<HTMLHeadingElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const [fields, setFields] = useState(questions);
    const [draft, setDraft] = useState<FormField>();
    const [pending, start] = useTransition();
    const inFlight = useRef(false);
    const editable = configurationEditable(event);
    const isExisting = Boolean(draft && fields.some(({ key }) => key === draft.key));
    const hasOptions = draft?.type === "select" || draft?.type === "multiselect";

    function openEditor(e: MouseEvent<HTMLButtonElement>, field?: FormField) {
        trigger.current = e.currentTarget;
        setDraft(
            field ?? {
                key: "pregunta_" + crypto.randomUUID().replaceAll("-", ""),
                label: "",
                type: "text",
                required: false,
            }
        );
    }

    function update(patch: Partial<FormField>) {
        setDraft((value) => value && { ...value, ...patch });
    }

    function apply(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!draft || !editable) return;
        const edited = hasOptions
            ? { ...draft, options: draft.options?.filter((option) => option.trim()) }
            : draft;
        const next = isExisting
            ? fields.map((field) => (field.key === draft.key ? edited : field))
            : [...fields, edited];
        const parsed = formFieldsSchema.safeParse(next);
        if (!parsed.success) {
            toast.error(
                parsed.error.issues
                    .map(({ message, path }) =>
                        path.at(-1) === "label" ? "Escribe el texto de la pregunta." : message
                    )
                    .join(" "),
                { id: toastId }
            );
            return;
        }
        save(
            parsed.data,
            isExisting ? "Guardaste los cambios en la pregunta." : "Agregaste la pregunta."
        );
    }

    function save(next: FormField[], success: string) {
        if (!editable || inFlight.current) return;
        inFlight.current = true;
        start(async () => {
            try {
                const response = await eventWorkflowAction(event.id, {
                    kind: "save-form",
                    data: next,
                });
                if (!response.success) {
                    toast.error(response.message, {
                        id: toastId,
                        description:
                            response.traceId && `Código de seguimiento: ${response.traceId}`,
                    });
                    return;
                }
                setFields(next);
                setDraft(undefined);
                toast.success(success, { id: toastId, description: undefined });
                router.refresh();
            } catch {
                toast.error("No se pudieron guardar las preguntas. Vuelve a intentarlo.", {
                    id: toastId,
                    description: undefined,
                });
            } finally {
                inFlight.current = false;
            }
        });
    }

    return (
        <section aria-labelledby={id} className="space-y-4">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                    <h2
                        ref={heading}
                        id={id}
                        tabIndex={-1}
                        className="text-lg font-semibold tracking-tight"
                    >
                        Preguntas de inscripción
                    </h2>
                    <p className="text-sm text-neutral-600">
                        {editable
                            ? "Opcional. Puedes agregar hasta cinco preguntas por compra."
                            : "Las preguntas están en modo de solo lectura."}
                    </p>
                </div>
                {editable && (
                    <Button
                        className="bg-meevent-ink hover:bg-meevent-ink/90"
                        disabled={pending || fields.length >= 5}
                        onClick={openEditor}
                    >
                        <Plus className="size-4" aria-hidden="true" /> Agregar pregunta
                    </Button>
                )}
            </header>
            {fields.length ? (
                <div className="overflow-hidden rounded-md border border-neutral-200 bg-white">
                    <table className="w-full table-fixed text-left text-sm">
                        <caption className="sr-only">
                            Preguntas configuradas para este evento
                        </caption>
                        <thead className="border-b border-neutral-200 bg-neutral-50 text-xs text-neutral-600">
                            <tr>
                                <th scope="col" className="px-3 py-3 font-semibold sm:px-4">
                                    Pregunta
                                </th>
                                <th
                                    scope="col"
                                    className="hidden w-36 px-2 py-3 text-center font-semibold lg:table-cell"
                                >
                                    Tipo
                                </th>
                                <th
                                    scope="col"
                                    className="hidden w-28 px-2 py-3 text-center font-semibold lg:table-cell"
                                >
                                    Respuesta
                                </th>
                                {editable && (
                                    <th scope="col" className="w-20">
                                        <span className="sr-only">Acciones</span>
                                    </th>
                                )}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100">
                            {fields.map((field) => {
                                const requirement = field.required ? "Obligatoria" : "Opcional";
                                return (
                                    <tr key={field.key} className="hover:bg-neutral-50/70">
                                        <th
                                            scope="row"
                                            className="px-3 py-3 font-medium wrap-anywhere sm:px-4"
                                        >
                                            {field.label}
                                            <span className="mt-1 block text-xs font-normal text-neutral-600 lg:hidden">
                                                {questionTypes[field.type]} · {requirement}
                                            </span>
                                        </th>
                                        <td className="hidden px-2 py-3 text-center lg:table-cell">
                                            {questionTypes[field.type]}
                                        </td>
                                        <td className="hidden px-2 py-3 text-center lg:table-cell">
                                            {requirement}
                                        </td>
                                        {editable && (
                                            <td className="px-1 text-center">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="size-8 p-0"
                                                    aria-label={"Editar " + field.label}
                                                    disabled={pending}
                                                    onClick={(e) => openEditor(e, field)}
                                                >
                                                    <Pencil className="size-4" aria-hidden="true" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="size-8 p-0 text-neutral-600 hover:text-red-700"
                                                    aria-label={"Quitar " + field.label}
                                                    disabled={pending}
                                                    onClick={() => {
                                                        save(
                                                            fields.filter(
                                                                ({ key }) => key !== field.key
                                                            ),
                                                            "Quitaste la pregunta."
                                                        );
                                                        heading.current?.focus();
                                                    }}
                                                >
                                                    <Trash2 className="size-4" aria-hidden="true" />
                                                </Button>
                                            </td>
                                        )}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            ) : (
                <p className="flex items-center gap-3 rounded-md border border-dashed border-neutral-200 bg-white px-4 py-5 text-sm text-neutral-700">
                    <ClipboardList
                        className="text-meevent-ink size-5 shrink-0"
                        aria-hidden="true"
                    />
                    Aún no hay preguntas adicionales.
                </p>
            )}
            <Sheet
                open={Boolean(draft)}
                onOpenChange={(open) => {
                    if (!open && !inFlight.current) setDraft(undefined);
                }}
            >
                {draft && (
                    <SheetContent
                        side="right"
                        showCloseButton={false}
                        className="w-full gap-0 sm:max-w-xl"
                        onCloseAutoFocus={(e) => {
                            e.preventDefault();
                            const button = trigger.current;
                            (button?.isConnected && !button.disabled
                                ? button
                                : heading.current
                            )?.focus();
                        }}
                    >
                        <SheetHeader className="border-b border-neutral-200 px-4 py-4 sm:px-6">
                            <SheetTitle className="text-xl tracking-tight">
                                {isExisting ? "Editar pregunta" : "Agregar pregunta"}
                            </SheetTitle>
                            <SheetDescription>
                                Evita solicitar datos privados innecesarios.
                            </SheetDescription>
                        </SheetHeader>
                        <form onSubmit={apply} className="flex min-h-0 flex-1 flex-col">
                            <fieldset
                                disabled={pending}
                                className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6"
                            >
                                <Field label="Pregunta">
                                    <Input
                                        value={draft.label}
                                        required
                                        maxLength={250}
                                        placeholder="Ej. ¿Tienes alguna restricción alimentaria?"
                                        onChange={(e) => update({ label: e.target.value })}
                                    />
                                </Field>
                                <Field label="Tipo de respuesta">
                                    <Select
                                        value={draft.type}
                                        onValueChange={(type) =>
                                            update({
                                                type: type as FormField["type"],
                                                options: [],
                                                minValue: null,
                                                maxValue: null,
                                            })
                                        }
                                    >
                                        <SelectTrigger
                                            className="w-full bg-white"
                                            aria-label="Tipo de respuesta"
                                        >
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {Object.entries(questionTypes).map(([type, label]) => (
                                                <SelectItem key={type} value={type}>
                                                    {label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </Field>
                                {hasOptions && (
                                    <Field label="Opciones (una por línea)">
                                        <Textarea
                                            rows={4}
                                            value={(draft.options ?? []).join("\n")}
                                            onChange={(e) =>
                                                update({ options: e.target.value.split("\n") })
                                            }
                                        />
                                    </Field>
                                )}
                                {draft.type === "number" && (
                                    <div className="grid max-w-sm gap-3 sm:grid-cols-2">
                                        {(["minValue", "maxValue"] as const).map((key) => (
                                            <Field
                                                key={key}
                                                label={
                                                    key === "minValue"
                                                        ? "Mínimo (opcional)"
                                                        : "Máximo (opcional)"
                                                }
                                            >
                                                <Input
                                                    type="number"
                                                    step="any"
                                                    min={-1e9}
                                                    max={1e9}
                                                    value={draft[key] ?? ""}
                                                    onChange={(e) =>
                                                        update({
                                                            [key]:
                                                                e.target.value === ""
                                                                    ? null
                                                                    : e.target.valueAsNumber,
                                                        })
                                                    }
                                                />
                                            </Field>
                                        ))}
                                    </div>
                                )}
                                <ConsentCheckbox
                                    id="event-question-required"
                                    animated
                                    label="Respuesta obligatoria"
                                    checked={draft.required}
                                    onChange={(event) => update({ required: event.target.checked })}
                                />
                            </fieldset>
                            <footer className="flex flex-wrap justify-end gap-2 border-t border-neutral-200 px-4 py-3 sm:px-6">
                                <Button
                                    variant="outline"
                                    disabled={pending}
                                    onClick={() => setDraft(undefined)}
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={pending}
                                    className="bg-meevent-ink hover:bg-meevent-ink/90"
                                >
                                    {pending && <Spinner aria-hidden="true" />}
                                    {pending
                                        ? "Guardando…"
                                        : isExisting
                                          ? "Aplicar cambios"
                                          : "Agregar pregunta"}
                                </Button>
                            </footer>
                        </form>
                    </SheetContent>
                )}
            </Sheet>
        </section>
    );
}
