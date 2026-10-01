"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateOrganizerProfileAction } from "@/features/organizer/actions/organizer.actions";
import type { OrganizerProfileDto } from "@/features/organizer/schemas/organizer-api.schemas";
import type { ActionResult } from "@/shared/types/action-result.types";

export function OrganizerProfileForm({ profile }: { profile: OrganizerProfileDto }) {
    const [result, setResult] = useState<ActionResult>();
    const [pending, startTransition] = useTransition();
    const router = useRouter();
    return (
        <form
            className="space-y-4 rounded border bg-white p-5"
            onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                startTransition(async () => {
                    const response = await updateOrganizerProfileAction(Object.fromEntries(form));
                    setResult(response);
                    if (response.success) router.refresh();
                });
            }}
        >
            <p>
                {profile.profileComplete
                    ? "Perfil completo para crear eventos."
                    : `Datos pendientes: ${profile.missingFields.join(", ")}.`}
            </p>
            <p className="text-sm text-neutral-600">
                Perfil completo no significa identidad verificada. El DNI, RUC y teléfono son datos
                declarados, no verificaciones externas.
            </p>
            <label className="block">
                Nombre legal
                <input
                    className="mt-1 w-full rounded border p-2"
                    name="legalName"
                    defaultValue={profile.legalName ?? ""}
                    required
                    maxLength={150}
                    autoComplete="name"
                />
            </label>
            <label className="block">
                Nombre público
                <input
                    className="mt-1 w-full rounded border p-2"
                    name="displayName"
                    defaultValue={profile.displayName ?? ""}
                    required
                    maxLength={120}
                />
            </label>
            <label className="block">
                DNI
                <input
                    className="mt-1 w-full rounded border p-2"
                    name="dni"
                    defaultValue={profile.dni ?? ""}
                    required
                    pattern="[0-9]{8}"
                    inputMode="numeric"
                />
            </label>
            <label className="block">
                Fecha de nacimiento (18 años o más)
                <input
                    className="mt-1 w-full rounded border p-2"
                    name="birthDate"
                    type="date"
                    defaultValue={profile.birthDate ?? ""}
                    required
                    autoComplete="bday"
                />
            </label>
            <label className="block">
                Teléfono internacional
                <input
                    className="mt-1 w-full rounded border p-2"
                    name="contactPhone"
                    type="tel"
                    defaultValue={profile.contactPhone ?? ""}
                    placeholder="+51912345678"
                    required
                    autoComplete="tel"
                />
            </label>
            <label className="block">
                RUC (opcional)
                <input
                    className="mt-1 w-full rounded border p-2"
                    name="ruc"
                    defaultValue={profile.ruc ?? ""}
                    pattern="[0-9]{11}"
                    inputMode="numeric"
                />
            </label>
            {profile.ruc && (
                <p className="text-xs">
                    Dejar el RUC vacío conserva el valor guardado: el contrato PATCH no permite
                    eliminarlo.
                </p>
            )}
            <label className="block">
                Descripción (opcional)
                <textarea
                    className="mt-1 w-full rounded border p-2"
                    name="bio"
                    defaultValue={profile.bio ?? ""}
                />
            </label>
            <button
                disabled={pending}
                className="rounded bg-neutral-900 px-4 py-2 text-white disabled:opacity-50"
            >
                {pending ? "Guardando…" : "Guardar perfil"}
            </button>
            {result && (
                <div role="status">
                    <p>{result.message}</p>
                    {Object.entries(result.fieldErrors ?? {}).map(([field, message]) => (
                        <p key={field}>{message}</p>
                    ))}
                </div>
            )}
        </form>
    );
}
