"use client";

import {
    ArrowDown,
    ArrowRight,
    BadgeCheck,
    CircleAlert,
    Clock3,
    LockKeyhole,
    UserRound,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { submitOrganizerReviewAction } from "@/features/organizer/actions/organizer.actions";
import type { OrganizerReviewDto } from "@/features/organizer/schemas/organizer-api.schemas";
import { FormAlert } from "@/shared/components/forms/form-alert";
import { Button } from "@/shared/components/ui/button";
import { Spinner } from "@/shared/components/ui/spinner";
import { cn } from "@/shared/lib/utils";
import type { ActionResult } from "@/shared/types/action-result.types";

const reviewDateFormat = new Intl.DateTimeFormat("es-PE", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "America/Lima",
});

const statuses = {
    approved: {
        label: "Aprobado",
        description: "Ya puedes enviar tus eventos a revisión para publicarlos.",
        icon: BadgeCheck,
        style: "bg-emerald-50 text-emerald-800",
    },
    pending: {
        label: "En revisión",
        description: "El resultado aparecerá aquí.",
        icon: Clock3,
        style: "bg-amber-50 text-amber-900",
    },
    rejected: {
        label: "Requiere cambios",
        description: "Revisa el motivo antes de volver a enviar el perfil.",
        icon: CircleAlert,
        style: "bg-rose-50 text-meevent-ink",
    },
    revoked: {
        label: "Aprobación revocada",
        description: "Revisa el motivo indicado por Meevent.",
        icon: CircleAlert,
        style: "bg-rose-50 text-meevent-ink",
    },
    ready: {
        label: "Listo para enviar",
        description: "Envía tus datos para que Meevent revise tu perfil.",
        icon: UserRound,
        style: "bg-neutral-100 text-neutral-800",
    },
    incomplete: {
        label: "Datos pendientes",
        description: "Completa y guarda los campos obligatorios para poder enviar el perfil.",
        icon: UserRound,
        style: "bg-neutral-100 text-neutral-800",
    },
    waiting: {
        label: "Pendiente de aprobación",
        description: "Aquí verás cuándo puedes enviar tu perfil o consultar el resultado.",
        icon: Clock3,
        style: "bg-neutral-100 text-neutral-800",
    },
};

export function OrganizerReview({
    review,
    approved,
    profileComplete,
    nextReviewDate,
}: {
    review: OrganizerReviewDto;
    approved: boolean;
    profileComplete: boolean;
    nextReviewDate: string | null;
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [result, setResult] = useState<ActionResult>();
    const inReview = review.requestStatus === "PENDING" || review.status === "PENDING";
    const reason = review.requestStatus === "REJECTED" ? review.requestReason :
        (review.status === "REJECTED" || review.status === "REVOKED") ? review.reason : null;
    const status = approved
        ? statuses.approved
        : inReview
          ? statuses.pending
          : review.status === "REJECTED"
            ? statuses.rejected
            : review.status === "REVOKED"
              ? statuses.revoked
              : review.canSubmit
                ? statuses.ready
                : profileComplete
                  ? statuses.waiting
                  : statuses.incomplete;

    return (
        <aside
            aria-labelledby="estado-del-perfil"
            className="space-y-4 rounded-lg border border-neutral-200 bg-white p-4 sm:p-5"
        >
            <div className="space-y-2.5">
                <h2 id="estado-del-perfil" className="text-base font-semibold text-neutral-950">
                    Estado del perfil
                </h2>
                <p
                    className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-medium",
                        status.style
                    )}
                >
                    <status.icon aria-hidden="true" className="size-4 shrink-0" />
                    {status.label}
                </p>
                <p className="text-sm leading-5 text-neutral-600">{status.description}</p>
                {approved && inReview && <p className="text-sm text-neutral-700">Tus cambios están en revisión.</p>}
                {reason && (
                    <p className="border-l-2 border-rose-200 pl-3 text-sm leading-5 wrap-anywhere text-neutral-700">
                        {reason}
                    </p>
                )}
            </div>

            {!review.canEditIdentity && (
                <div className="flex items-start gap-2.5 border-t border-neutral-200 pt-3 text-sm">
                    <LockKeyhole
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0 text-neutral-500"
                    />
                    <div className="space-y-1">
                        <p className="font-medium text-neutral-800">
                            {review.editBlockReason === "ORGANIZER_HAS_COMMITMENTS"
                                ? "La identidad está bloqueada mientras tengas compromisos activos."
                                : review.editBlockReason === "ORGANIZER_REVIEW_PENDING"
                                    ? "La identidad está bloqueada durante la revisión."
                                    : "Edición de identidad temporalmente bloqueada"}
                        </p>
                        {nextReviewDate && !inReview && (
                            <p className="text-xs leading-5 text-neutral-600">
                                Próxima fecha referencial para cambios{" "}
                                <time
                                    dateTime={nextReviewDate}
                                    className="block font-medium text-neutral-800"
                                >
                                    {reviewDateFormat.format(new Date(nextReviewDate))} (hora de
                                    Lima)
                                </time>
                            </p>
                        )}
                    </div>
                </div>
            )}

            {approved && (
                <Link
                    href="/organizador/eventos"
                    className="text-meevent-ink inline-flex min-h-10 items-center gap-2 text-sm font-medium underline-offset-4 hover:underline"
                >
                    Ir a mis eventos <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
            )}

            {status === statuses.incomplete && review.canEditIdentity && (
                <a
                    href="#datos-del-perfil"
                    className="text-meevent-ink inline-flex min-h-10 items-center gap-2 text-sm font-medium underline-offset-4 hover:underline"
                >
                    Completar mis datos <ArrowDown aria-hidden="true" className="size-4" />
                </a>
            )}

            {review.canSubmit && (
                <Button
                    disabled={pending}
                    className="w-full sm:w-auto lg:w-full"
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
                    {pending && <Spinner aria-hidden="true" />}
                    {pending ? "Enviando…" : "Enviar perfil a revisión"}
                </Button>
            )}

            {result && (
                <FormAlert
                    type={result.success ? "success" : "error"}
                    message={result.message}
                    traceId={result.traceId}
                />
            )}
        </aside>
    );
}
