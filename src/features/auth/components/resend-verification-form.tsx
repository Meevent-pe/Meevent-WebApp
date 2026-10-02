"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { resendVerificationAction } from "@/features/auth/actions/auth.actions";
import {
    forgotPasswordSchema,
    type ForgotPasswordFormValues,
} from "@/features/auth/schemas/auth.schemas";
import { FormField } from "@/shared/components/forms/form-field";
import { FormAlert } from "@/shared/components/forms/form-alert";
import { SubmitButton } from "@/shared/components/forms/submit-button";
import { Input } from "@/shared/components/ui/input";
import { applyActionFieldErrors } from "@/shared/lib/apply-action-field-errors";
import type { ActionResult } from "@/shared/types/action-result.types";

export function ResendVerificationForm() {
    const [result, setResult] = useState<ActionResult>();
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<ForgotPasswordFormValues>({
        resolver: zodResolver(forgotPasswordSchema),
        defaultValues: { email: "" },
    });
    return (
        <form
            noValidate
            className="space-y-5"
            onSubmit={handleSubmit(async (values) => {
                setResult(undefined);
                try {
                    const response = await resendVerificationAction(values);
                    setResult(response);
                    if (!response.success) applyActionFieldErrors(response.fieldErrors, setError);
                } catch {
                    setResult({
                        success: false,
                        message: "No se pudo solicitar el reenvío. Intenta nuevamente.",
                    });
                }
            })}
        >
            <FormField id="resendEmail" label="Correo electrónico" error={errors.email?.message}>
                <Input
                    id="resendEmail"
                    type="email"
                    autoComplete="email"
                    placeholder="nombre@correo.com"
                    disabled={isSubmitting}
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? "resendEmail-error" : undefined}
                    {...register("email")}
                />
            </FormField>
            {result && (
                <FormAlert
                    type={result.success ? "success" : "error"}
                    message={result.message}
                    traceId={result.traceId}
                />
            )}
            <SubmitButton pending={isSubmitting} pendingLabel="Solicitando enlace…">
                Reenviar enlace
            </SubmitButton>
            <p className="text-xs leading-5 text-neutral-500">
                Por seguridad, no confirmamos si un correo está registrado. Si acabas de solicitar
                un enlace, espera antes de intentarlo otra vez.
            </p>
            <Link
                href="/login"
                className="text-meevent-primary block text-center text-sm font-medium hover:underline"
            >
                Volver a iniciar sesión
            </Link>
        </form>
    );
}
