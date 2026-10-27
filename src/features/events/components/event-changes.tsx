"use client";
import { eventWorkflowAction } from "@/features/events/actions/workflow.actions";
import { EventEditForm } from "@/features/events/components/event-edit-form";
import { MutationForm } from "@/features/events/components/workflow-controls";
import type { EventChange } from "@/features/events/schemas/workflow.schemas";
import type { EventResponseDto } from "@/features/events/types/event-api.types";
import { workflowLabel } from "@/features/events/lib/workflow-labels";

export function EventChanges({
    event,
    changes,
}: {
    event: EventResponseDto;
    changes: EventChange[];
}) {
    const open = changes.some((c) => c.status === "DRAFT" || c.status === "PENDING");
    const canPrepare =
        event.status === "PUBLISHED" &&
        event.deletedAt === null &&
        !event.salesPaused &&
        event.startsAt !== null &&
        Date.parse(event.startsAt) > Date.now() &&
        !open;
    return (
        <section className="space-y-4 rounded-xl border bg-white p-5">
            <h2 className="text-lg font-semibold">Cambios del evento publicado</h2>
            <p className="text-sm text-neutral-600">
                No se modifica directamente el contenido público. Los cambios esenciales requieren
                al menos 72 horas respecto al inicio vigente y propuesto; fuera de plazo, contacta a
                Meevent.
            </p>
            {changes.map((change) => (
                <article key={change.id} className="space-y-3 rounded-lg border p-4">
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
            {canPrepare && (
                <details>
                    <summary className="cursor-pointer font-medium">
                        Preparar propuesta privada
                    </summary>
                    <div className="mt-4">
                        <EventEditForm key={event.contentVersion} event={event} proposal />
                    </div>
                </details>
            )}
        </section>
    );
}
