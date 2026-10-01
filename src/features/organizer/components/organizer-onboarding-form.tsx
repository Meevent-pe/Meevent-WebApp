"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { onboardOrganizerAction } from "@/features/organizer/actions/organizer.actions";
import type { ActionResult } from "@/shared/types/action-result.types";

export function OrganizerOnboardingForm({ version }: { version: string }) {
    const router = useRouter();
    const [accepted, setAccepted] = useState(false);
    const [pending, startTransition] = useTransition();
    const [result, setResult] = useState<ActionResult>();
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                startTransition(async () => {
                    const response = await onboardOrganizerAction({
                        acceptedOrganizerLegal: accepted,
                        organizerLegalVersion: version,
                    });
                    setResult(response);
                    if (response.success) {
                        router.replace(response.redirectTo ?? "/organizer/dashboard");
                        router.refresh();
                    }
                });
            }}
        >
            <p className="text-sm">
                Conservarás tus funciones de asistente y entrarás al dashboard sin volver a iniciar
                sesión. Completarás el perfil antes de crear eventos.
            </p>
            <p className="text-sm">
                Prueba funcional: los textos legales definitivos están pendientes de publicación.
            </p>
            <label className="flex gap-2">
                <input
                    type="checkbox"
                    checked={accepted}
                    onChange={(e) => setAccepted(e.target.checked)}
                />
                Acepto las condiciones de organizador (versión {version}).
            </label>
            <button
                disabled={pending || !accepted}
                className="w-full rounded bg-neutral-900 p-3 text-white disabled:opacity-50"
            >
                {pending ? "Procesando…" : "Activar perfil de organizador"}
            </button>
            {result && <p role="status">{result.message}</p>}
        </form>
    );
}
