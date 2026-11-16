"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { submitOrganizerReviewAction } from "@/features/organizer/actions/organizer.actions";
import type { OrganizerReviewDto } from "@/features/organizer/schemas/organizer-api.schemas";
import { Button } from "@/shared/components/ui/button";
import { FormAlert } from "@/shared/components/forms/form-alert";
import type { ActionResult } from "@/shared/types/action-result.types";

export function OrganizerReview({ review }: { review: OrganizerReviewDto }) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [result, setResult] = useState<ActionResult>();
    return (
        <section className="space-y-3 rounded-xl border bg-white p-5">
            <h2 className="font-semibold">Revisión de identidad: {review.status}</h2>
            {review.reason && <p className="text-sm">Motivo: {review.reason}</p>}
            <p className="text-sm text-neutral-600">
                Guardar prepara una propuesta; enviar solicita evaluación. La aprobación del perfil
                no publica eventos.
            </p>
            {review.status === "PENDING" && (
                <p className="text-sm">Tu identidad está en revisión y no se puede editar.</p>
            )}
            {!review.canEditIdentity && review.status !== "PENDING" && (
                <p className="text-sm">
                    Tus datos de identidad están bloqueados hasta que puedas solicitar una nueva revisión.
                </p>
            )}
            {review.nextUpdateAllowedAt && (
                <p className="text-sm">
                    Fecha de referencia para nuevas solicitudes:{" "}
                    {new Date(review.nextUpdateAllowedAt).toLocaleString("es-PE", {
                        timeZone: "America/Lima",
                    })}
                    . Las correcciones de la misma solicitud rechazada pueden quedar exentas.
                </p>
            )}
            <Button
                disabled={pending || !review.canSubmit}
                onClick={() =>
                    start(async () => {
                        try {
                            setResult(await submitOrganizerReviewAction());
                            router.refresh();
                        } catch {
                            setResult({
                                success: false,
                                message: "No se pudo enviar. Intenta nuevamente.",
                            });
                        }
                    })
                }
            >
                {pending ? "Enviando…" : "Enviar identidad a revisión"}
            </Button>
            {!review.canSubmit && review.status !== "APPROVED" && review.status !== "PENDING" && (
                <p className="text-sm">
                    Completa y guarda los datos. El envío también depende del cooldown y de no tener
                    compromisos activos.
                </p>
            )}
            {result && (
                <FormAlert
                    type={result.success ? "success" : "error"}
                    message={result.message}
                    traceId={result.traceId}
                />
            )}
        </section>
    );
}
