"use client";

import type { ActionResult } from "@/shared/types/action-result.types";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { resendVerificationAction } from "@/features/auth/actions/auth.actions";
import {
    formatAuthEmailCooldown,
    useAuthEmailCooldown,
} from "@/features/auth/hooks/use-auth-email-cooldown";
import {
    resendVerificationSchema,
    type ResendVerificationFormValues,
} from "@/features/auth/schemas/auth.schemas";
import { Input } from "@/shared/components/ui/input";
import { applyActionFieldErrors } from "@/shared/lib/apply-action-field-errors";
import { TurnstileChallenge } from "@/features/checkout/turnstile";
import { useAuthTurnstile } from "@/features/auth/hooks/use-auth-turnstile";

interface ResendVerificationFormProps {
    initialEmail?: string;
    compact?: boolean;
    onConnectionError?: () => void;
}

export function ResendVerificationForm({
    initialEmail = "",
    compact = false,
    onConnectionError,
}: ResendVerificationFormProps) {
    const captcha = useAuthTurnstile();
    const { isCoolingDown, secondsRemaining, startCooldown } = useAuthEmailCooldown();
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<ResendVerificationFormValues>({
        resolver: zodResolver(resendVerificationSchema),
        defaultValues: { email: initialEmail },
    });

    const onSubmit = handleSubmit(async (values) => {
        if (isCoolingDown) return;
        const token = captcha.takeToken();
        if (!token) return;
        const actionResult: ActionResult = await resendVerificationAction(values, token).catch(() => ({
            success: false,
            message: "No se pudo solicitar el reenvío. Intenta nuevamente.",
            code: "CONNECTION_ERROR",
        })).finally(captcha.resetChallenge);

        if (!actionResult.success && actionResult.code === "CONNECTION_ERROR") {
            onConnectionError?.();
            return;
        }

        if (!actionResult.success) {
            applyActionFieldErrors(actionResult.fieldErrors, setError);

            if (actionResult.code === "AUTH_EMAIL_RATE_LIMITED") {
                startCooldown(actionResult.retryAfterSeconds);
            }

            toast.error(actionResult.message);
            return;
        }

        startCooldown();
        toast.success(actionResult.message);
    });

    return (
        <form onSubmit={onSubmit} className="w-full space-y-4 text-left" noValidate>
            {!compact ? (
                <div className="space-y-3">
                    <label htmlFor="resendEmail" className="text-sm font-medium">
                        Correo
                    </label>
                    <Input
                        id="resendEmail"
                        type="email"
                        autoComplete="email"
                        placeholder="Escribe aquí"
                        aria-invalid={!!errors.email}
                        className="h-[52px] rounded-xl px-4 text-base shadow-none"
                        {...register("email")}
                    />
                    {errors.email ? (
                        <p className="text-xs text-[#ff2e2e]">{errors.email.message}</p>
                    ) : null}
                </div>
            ) : (
                <input type="hidden" {...register("email")} />
            )}

            <TurnstileChallenge key={captcha.challenge} action="resend_verification" onToken={captcha.onToken} />
            <button
                type="submit"
                disabled={isSubmitting || isCoolingDown || !captcha.ready}
                className="flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-linear-[187deg] from-[#ff3e5d] to-[#ff798e] px-4 text-base font-medium text-[#ebf2ff] transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
                {isSubmitting ? (
                    <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
                ) : null}
                {isSubmitting
                    ? "Enviando..."
                    : isCoolingDown
                      ? formatAuthEmailCooldown(secondsRemaining)
                      : compact
                        ? "Reenviar enlace"
                        : "Enviar"}
            </button>
        </form>
    );
}
