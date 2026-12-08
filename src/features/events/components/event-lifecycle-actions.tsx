"use client";
import { cancelEventAction } from "@/features/events/actions/event.actions";
import { useState } from "react";
import type { EventResponseDto } from "@/features/events/types/event-api.types";
import { MutationForm, Field } from "@/features/events/components/workflow-controls";
import { OrganizerEventActions } from "@/features/organizer/components/organizer-event-actions";
import accordionStyles from "@/features/organizer/components/event-configuration-accordion.module.css";
import { ConsentCheckbox } from "@/shared/components/forms/consent-checkbox";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/shared/components/ui/accordion";
import { Textarea } from "@/shared/components/ui/textarea";

export function EventLifecycleActions({
    event,
    now,
    canDelete,
}: {
    event: EventResponseDto;
    now: number;
    canDelete: boolean;
}) {
    const [cancellation, setCancellation] = useState("");
    const finished = event.endsAt !== null && Date.parse(event.endsAt) <= now;
    if (event.deletedAt || finished || ["CANCELLED", "CLOSED"].includes(event.status)) return null;
    const activeReview = event.reviewStatus === "IN_REVIEW";
    const normalCancellation =
        event.startsAt !== null && Date.parse(event.startsAt) - now >= 24 * 3600000;
    const canCancel = normalCancellation && !activeReview;
    const openCancellation = canCancel ? () => setCancellation("cancelar-evento") : undefined;
    return (
        <section
            aria-labelledby="publication-actions"
            className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-white"
        >
            <h2 id="publication-actions" className="px-4 py-3 font-semibold sm:px-5">
                Acciones de publicación
            </h2>
            {event.status === "PUBLISHED" && (
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
                    <p className="max-w-md text-sm text-neutral-600">
                        Oculta la ficha y devuelve el evento a borrador. Disponible para eventos sin
                        reservas vigentes ni ventas registradas.
                    </p>
                    <OrganizerEventActions
                        id={event.id}
                        title={event.title}
                        operation="unpublish"
                        published
                        onOpenCancellation={openCancellation}
                        disabled={activeReview}
                    />
                </div>
            )}
            {event.firstPublishedAt && (
                <Accordion
                    type="single"
                    collapsible
                    value={cancellation}
                    onValueChange={setCancellation}
                    className={accordionStyles.root}
                >
                    <AccordionItem
                        id="cancelar-evento"
                        value="cancelar-evento"
                        className="scroll-mt-20"
                    >
                        <AccordionTrigger className="cursor-pointer items-center px-4 py-4 hover:bg-rose-50/60 hover:no-underline data-[state=open]:bg-rose-50/60 sm:px-5">
                            <span>
                                <span className="block font-semibold text-red-700">
                                    Cancelar evento publicado
                                </span>
                                <span className="mt-1 block font-normal text-neutral-600">
                                    Informa el motivo a los asistentes y conserva el historial para
                                    gestionar devoluciones.
                                </span>
                            </span>
                        </AccordionTrigger>
                        <AccordionContent forceMount data-keep-mounted="true" className="p-0">
                            <div className="min-h-0 overflow-hidden">
                                <div className="space-y-4 border-t border-rose-100 px-4 py-4 sm:px-5">
                                    {!normalCancellation && (
                                        <p className="text-sm text-neutral-600">
                                            Con menos de 24 horas de anticipación, contacta a
                                            Meevent para solicitar la cancelación.
                                        </p>
                                    )}
                                    <MutationForm
                                        submit="Confirmar cancelación"
                                        submitClassName="w-full bg-red-700 hover:bg-red-800 sm:w-auto"
                                        fieldsetClassName="grid items-center gap-4 space-y-0 sm:grid-cols-[minmax(0,1fr)_auto]"
                                        disabled={!canCancel}
                                        confirm="La cancelación es definitiva e implica avisos y obligaciones con asistentes. ¿Continuar?"
                                        destructiveConfirmation
                                        action={(data) =>
                                            cancelEventAction(
                                                event.id,
                                                String(data.get("reason")),
                                                data.get("acknowledge") === "on"
                                            )
                                        }
                                    >
                                        <div className="sm:col-span-2">
                                            <Field label="Motivo público">
                                                <Textarea
                                                    name="reason"
                                                    rows={4}
                                                    placeholder="Explica por qué se cancela el evento."
                                                    required
                                                    maxLength={1000}
                                                />
                                            </Field>
                                        </div>
                                        <div className="rounded-md border border-rose-100 bg-rose-50/60 px-3 py-2.5">
                                            <ConsentCheckbox
                                                id={`cancel-event-impact-${event.id}`}
                                                name="acknowledge"
                                                label="Reconozco el impacto sobre los asistentes y las devoluciones que correspondan."
                                                required
                                            />
                                        </div>
                                    </MutationForm>
                                </div>
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            )}
            {canDelete && (
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
                    <p className="max-w-md text-sm text-neutral-600">
                        Quita el evento de Mis eventos. Si tiene entradas compradas, solo puedes
                        cancelarlo e indicar el motivo.
                    </p>
                    <OrganizerEventActions
                        id={event.id}
                        title={event.title}
                        compact={false}
                        published={event.status === "PUBLISHED"}
                        onOpenCancellation={openCancellation}
                    />
                </div>
            )}
        </section>
    );
}
