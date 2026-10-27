"use client";
import { cancelEventAction, publishEventAction } from "@/features/events/actions/event.actions";
import { eventWorkflowAction } from "@/features/events/actions/workflow.actions";
import type { EventResponseDto } from "@/features/events/types/event-api.types";
import { MutationForm, Field } from "@/features/events/components/workflow-controls";
import { Input } from "@/shared/components/ui/input";

export function EventLifecycleActions({ event }: { event: EventResponseDto }) {
    const finished = event.endsAt !== null && Date.parse(event.endsAt) <= Date.now();
    if (event.deletedAt || finished || ["CANCELLED", "CLOSED"].includes(event.status)) return null;
    const activeReview = event.reviewStatus === "IN_REVIEW";
    const normalCancellation =
        event.startsAt !== null && Date.parse(event.startsAt) - Date.now() >= 24 * 3600000;
    return (
        <section className="space-y-4 rounded-xl border bg-white p-5">
            <h2 className="font-semibold">Acciones del evento</h2>
            {event.status === "DRAFT" && (
                <MutationForm
                    submit="Solicitar revisión para publicar"
                    disabled={activeReview || event.reviewStatus === "PENDING"}
                    action={() => publishEventAction(event.id)}
                >
                    <p className="text-sm">
                        Requiere identidad aprobada, contenido completo y entradas configuradas.
                        Enviar no publica: Meevent debe aprobar.
                    </p>
                </MutationForm>
            )}
            {event.status === "PUBLISHED" && (
                <MutationForm
                    submit="Retirar publicación"
                    disabled={activeReview}
                    confirm="Solo se permite sin reservas vigentes ni compras confirmadas históricas. ¿Retirar?"
                    action={() => eventWorkflowAction(event.id, { kind: "unpublish" })}
                />
            )}
            <MutationForm
                submit="Eliminar evento"
                disabled={activeReview}
                confirm="Se eliminará lógicamente el evento si no tiene compromisos. ¿Continuar?"
                action={() => eventWorkflowAction(event.id, { kind: "delete" })}
            />
            {event.firstPublishedAt && (
                <details>
                    <summary className="cursor-pointer text-sm font-medium text-red-700">
                        Cancelar evento publicado
                    </summary>
                    <div className="mt-3">
                        <MutationForm
                            submit="Confirmar cancelación"
                            disabled={activeReview || !normalCancellation}
                            confirm="La cancelación es definitiva e implica avisos y obligaciones con asistentes. ¿Continuar?"
                            action={(data) =>
                                cancelEventAction(
                                    event.id,
                                    String(data.get("reason")),
                                    data.get("acknowledge") === "on"
                                )
                            }
                        >
                            <Field label="Motivo público">
                                <Input name="reason" required maxLength={1000} />
                            </Field>
                            <label className="flex items-start gap-2 text-sm">
                                <input name="acknowledge" type="checkbox" required />
                                Reconozco el impacto sobre asistentes y las devoluciones que
                                correspondan.
                            </label>
                        </MutationForm>
                    </div>
                    {!normalCancellation && (
                        <p className="mt-2 text-sm">
                            Con menos de 24 horas de anticipación, contacta a Meevent para
                            evaluación excepcional.
                        </p>
                    )}
                </details>
            )}
        </section>
    );
}
