"use client";
import { CalendarDays, LayoutDashboard, UserRound } from "lucide-react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { onboardOrganizerAction } from "@/features/organizer/actions/organizer.actions";
import { ConsentCheckbox } from "@/shared/components/forms/consent-checkbox";
import { FormAlert } from "@/shared/components/forms/form-alert";
import { SubmitButton } from "@/shared/components/forms/submit-button";
import type { ActionResult } from "@/shared/types/action-result.types";

export function OrganizerOnboardingForm({ version }: { version: string }) {
    const [accepted, setAccepted] = useState(false);
    const [result, setResult] = useState<ActionResult>();
    const [pending, startTransition] = useTransition();
    const router = useRouter();
    return (
        <form
            className="space-y-6"
            onSubmit={(e) => {
                e.preventDefault();
                startTransition(async () => {
                    setResult(undefined);
                    try {
                        const response = await onboardOrganizerAction({
                            acceptedOrganizerLegal: accepted,
                            organizerLegalVersion: version,
                        });
                        setResult(response);
                        if (response.success) {
                            router.replace(response.redirectTo ?? "/organizador/resumen");
                            router.refresh();
                        }
                    } catch {
                        setResult({
                            success: false,
                            message: "No se pudo activar tu perfil. Intenta nuevamente.",
                        });
                    }
                });
            }}
        >
            <ol className="space-y-4">
                {[
                    {
                        Icon: LayoutDashboard,
                        title: "Activa tu dashboard",
                        text: "Con tu misma cuenta, sin volver a iniciar sesión.",
                    },
                    {
                        Icon: UserRound,
                        title: "Completa tu perfil",
                        text: "Agrega tu identidad y contacto. Debes tener 18 años o más.",
                    },
                    {
                        Icon: CalendarDays,
                        title: "Crea tu primer evento",
                        text: "Cuando tu perfil esté completo, podrás empezar.",
                    },
                ].map(({ Icon, title, text }, index) => (
                    <li key={title} className="flex items-start gap-3">
                        <span className="bg-meevent-primary/10 text-meevent-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
                            <Icon className="size-5" aria-hidden="true" />
                        </span>
                        <div>
                            <p className="text-sm font-semibold">
                                {index + 1}. {title}
                            </p>
                            <p className="mt-1 text-xs leading-5 text-neutral-500">{text}</p>
                        </div>
                    </li>
                ))}
            </ol>
            <p className="rounded-xl bg-neutral-50 p-4 text-sm leading-6 text-neutral-600">
                Tu cuenta sigue siendo la misma. Conservas tus métodos de acceso y tus funciones de
                asistente.
            </p>
            <ConsentCheckbox
                id="organizerConsent"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
                disabled={pending}
                label={
                    <>
                        Acepto las condiciones para organizadores{" "}
                        <span className="text-xs text-neutral-500">(versión {version})</span>.
                    </>
                }
                error={result?.fieldErrors?.acceptedOrganizerLegal}
            />
            <p className="text-xs leading-5 text-neutral-500">
                Los documentos legales definitivos están pendientes de publicación.
            </p>
            {result && (
                <FormAlert
                    type={result.success ? "success" : "error"}
                    message={result.message}
                    traceId={result.traceId}
                />
            )}
            <SubmitButton
                appearance="auth"
                pending={pending}
                disabled={!accepted}
                pendingLabel="Activando tu perfil…"
            >
                Activar mi perfil de organizador
            </SubmitButton>
        </form>
    );
}
