"use client";

import type { ActionResult } from "@/shared/types/action-result.types";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { registerAction } from "@/features/auth/actions/auth.actions";
import { GoogleAuthButton } from "@/features/auth/components/google-auth-button";
import { PasswordInput } from "@/features/auth/components/password-input";
import { registerSchema, type RegisterFormValues } from "@/features/auth/schemas/auth.schemas";
import { Input } from "@/shared/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/shared/components/ui/select";
import { applyActionFieldErrors } from "@/shared/lib/apply-action-field-errors";

interface RegisterFormProps {
    versions: { legal_version: string; organizer_legal_version: string };
    onRegistered: (email: string) => void;
    onGoogleRegistered: (redirectTo?: string) => void;
}

const controlClassName =
    "h-12 rounded-xl border-[#e7e7e7] bg-white px-4 text-[15px] font-medium text-[#454545] shadow-none placeholder:text-[#454545] focus-visible:border-[#f2405c] focus-visible:ring-[#f2405c]/15";

export function RegisterForm({ versions, onRegistered, onGoogleRegistered }: RegisterFormProps) {
    const {
        register,
        handleSubmit,
        setError,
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
            accountType: "ATTENDEE",
            acceptedOrganizerLegal: false,
        },
    });

    const [acceptedLegal, accountType, acceptedOrganizerLegal] = useWatch({
        control,
        name: ["acceptedLegal", "accountType", "acceptedOrganizerLegal"],
    });
    const consentsAccepted =
        acceptedLegal && (accountType !== "ORGANIZER" || acceptedOrganizerLegal);

    const onSubmit = handleSubmit(async (values) => {
        const actionResult: ActionResult = await registerAction(values).catch(() => ({
            success: false,
            message: "No se pudo crear la cuenta. Intenta nuevamente.",
            code: "CONNECTION_ERROR",
        }));

        if (!actionResult.success) {
            applyActionFieldErrors(actionResult.fieldErrors, setError);
            toast.error(actionResult.message);
            return;
        }

        toast.success(actionResult.message);
        onRegistered(values.email);
    });

    const fieldError = (message?: string) =>
        message ? <p className="text-xs leading-3 text-[#ff2e2e]">{message}</p> : null;

    return (
        <div className="flex flex-1 flex-col">
            <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
                <div className="grid grid-cols-1 gap-x-3 gap-y-4 sm:grid-cols-2 sm:gap-x-4">
                    <div className="space-y-2 sm:col-span-2">
                        <label htmlFor="fullName" className="text-sm font-medium">
                            Nombre
                        </label>
                        <Input
                            id="fullName"
                            autoComplete="name"
                            placeholder="Escribe aquí"
                            className={controlClassName}
                            aria-invalid={!!errors.fullName}
                            {...register("fullName")}
                        />
                        {fieldError(errors.fullName?.message)}
                    </div>

                    <div className="space-y-2">
                        <label htmlFor="registerEmail" className="text-sm font-medium">
                            Correo
                        </label>
                        <Input
                            id="registerEmail"
                            type="email"
                            autoComplete="email"
                            placeholder="Escribe aquí"
                            className={controlClassName}
                            aria-invalid={!!errors.email}
                            {...register("email")}
                        />
                        {fieldError(errors.email?.message)}
                    </div>

                    <div className="min-w-0 space-y-2">
                        <label htmlFor="accountType" className="text-sm font-medium">
                            Tipo de cuenta
                        </label>
                        <Controller
                            name="accountType"
                            control={control}
                            render={({ field }) => (
                                <Select value={field.value} onValueChange={field.onChange}>
                                    <SelectTrigger
                                        id="accountType"
                                        aria-invalid={!!errors.accountType}
                                        className={`${controlClassName} border transition-colors hover:border-[#f7a4b1] focus-visible:border-[#f2405c] focus-visible:ring-3 focus-visible:ring-[#f2405c]/15 aria-invalid:border-[#f2405c]`}
                                    >
                                        <SelectValue placeholder="Selecciona un tipo de cuenta" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="ATTENDEE">Asistente</SelectItem>
                                        <SelectItem value="ORGANIZER">Organizador</SelectItem>
                                    </SelectContent>
                                </Select>
                            )}
                        />
                        {fieldError(errors.accountType?.message)}
                    </div>

                    <div className="space-y-2">
                        <label htmlFor="registerPassword" className="text-sm font-medium">
                            Contraseña
                        </label>
                        <PasswordInput
                            id="registerPassword"
                            autoComplete="new-password"
                            placeholder="Escribe aquí"
                            className={`${controlClassName} pr-12`}
                            aria-invalid={!!errors.password}
                            {...register("password")}
                        />
                        {fieldError(errors.password?.message)}
                    </div>

                    <div className="space-y-2">
                        <label htmlFor="confirmPassword" className="text-sm font-medium">
                            Verificar contraseña
                        </label>
                        <PasswordInput
                            id="confirmPassword"
                            autoComplete="new-password"
                            placeholder="Escribe aquí"
                            className={`${controlClassName} pr-12`}
                            aria-invalid={!!errors.confirmPassword}
                            {...register("confirmPassword")}
                        />
                        {fieldError(errors.confirmPassword?.message)}
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="flex items-start gap-2 text-sm leading-5">
                        <input
                            type="checkbox"
                            className="mt-0.5 size-5 shrink-0 accent-[#f2405c]"
                            {...register("acceptedLegal")}
                        />
                        <span>
                            Acepto los{" "}
                            <Link
                                href="/terminos-y-condiciones"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#f2405c] underline underline-offset-2"
                            >
                                Términos y Condiciones
                            </Link>{" "}
                            (versión {versions.legal_version}) y declaro haber leído la Política de
                            Privacidad.
                        </span>
                    </label>
                    {fieldError(errors.acceptedLegal?.message)}
                    {accountType === "ORGANIZER" && (
                        <>
                            <label className="flex items-start gap-2 text-sm leading-5">
                                <input
                                    type="checkbox"
                                    className="mt-0.5 size-5 shrink-0 accent-[#f2405c]"
                                    {...register("acceptedOrganizerLegal")}
                                />
                                <span>
                                    Acepto las{" "}
                                    <Link
                                        href="/terminos-y-condiciones#organizadores"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-[#f2405c] underline underline-offset-2"
                                    >
                                        condiciones de organizador
                                    </Link>{" "}
                                    (versión {versions.organizer_legal_version}).
                                </span>
                            </label>
                            {fieldError(errors.acceptedOrganizerLegal?.message)}
                            <p className="text-xs leading-5 text-neutral-500">
                                Podrás entrar al dashboard al activar tu cuenta. Para crear eventos
                                completarás tu perfil y deberás tener 18 años o más.
                            </p>
                        </>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={isSubmitting || !consentsAccepted}
                    className="flex h-[52px] w-full items-center justify-center gap-2 rounded-lg bg-linear-[187deg] from-[#ff3e5d] to-[#ff798e] px-4 text-[15px] font-medium text-[#ebf2ff] hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45"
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
                    disabled={isSubmitting || !consentsAccepted}
                    onSuccess={onGoogleRegistered}
                />
                {!consentsAccepted ? (
                    <p className="mt-2 text-center text-xs text-neutral-500">
                        Acepta los términos y declara haber leído la política para continuar con
                        Google.
                    </p>
                ) : null}
            </div>

            <p className="mt-auto pt-4 text-center text-sm">
                ¿Ya tienes una cuenta?{" "}
                <Link href="/iniciar-sesion" className="text-[#f2405c] underline underline-offset-2">
                    Iniciar sesión
                </Link>
            </p>
        </div>
    );
}
