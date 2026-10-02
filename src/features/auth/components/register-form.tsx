"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, MailCheck, Ticket } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { registerAction, resendVerificationAction } from "@/features/auth/actions/auth.actions";
import { registerSchema, type RegisterFormValues } from "@/features/auth/schemas/auth.schemas";
import { GoogleAuthButton } from "@/features/auth/components/google-auth-button";
import { PasswordInput } from "@/features/auth/components/password-input";
import { ConsentCheckbox } from "@/shared/components/forms/consent-checkbox";
import { FormField } from "@/shared/components/forms/form-field";
import { FormAlert } from "@/shared/components/forms/form-alert";
import { SubmitButton } from "@/shared/components/forms/submit-button";
import { Input } from "@/shared/components/ui/input";
import { Button } from "@/shared/components/ui/button";
import { applyActionFieldErrors } from "@/shared/lib/apply-action-field-errors";
import type { ActionResult } from "@/shared/types/action-result.types";

export function RegisterForm({
    versions,
}: {
    versions: { legal_version: string; organizer_legal_version: string };
}) {
    const [result, setResult] = useState<ActionResult>();
    const [registeredEmail, setRegisteredEmail] = useState<string>();
    const [resendResult, setResendResult] = useState<ActionResult>();
    const [resending, startResend] = useTransition();
    const {
        register,
        control,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<RegisterFormValues>({
        resolver: zodResolver(registerSchema),
        defaultValues: {
            fullName: "",
            email: "",
            password: "",
            confirmPassword: "",
            birthDate: "",
            phoneNumber: "",
            accountType: "ATTENDEE",
            acceptedLegal: false,
            acceptedOrganizerLegal: false,
            legalVersion: versions.legal_version,
            organizerLegalVersion: versions.organizer_legal_version,
        },
    });
    const [accountType, acceptedLegal, acceptedOrganizerLegal] = useWatch({
        control,
        name: ["accountType", "acceptedLegal", "acceptedOrganizerLegal"],
    });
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
    if (registeredEmail)
        return (
            <div className="space-y-6 text-center">
                <span className="bg-meevent-primary/10 text-meevent-primary mx-auto flex size-16 items-center justify-center rounded-2xl">
                    <MailCheck className="size-8" aria-hidden="true" />
                </span>
                <div>
                    <h2 className="text-xl font-semibold">Un paso más y estás dentro</h2>
                    <p className="mt-2 text-sm leading-6 text-neutral-600">
                        Revisa el enlace de verificación en{" "}
                        <strong className="break-all text-neutral-900">{registeredEmail}</strong>.
                        También puedes revisar tu carpeta de spam.
                    </p>
                </div>
                {resendResult && (
                    <FormAlert
                        type={resendResult.success ? "success" : "error"}
                        message={resendResult.message}
                        traceId={resendResult.traceId}
                    />
                )}
                <Button
                    className="h-12 w-full rounded-full"
                    variant="outline"
                    disabled={resending}
                    onClick={() =>
                        startResend(async () => {
                            try {
                                setResendResult(
                                    await resendVerificationAction({ email: registeredEmail })
                                );
                            } catch {
                                setResendResult({
                                    success: false,
                                    message: "No se pudo solicitar el reenvío. Intenta nuevamente.",
                                });
                            }
                        })
                    }
                >
                    {resending ? "Solicitando…" : "Reenviar enlace"}
                </Button>
                <Link
                    className="text-meevent-primary block text-sm font-medium hover:underline"
                    href="/login"
                >
                    Volver a iniciar sesión
                </Link>
            </div>
        );
    return (
        <form
            noValidate
            className="space-y-5"
            onSubmit={handleSubmit(async (values) => {
                setResult(undefined);
                try {
                    const response = await registerAction(values);
                    setResult(response);
                    if (!response.success) applyActionFieldErrors(response.fieldErrors, setError);
                    else setRegisteredEmail(values.email);
                } catch {
                    setResult({
                        success: false,
                        message: "No se pudo crear tu cuenta. Intenta nuevamente.",
                    });
                }
            })}
        >
            <fieldset disabled={isSubmitting} className="space-y-5">
                <fieldset>
                    <legend className="mb-2 text-sm font-medium text-neutral-800">
                        ¿Cómo quieres empezar?
                    </legend>
                    <div className="grid grid-cols-2 gap-3">
                        {[
                            {
                                value: "ATTENDEE",
                                label: "Asistente",
                                hint: "Encuentra tu próximo plan",
                                Icon: Ticket,
                            },
                            {
                                value: "ORGANIZER",
                                label: "Organizador",
                                hint: "Dale vida a tus eventos",
                                Icon: CalendarDays,
                            },
                        ].map(({ value, label, hint, Icon }) => (
                            <label key={value} className="cursor-pointer">
                                <input
                                    type="radio"
                                    value={value}
                                    className="peer sr-only"
                                    {...register("accountType")}
                                />
                                <span className="peer-checked:border-meevent-primary peer-checked:bg-meevent-primary/5 peer-focus-visible:ring-meevent-primary/40 flex h-full flex-col gap-1 rounded-xl border border-neutral-200 p-3 peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2">
                                    <Icon
                                        className="text-meevent-primary mb-1 size-5"
                                        aria-hidden="true"
                                    />
                                    <span className="text-sm font-semibold">{label}</span>
                                    <span className="text-xs leading-5 text-neutral-500">
                                        {hint}
                                    </span>
                                </span>
                            </label>
                        ))}
                    </div>
                </fieldset>
                {accountType === "ORGANIZER" && (
                    <p className="rounded-xl bg-neutral-50 p-3 text-xs leading-5 text-neutral-600">
                        Entra al dashboard al activar tu cuenta. Para crear eventos completarás tu
                        perfil y deberás tener 18 años o más.
                    </p>
                )}
                <FormField
                    id="registerName"
                    label="Nombre completo"
                    error={errors.fullName?.message}
                >
                    <Input
                        id="registerName"
                        autoComplete="name"
                        placeholder="Tu nombre y apellido"
                        maxLength={150}
                        aria-invalid={!!errors.fullName}
                        aria-describedby={errors.fullName ? "registerName-error" : undefined}
                        {...register("fullName")}
                    />
                </FormField>
                <FormField
                    id="registerEmail"
                    label="Correo electrónico"
                    error={errors.email?.message}
                >
                    <Input
                        id="registerEmail"
                        type="email"
                        autoComplete="email"
                        placeholder="nombre@correo.com"
                        aria-invalid={!!errors.email}
                        aria-describedby={errors.email ? "registerEmail-error" : undefined}
                        {...register("email")}
                    />
                </FormField>
                <FormField
                    id="registerPassword"
                    label="Contraseña"
                    error={errors.password?.message}
                    hint="8 caracteres o más, mayúscula, minúscula, número y símbolo @ # $ % ^ & + =. Máximo 72 bytes UTF-8."
                >
                    <PasswordInput
                        id="registerPassword"
                        autoComplete="new-password"
                        placeholder="Crea una contraseña segura"
                        aria-invalid={!!errors.password}
                        aria-describedby={
                            errors.password ? "registerPassword-error" : "registerPassword-hint"
                        }
                        {...register("password")}
                    />
                </FormField>
                <FormField
                    id="registerConfirm"
                    label="Confirmar contraseña"
                    error={errors.confirmPassword?.message}
                >
                    <PasswordInput
                        id="registerConfirm"
                        autoComplete="new-password"
                        placeholder="Repite tu contraseña"
                        aria-invalid={!!errors.confirmPassword}
                        aria-describedby={
                            errors.confirmPassword ? "registerConfirm-error" : undefined
                        }
                        {...register("confirmPassword")}
                    />
                </FormField>
                <div className="space-y-3 border-t border-neutral-100 pt-4">
                    <ConsentCheckbox
                        id="acceptedLegal"
                        label={
                            <>
                                Acepto los términos y la política de privacidad{" "}
                                <span className="text-xs text-neutral-500">
                                    (versión {versions.legal_version})
                                </span>
                                .
                            </>
                        }
                        error={errors.acceptedLegal?.message}
                        {...register("acceptedLegal")}
                    />
                    {accountType === "ORGANIZER" && (
                        <ConsentCheckbox
                            id="acceptedOrganizerLegal"
                            label={
                                <>
                                    Acepto las condiciones para organizadores{" "}
                                    <span className="text-xs text-neutral-500">
                                        (versión {versions.organizer_legal_version})
                                    </span>
                                    .
                                </>
                            }
                            error={errors.acceptedOrganizerLegal?.message}
                            {...register("acceptedOrganizerLegal")}
                        />
                    )}
                    <p className="text-xs leading-5 text-neutral-500">
                        Los documentos legales definitivos están pendientes de publicación. El
                        registro aún no está listo para lanzamiento público.
                    </p>
                </div>
                {result && !result.success && (
                    <FormAlert type="error" message={result.message} traceId={result.traceId} />
                )}
                <SubmitButton pending={isSubmitting} pendingLabel="Creando tu cuenta…">
                    Crear mi cuenta
                </SubmitButton>
            </fieldset>
            <div className="flex items-center gap-3 text-xs text-neutral-400">
                <span className="h-px flex-1 bg-neutral-200" />o regístrate con
                <span className="h-px flex-1 bg-neutral-200" />
            </div>
            {acceptedLegal && (accountType !== "ORGANIZER" || acceptedOrganizerLegal) ? (
                <GoogleAuthButton registration={registration} disabled={isSubmitting} />
            ) : (
                <p className="rounded-xl bg-neutral-50 p-3 text-center text-xs leading-5 text-neutral-500">
                    Acepta las condiciones para habilitar el registro con Google.
                </p>
            )}
            <p className="text-center text-sm text-neutral-600">
                ¿Ya tienes cuenta?{" "}
                <Link className="text-meevent-primary font-semibold hover:underline" href="/login">
                    Inicia sesión
                </Link>
            </p>
        </form>
    );
}
