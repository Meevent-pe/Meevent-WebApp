"use client";
import { Pencil } from "lucide-react";
import { eventWorkflowAction } from "@/features/events/actions/workflow.actions";
import { EventEditForm } from "@/features/events/components/event-edit-form";
import { MutationForm } from "@/features/events/components/workflow-controls";
import type { EventChange } from "@/features/events/schemas/workflow.schemas";
import type { EventResponseDto } from "@/features/events/types/event-api.types";
import { workflowLabel } from "@/features/events/lib/workflow-labels";
import accordionStyles from "@/features/organizer/components/event-configuration-accordion.module.css";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/shared/components/ui/accordion";

export function EventChanges({
    event,
    changes,
    now,
}: {
    event: EventResponseDto;
    changes: EventChange[];
    now: number;
}) {
    const open = changes.some((c) => c.status === "DRAFT" || c.status === "PENDING");
    const canPrepare =
        event.status === "PUBLISHED" &&
        event.deletedAt === null &&
        !event.salesPaused &&
        event.startsAt !== null &&
        Date.parse(event.startsAt) > now &&
        !open;
    if (!canPrepare && !changes.length) return null;

    return (
        <section aria-label="Propuestas de cambio" className="space-y-4">
            {canPrepare && (
                <Accordion type="single" collapsible className={accordionStyles.root}>
                    <AccordionItem
                        value="editar-informacion"
                        className="rounded-lg border border-neutral-200 bg-white last:border-b"
                    >
                        <AccordionTrigger className="text-meevent-ink cursor-pointer items-center px-4 py-3 font-semibold hover:bg-rose-50 hover:no-underline">
                            <span className="flex items-center gap-2">
                                <Pencil className="size-4 shrink-0" aria-hidden="true" />
                                Editar información
                            </span>
                        </AccordionTrigger>
                        <AccordionContent forceMount data-keep-mounted="true" className="p-0">
                            <div className="min-h-0 overflow-hidden">
                                <div className="space-y-5 border-t border-neutral-200 px-4 py-5 sm:px-6">
                                    <p className="text-sm text-neutral-600">
                                        Guarda una propuesta privada y envíala a revisión para
                                        actualizar la ficha. Los cambios esenciales requieren al
                                        menos 72 horas de anticipación respecto al inicio vigente y
                                        al propuesto.
                                    </p>
                                    <EventEditForm
                                        key={event.contentVersion}
                                        event={event}
                                        proposal
                                    />
                                </div>
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            )}
            {changes.length > 0 && <h3 className="font-semibold">Propuestas de cambio</h3>}
            {changes.map((change) => (
                <article key={change.id} className="space-y-3 border-t border-neutral-200 pt-4">
                    <h3 className="font-medium">
                        Propuesta #{change.id} · {workflowLabel(change.status)} ·{" "}
                        {change.essential ? "Esencial" : "Revisión de contenido"}
                    </h3>
                    <p className="text-sm">{change.reason}</p>
                    {change.decisionReason && (
                        <p className="text-sm">Decisión: {change.decisionReason}</p>
                    )}
                    <details className="text-sm">
                        <summary className="cursor-pointer">Contenido propuesto</summary>
                        <dl className="mt-2 space-y-2">
                            {Object.entries(change.proposedData).map(([key, value]) => (
                                <div key={key}>
                                    <dt className="font-medium">{workflowLabel(key)}</dt>
                                    <dd className="break-words whitespace-pre-wrap">
                                        {value == null
                                            ? "Sin valor"
                                            : typeof value === "object"
                                              ? JSON.stringify(value)
                                              : String(value)}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </details>
                    {change.status === "DRAFT" && (
                        <MutationForm
                            submit="Enviar cambio a revisión"
                            action={(data) =>
                                eventWorkflowAction(event.id, {
                                    kind: "submit-change",
                                    id: change.id,
                                    acknowledge: data.get("acknowledge") === "on",
                                })
                            }
                        >
                            <label className="flex items-start gap-2 text-sm">
                                <input name="acknowledge" type="checkbox" required />
                                Comprendo que un cambio esencial pausa ventas y puede generar
                                solicitudes de devolución.
                            </label>
                        </MutationForm>
                    )}
                    {["DRAFT", "PENDING"].includes(change.status) && (
                        <MutationForm
                            submit="Retirar propuesta"
                            confirm="Se retirará sin aplicar su contenido al evento. ¿Continuar?"
                            action={() =>
                                eventWorkflowAction(event.id, {
                                    kind: "withdraw-change",
                                    id: change.id,
                                })
                            }
                        />
                    )}
                </article>
            ))}
        </section>
    );
}
