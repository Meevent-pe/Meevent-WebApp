"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { resetPasswordAction } from "@/features/auth/actions/auth.actions";
import { PasswordInput } from "@/features/auth/components/password-input";
import {
    resetPasswordSchema,
    type ResetPasswordFormValues,
} from "@/features/auth/schemas/auth.schemas";
import { FormAlert } from "@/shared/components/forms/form-alert";
import { FormField } from "@/shared/components/forms/form-field";
import { applyActionFieldErrors } from "@/shared/lib/apply-action-field-errors";
import type { ActionResult } from "@/shared/types/action-result.types";

export function ResetPasswordForm({ token }: { token?: string }) {
    const router = useRouter();
    const [result, setResult] = useState<ActionResult | null>(null);
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<ResetPasswordFormValues>({
        resolver: zodResolver(resetPasswordSchema),
        defaultValues: {
            token: token ?? "",
            password: "",
            confirmPassword: "",
        },
    });

    if (!token) {
        return (
            <div className="space-y-5">
                <FormAlert type="error" message="El enlace no contiene un token de recuperación." />
                <p className="text-center text-sm">
                    <Link
                        href="/recuperar-contrasena"
                        className="text-meevent-primary font-medium hover:underline"
                    >
                        Solicitar un nuevo enlace
                    </Link>
                </p>
            </div>
        );
    }

    const onSubmit = handleSubmit(async (values) => {
        setResult(null);
        let actionResult: ActionResult;
        try {
            actionResult = await resetPasswordAction(values);
        } catch {
            setResult({
                success: false,
                message: "No se pudo guardar la contraseña. Intenta nuevamente.",
            });
            return;
        }
        setResult(actionResult);

        if (!actionResult.success) {
            applyActionFieldErrors(actionResult.fieldErrors, setError);
            return;
        }

        router.replace("/iniciar-sesion?passwordReset=success");
    });

    return (
        <form onSubmit={onSubmit} className="w-full space-y-5" noValidate>
            <fieldset disabled={isSubmitting} className="space-y-5">
                <input type="hidden" {...register("token")} />

                <FormField
                    id="newPassword"
                    label="Nueva contraseña"
                    error={errors.password?.message}
                    hint="Mínimo 8 caracteres, mayúscula, minúscula, número y símbolo @ # $ % ^ & + =. Máximo 72 bytes UTF-8."
                >
                    <PasswordInput
                        id="newPassword"
                        className="h-12 rounded-xl border-[#e7e7e7] bg-white px-4 pr-12 shadow-none focus-visible:border-[#f2405c] focus-visible:ring-[#f2405c]/15"
                        autoComplete="new-password"
                        aria-invalid={!!errors.password}
                        aria-describedby={
                            errors.password ? "newPassword-error" : "newPassword-hint"
                        }
                        {...register("password")}
                    />
                </FormField>

                <FormField
                    id="confirmNewPassword"
                    label="Confirmar nueva contraseña"
                    error={errors.confirmPassword?.message}
                >
                    <PasswordInput
                        id="confirmNewPassword"
                        className="h-12 rounded-xl border-[#e7e7e7] bg-white px-4 pr-12 shadow-none focus-visible:border-[#f2405c] focus-visible:ring-[#f2405c]/15"
                        autoComplete="new-password"
                        aria-invalid={!!errors.confirmPassword}
                        aria-describedby={
                            errors.confirmPassword ? "confirmNewPassword-error" : undefined
                        }
                        {...register("confirmPassword")}
                    />
                </FormField>

                {result ? (
                    <FormAlert
                        type={result.success ? "success" : "error"}
                        message={result.fieldErrors?.token ?? result.message}
                        traceId={result.traceId}
                    />
                ) : null}

                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="h-[52px] w-full rounded-lg bg-linear-[187deg] from-[#ff3e5d] to-[#ff798e] text-[15px] font-medium text-white disabled:opacity-60"
                >
                    {isSubmitting ? "Guardando..." : "Enviar"}
                </button>
            </fieldset>
        </form>
    );
}
