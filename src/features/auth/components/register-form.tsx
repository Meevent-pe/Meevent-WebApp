"use client";

import type { ActionResult } from "@/shared/types/action-result.types";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { registerAction } from "@/features/auth/actions/auth.actions";
import { GoogleAuthButton } from "@/features/auth/components/google-auth-button";
import { PasswordInput } from "@/features/auth/components/password-input";
import { registrationHref } from "@/features/auth/lib/auth-navigation";
import { registerSchema, type RegisterFormValues } from "@/features/auth/schemas/auth.schemas";
import { legalLinks } from "@/features/legal/links";
import { ConsentCheckbox } from "@/shared/components/forms/consent-checkbox";
import { Input } from "@/shared/components/ui/input";
import { applyActionFieldErrors } from "@/shared/lib/apply-action-field-errors";
import { cn } from "@/shared/lib/utils";
import { TurnstileChallenge } from "@/features/checkout/turnstile";
import { useAuthTurnstile } from "@/features/auth/hooks/use-auth-turnstile";

interface RegisterFormProps {
    versions: { legal_version: string; organizer_legal_version: string };
    accountType: RegisterFormValues["accountType"];
    next?: string;
    onRegistered: (email: string) => void;
    onGoogleRegistered: (redirectTo?: string) => void;
}

const controlClassName =
    "h-11 rounded-lg border-[#ebdfe3] bg-white px-3.5 text-base text-[#291820] shadow-none placeholder:text-neutral-500 sm:text-sm focus-visible:border-[#f2405c] focus-visible:ring-[#f2405c]/15";

export function RegisterForm({
    versions,
    accountType,
    next,
    onRegistered,
    onGoogleRegistered,
}: RegisterFormProps) {
    const captcha = useAuthTurnstile();
    const {
        register,
        handleSubmit,
        setError,
        resetField,
        control,
        formState: { errors, isSubmitting },
    } = useForm<RegisterFormValues>({
        resolver: zodResolver(registerSchema),
        defaultValues: {
            fullName: "",
            birthDate: "",
            email: "",
            phoneNumber: "",
            password: "",
            confirmPassword: "",
            acceptedLegal: false,
            legalVersion: versions.legal_version,
            organizerLegalVersion: versions.organizer_legal_version,
            accountType,
            acceptedOrganizerLegal: false,
        },
    });

    const [acceptedLegal, acceptedOrganizerLegal] = useWatch({
        control,
        name: ["acceptedLegal", "acceptedOrganizerLegal"],
    });
    const acceptsOrganizerTerms = accountType === "ORGANIZER";
    const consentsAccepted = acceptedLegal && (!acceptsOrganizerTerms || acceptedOrganizerLegal);

    const onSubmit = handleSubmit(async (values) => {
        const token = captcha.takeToken();
        if (!token) return;
        const actionResult: ActionResult = await registerAction(values, next, token).catch(() => ({
            success: false,
            message: "No se pudo crear la cuenta. Intenta nuevamente.",
            code: "CONNECTION_ERROR",
        })).finally(captcha.resetChallenge);

        if (!actionResult.success) {
            applyActionFieldErrors(actionResult.fieldErrors, setError);
            toast.error(actionResult.message);
            return;
        }

        resetField("password");
        resetField("confirmPassword");
        onRegistered(values.email);
    });

    const fieldError = (message?: string) =>
        message ? <p className="text-xs leading-3 text-[#ff2e2e]">{message}</p> : null;

    return (
        <div className="min-w-0">
            <form onSubmit={onSubmit} className="flex flex-col gap-2.5 sm:gap-4" noValidate>
                <div className="grid grid-cols-1 gap-x-3 gap-y-2 min-[360px]:grid-cols-2 sm:gap-x-4 sm:gap-y-4">
                    <div className="space-y-1 min-[360px]:col-span-2 sm:col-span-1 sm:space-y-1.5">
                        <label
                            htmlFor="fullName"
                            className="block text-[13px] leading-5 font-medium sm:text-sm"
                        >
                            Nombre
                        </label>
                        <Input
                            id="fullName"
                            autoComplete="name"
                            className={controlClassName}
                            aria-invalid={!!errors.fullName}
                            {...register("fullName")}
                        />
                        {fieldError(errors.fullName?.message)}
                    </div>

                    <div className="space-y-1 min-[360px]:col-span-2 sm:col-span-1 sm:space-y-1.5">
                        <label
                            htmlFor="registerEmail"
                            className="block text-[13px] leading-5 font-medium sm:text-sm"
                        >
                            Correo
                        </label>
                        <Input
                            id="registerEmail"
                            type="email"
                            autoComplete="email"
                            className={controlClassName}
                            aria-invalid={!!errors.email}
                            {...register("email")}
                        />
                        {fieldError(errors.email?.message)}
                    </div>

                    <div className="space-y-1 sm:space-y-1.5">
                        <label
                            htmlFor="registerPassword"
                            className="block text-[13px] leading-5 font-medium sm:text-sm"
                        >
                            Contraseña
                        </label>
                        <PasswordInput
                            id="registerPassword"
                            autoComplete="new-password"
                            className={`${controlClassName} pr-12`}
                            aria-invalid={!!errors.password}
                            {...register("password")}
                        />
                        {fieldError(errors.password?.message)}
                    </div>

                    <div className="space-y-1 sm:space-y-1.5">
                        <label
                            htmlFor="confirmPassword"
                            className="block text-[13px] leading-5 font-medium sm:text-sm"
                        >
                            Verificar contraseña
                        </label>
                        <PasswordInput
                            id="confirmPassword"
                            autoComplete="new-password"
                            className={`${controlClassName} pr-12`}
                            aria-invalid={!!errors.confirmPassword}
                            {...register("confirmPassword")}
                        />
                        {fieldError(errors.confirmPassword?.message)}
                    </div>
                </div>

                <div className="space-y-1 sm:space-y-1.5">
                    <ConsentCheckbox
                        id="acceptedLegal"
                        animated
                        {...register("acceptedLegal")}
                        error={errors.acceptedLegal?.message}
                        label={
                            <>
                                Acepto los{" "}
                                <Link
                                    href={legalLinks.general.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[#f2405c] underline underline-offset-2"
                                >
                                    Términos y Condiciones
                                </Link>{" "}
                                <span className="hidden sm:inline">
                                    (versión {versions.legal_version}){" "}
                                </span>
                                y declaro haber leído la{" "}
                                <Link
                                    href={legalLinks.privacidad.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[#f2405c] underline underline-offset-2"
                                >
                                    Política de Privacidad
                                </Link>
                                .
                            </>
                        }
                    />
                    {acceptsOrganizerTerms && (
                        <>
                            <ConsentCheckbox
                                id="acceptedOrganizerLegal"
                                animated
                                {...register("acceptedOrganizerLegal")}
                                error={errors.acceptedOrganizerLegal?.message}
                                label={
                                    <>
                                        Acepto las{" "}
                                        <Link
                                            href={legalLinks.organizadores.href}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-[#f2405c] underline underline-offset-2"
                                        >
                                            condiciones de organizador
                                        </Link>
                                        <span className="hidden sm:inline">
                                            {" "}
                                            (versión {versions.organizer_legal_version})
                                        </span>
                                        .
                                    </>
                                }
                            />
                            <p className="text-xs leading-5 text-neutral-500">
                                Debes tener 18 años o más para publicar.
                            </p>
                        </>
                    )}
                </div>

                <TurnstileChallenge key={captcha.challenge} action="signup" onToken={captcha.onToken} />
                <button
                    type="submit"
                    disabled={isSubmitting || !consentsAccepted || !captcha.ready}
                    className="bg-meevent-ink enabled:hover:bg-meevent-ink/90 flex h-11 w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold text-white transition-colors duration-300 disabled:cursor-not-allowed disabled:bg-[#eadde2] disabled:text-[#624954] motion-reduce:transition-none"
                >
                    {isSubmitting ? (
                        <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
                    ) : null}
                    Registrarse
                </button>
            </form>

            <div className="mt-2">
                <GoogleAuthButton
                    mode="register"
                    designed
                    registration={{
                        accountType,
                        acceptedLegal,
                        acceptedOrganizerLegal,
                        legalVersion: versions.legal_version,
                        organizerLegalVersion: versions.organizer_legal_version,
                    }}
                    disabled={isSubmitting || !consentsAccepted || !captcha.ready}
                    captcha={captcha}
                    onSuccess={onGoogleRegistered}
                />
                <div
                    aria-hidden={consentsAccepted}
                    className={cn(
                        "grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-300",
                        consentsAccepted
                            ? "grid-rows-[0fr] opacity-0"
                            : "grid-rows-[1fr] opacity-100"
                    )}
                >
                    <div className="min-h-0 overflow-hidden">
                        <p className="pt-2 text-center text-xs leading-relaxed text-neutral-600">
                            {acceptedLegal && acceptsOrganizerTerms
                                ? "Acepta las condiciones de organizador para continuar con Google."
                                : "Confirma las condiciones para continuar con Google."}
                        </p>
                    </div>
                </div>
            </div>

            <div className="mt-2.5 space-y-1 text-center text-[13px] leading-5 text-[#624954] sm:mt-4 sm:text-sm sm:leading-relaxed">
                <p>
                    ¿Ya tienes una cuenta?{" "}
                    <Link
                        href={
                            next
                                ? `/iniciar-sesion?${new URLSearchParams({ next })}`
                                : "/iniciar-sesion"
                        }
                        className="text-meevent-ink font-medium underline underline-offset-2"
                    >
                        Iniciar sesión
                    </Link>
                </p>
                <p>
                    {acceptsOrganizerTerms ? "¿No eres organizador?" : "¿Eres organizador?"}{" "}
                    <Link
                        href={registrationHref(
                            acceptsOrganizerTerms ? undefined : "/organizador/activacion"
                        )}
                        className="text-meevent-ink font-medium underline underline-offset-2"
                    >
                        {acceptsOrganizerTerms
                            ? "Crea una cuenta como asistente"
                            : "Crea tu cuenta como organizador"}
                    </Link>
                </p>
            </div>
        </div>
    );
}
