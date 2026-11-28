"use client";
import { CalendarDays, ClipboardList, Ticket } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { onboardOrganizerAction } from "@/features/organizer/actions/organizer.actions";
import { ConsentCheckbox } from "@/shared/components/forms/consent-checkbox";
import { FormAlert } from "@/shared/components/forms/form-alert";
import { SubmitButton } from "@/shared/components/forms/submit-button";
import { Card } from "@/shared/components/ui/card";
import { cn } from "@/shared/lib/utils";
import type { ActionResult } from "@/shared/types/action-result.types";
import styles from "./organizer-onboarding-form.module.css";

export function OrganizerOnboardingForm({ version }: { version: string }) {
    const [accepted, setAccepted] = useState(false);
    const [result, setResult] = useState<ActionResult>();
    const [pending, startTransition] = useTransition();
    const router = useRouter();
    const form = (
        <form
            className="space-y-6"
            onSubmit={(e) => {
                e.preventDefault();
                if (!accepted || pending) return;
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
            <div>
                <ul className="space-y-4">
                    {[
                        {
                            Icon: CalendarDays,
                            title: "Crea y administra tus eventos",
                            text: "Prepara borradores y gestiona cada evento desde tu propio panel.",
                        },
                        {
                            Icon: Ticket,
                            title: "Ofrece entradas gratuitas o de pago",
                            text: "Configura tus tipos de entrada, precios y cupos.",
                        },
                        {
                            Icon: ClipboardList,
                            title: "Personaliza la inscripción",
                            text: "Agrega preguntas al formulario y consulta las respuestas desde el panel.",
                        },
                    ].map(({ Icon, title, text }) => (
                        <li key={title} className="flex items-start gap-3">
                            <span className="bg-meevent-primary/10 text-meevent-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
                                <Icon className="size-5" aria-hidden="true" />
                            </span>
                            <div>
                                <p className="text-sm font-semibold">{title}</p>
                                <p className="mt-1 text-xs leading-5 text-neutral-500">{text}</p>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
            <div className="space-y-5 border-t border-rose-100 pt-5">
                <ConsentCheckbox
                    id="organizerConsent"
                    checked={accepted}
                    onChange={(e) => setAccepted(e.target.checked)}
                    disabled={pending}
                    label={
                        <>
                            Acepto las{" "}
                            <Link
                                href="/terminos-y-condiciones/organizadores"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-meevent-ink font-medium underline underline-offset-4"
                            >
                                condiciones para organizadores
                                <span className="sr-only"> (se abre en otra pestaña)</span>
                            </Link>{" "}
                            <span className="text-xs text-neutral-500">(versión {version})</span>.
                        </>
                    }
                    error={result?.fieldErrors?.acceptedOrganizerLegal}
                />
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
                    className={cn(
                        "h-auto min-h-[52px] px-4 py-3 text-center whitespace-normal",
                        styles.activate
                    )}
                >
                    Activar mi perfil de organizador
                </SubmitButton>
            </div>
        </form>
    );
    return (
        <Card className="rounded-2xl border-rose-100 bg-white p-4 shadow-sm sm:p-6">{form}</Card>
    );
}
