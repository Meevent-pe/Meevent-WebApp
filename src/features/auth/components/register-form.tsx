"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { registerAction, resendVerificationAction } from "@/features/auth/actions/auth.actions";
import { GoogleAuthButton } from "@/features/auth/components/google-auth-button";
import type { ActionResult } from "@/shared/types/action-result.types";

export function RegisterForm({
    versions,
}: {
    versions: { legal_version: string; organizer_legal_version: string };
}) {
    const [accountType, setAccountType] = useState<"ATTENDEE" | "ORGANIZER">("ATTENDEE");
    const [acceptedLegal, setAcceptedLegal] = useState(false);
    const [acceptedOrganizerLegal, setAcceptedOrganizerLegal] = useState(false);
    const [result, setResult] = useState<ActionResult>();
    const [email, setEmail] = useState("");
    const [pending, startTransition] = useTransition();
    const registration = useMemo(
        () => ({
            accountType,
            acceptedLegal,
            acceptedOrganizerLegal,
            legalVersion: versions.legal_version,
            organizerLegalVersion: versions.organizer_legal_version,
        }),
        [accountType, acceptedLegal, acceptedOrganizerLegal, versions]
    );
    return (
        <div className="space-y-5">
            <label className="block">
                Tipo de cuenta
                <select
                    className="mt-1 w-full rounded border p-2"
                    value={accountType}
                    onChange={(e) => setAccountType(e.target.value as typeof accountType)}
                    disabled={pending}
                >
                    <option value="ATTENDEE">Asistente</option>
                    <option value="ORGANIZER">Organizador</option>
                </select>
            </label>
            <p className="text-sm text-neutral-600">
                {accountType === "ORGANIZER"
                    ? "Podrás ingresar al dashboard. Antes de crear eventos completarás tu perfil con DNI, teléfono y una fecha de nacimiento de 18 años o más; estos datos declarados no verifican tu identidad."
                    : "Registro simple, sin restricción de edad de audiencia."}
            </p>
            <div className="space-y-3 rounded border p-3 text-sm">
                <p>
                    Prueba funcional: aceptación versionada. Los textos legales definitivos aún
                    deben publicarse antes del lanzamiento.
                </p>
                <label className="flex gap-2">
                    <input
                        type="checkbox"
                        checked={acceptedLegal}
                        onChange={(e) => setAcceptedLegal(e.target.checked)}
                    />
                    Acepto términos y privacidad (versión {versions.legal_version}).
                </label>
                {accountType === "ORGANIZER" && (
                    <label className="flex gap-2">
                        <input
                            type="checkbox"
                            checked={acceptedOrganizerLegal}
                            onChange={(e) => setAcceptedOrganizerLegal(e.target.checked)}
                        />
                        Acepto las condiciones de organizador (versión{" "}
                        {versions.organizer_legal_version}).
                    </label>
                )}
            </div>
            <form
                className="space-y-3"
                onSubmit={(e) => {
                    e.preventDefault();
                    const form = new FormData(e.currentTarget);
                    const submittedEmail = String(form.get("email"));
                    setEmail(submittedEmail);
                    startTransition(async () =>
                        setResult(
                            await registerAction({
                                ...registration,
                                fullName: form.get("fullName"),
                                email: submittedEmail,
                                password: form.get("password"),
                                confirmPassword: form.get("confirmPassword"),
                                birthDate: "",
                                phoneNumber: "",
                            })
                        )
                    );
                }}
            >
                <label className="block">
                    Nombre completo
                    <input
                        className="mt-1 w-full rounded border p-2"
                        name="fullName"
                        required
                        minLength={3}
                        maxLength={150}
                        autoComplete="name"
                    />
                </label>
                <label className="block">
                    Correo
                    <input
                        className="mt-1 w-full rounded border p-2"
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                    />
                </label>
                <label className="block">
                    Contraseña
                    <input
                        className="mt-1 w-full rounded border p-2"
                        name="password"
                        type="password"
                        required
                        autoComplete="new-password"
                    />
                </label>
                <p className="text-xs text-neutral-600">
                    Mínimo 8 caracteres, mayúscula, minúscula, número y símbolo @ # $ % ^ & + =.
                    Máximo 72 bytes UTF-8.
                </p>
                <label className="block">
                    Confirmar contraseña
                    <input
                        className="mt-1 w-full rounded border p-2"
                        name="confirmPassword"
                        type="password"
                        required
                        autoComplete="new-password"
                    />
                </label>
                <button
                    className="w-full rounded bg-neutral-900 p-3 text-white disabled:opacity-50"
                    disabled={
                        pending ||
                        !acceptedLegal ||
                        (accountType === "ORGANIZER" && !acceptedOrganizerLegal)
                    }
                >
                    {pending ? "Procesando…" : "Crear cuenta con contraseña"}
                </button>
            </form>
            {result && (
                <div role="status" className="space-y-1 text-sm">
                    <p>{result.message}</p>
                    {Object.entries(result.fieldErrors ?? {}).map(([field, message]) => (
                        <p key={field}>{message}</p>
                    ))}
                    {result.success && (
                        <p>
                            Revisa tu correo para activar la cuenta. Después podrás iniciar sesión.
                        </p>
                    )}
                </div>
            )}
            {email && (
                <button
                    type="button"
                    disabled={pending}
                    className="text-sm underline"
                    onClick={() =>
                        startTransition(async () =>
                            setResult(await resendVerificationAction({ email }))
                        )
                    }
                >
                    Solicitar otro correo de verificación
                </button>
            )}
            <p className="text-center text-sm">
                O registra una cuenta nueva con Google (no vincula una cuenta existente)
            </p>
            {acceptedLegal && (accountType !== "ORGANIZER" || acceptedOrganizerLegal) ? (
                <GoogleAuthButton registration={registration} />
            ) : (
                <p className="text-sm">
                    Marca las aceptaciones para habilitar el registro con Google.
                </p>
            )}
            <p className="text-sm">
                ¿Ya tienes cuenta?{" "}
                <Link className="underline" href="/login">
                    Inicia sesión
                </Link>
            </p>
        </div>
    );
}
