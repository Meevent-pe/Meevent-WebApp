"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, MailCheck, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";

import { forgotPasswordAction } from "@/features/auth/actions/auth.actions";
import {
    formatAuthEmailCooldown,
    useAuthEmailCooldown,
} from "@/features/auth/hooks/use-auth-email-cooldown";
import {
    forgotPasswordSchema,
    type ForgotPasswordFormValues,
} from "@/features/auth/schemas/auth.schemas";
import { FormAlert } from "@/shared/components/forms/form-alert";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { applyActionFieldErrors } from "@/shared/lib/apply-action-field-errors";
import type { ActionResult } from "@/shared/types/action-result.types";
import { TurnstileChallenge } from "@/features/checkout/turnstile";
import { useAuthTurnstile } from "@/features/auth/hooks/use-auth-turnstile";

const headingClass = "text-3xl leading-tight font-bold tracking-[-0.04em] sm:text-4xl";

export function ForgotPasswordForm() {
    const captcha = useAuthTurnstile();
    const [result, setResult] = useState<ActionResult | null>(null);
    const [requestedEmail, setRequestedEmail] = useState<string | null>(null);
    const confirmationHeading = useRef<HTMLHeadingElement>(null);
    const { isCoolingDown, secondsRemaining, startCooldown } = useAuthEmailCooldown();
    const {
        register,
        handleSubmit,
        setError,
        setFocus,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<ForgotPasswordFormValues>({
        resolver: zodResolver(forgotPasswordSchema),
        defaultValues: { email: "" },
    });

    useEffect(() => {
        if (requestedEmail) confirmationHeading.current?.focus();
    }, [requestedEmail]);

    const onSubmit = handleSubmit(async (values) => {
        if (isCoolingDown) return;
        const token = captcha.takeToken();
        if (!token) return;
        setResult(null);
        const actionResult: ActionResult = await forgotPasswordAction(values, token).catch(() => ({
            success: false,
            message: "No se pudo procesar la solicitud. Intenta nuevamente.",
            code: "CONNECTION_ERROR",
        })).finally(captcha.resetChallenge);
        setResult(actionResult);

        if (!actionResult.success) {
            applyActionFieldErrors(actionResult.fieldErrors, setError);

            if (actionResult.code === "AUTH_EMAIL_RATE_LIMITED") {
                startCooldown(actionResult.retryAfterSeconds);
            }

            return;
        }

        setRequestedEmail(requestedEmail ?? values.email);
        startCooldown();
    });

    return (
        <div className="w-full space-y-5 sm:space-y-6">
            {requestedEmail ? (
                <header className="space-y-3 text-center lg:text-left">
                    <span className="text-meevent-ink mx-auto grid size-12 place-items-center rounded-xl bg-rose-100 lg:mx-0">
                        <MailCheck className="size-6" aria-hidden="true" />
                    </span>
                    <h1 className={headingClass} ref={confirmationHeading} tabIndex={-1}>
                        Revisa tu correo
                    </h1>
                    <p className="text-sm leading-relaxed text-[#624954]">
                        Si{" "}
                        <strong className="wrap-break-word text-[#291820]">{requestedEmail}</strong>{" "}
                        está registrado, recibirás un enlace para cambiar tu contraseña.
                    </p>
                </header>
            ) : (
                <header className="space-y-1.5 text-center lg:text-left">
                    <h1 className={headingClass}>Recupera tu contraseña</h1>
                    <p className="text-sm leading-relaxed text-[#624954]">
                        Ingresa el correo de tu cuenta para solicitar un enlace de recuperación.
                    </p>
                </header>
            )}

            <form onSubmit={onSubmit} className="space-y-4" noValidate>
                <div className="space-y-1.5" hidden={Boolean(requestedEmail)}>
                    <label htmlFor="recoveryEmail" className="block text-sm font-medium">
                        Correo electrónico
                    </label>
                    <Input
                        id="recoveryEmail"
                        type="email"
                        autoComplete="email"
                        placeholder="nombre@correo.com"
                        aria-invalid={!!errors.email}
                        aria-describedby={errors.email ? "recoveryEmail-error" : undefined}
                        className="h-11 rounded-lg border-[#ebdfe3] bg-white px-3.5 text-base shadow-none sm:text-sm"
                        {...register("email")}
                    />
                    {errors.email?.message && (
                        <p id="recoveryEmail-error" className="text-xs text-red-700">
                            {errors.email.message}
                        </p>
                    )}
                </div>

                {result && !result.success && (
                    <FormAlert type="error" message={result.message} traceId={result.traceId} />
                )}

                {requestedEmail && (
                    <p className="rounded-xl border border-[#ebdfe3] bg-white px-4 py-3 text-sm leading-relaxed text-[#624954]">
                        Si no encuentras el mensaje, revisa la carpeta de spam o solicita otro
                        enlace.
                    </p>
                )}

                <TurnstileChallenge key={captcha.challenge} action="forgot_password" onToken={captcha.onToken} />
                <Button
                    type="submit"
                    size="lg"
                    variant={requestedEmail ? "outline" : "default"}
                    disabled={isSubmitting || isCoolingDown || !captcha.ready}
                    className={
                        requestedEmail
                            ? "w-full rounded-lg"
                            : "bg-meevent-ink hover:bg-meevent-ink/90 w-full rounded-lg font-semibold"
                    }
                >
                    {isSubmitting ? (
                        <>
                            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                            Enviando...
                        </>
                    ) : isCoolingDown ? (
                        `Solicitar otro enlace en ${formatAuthEmailCooldown(secondsRemaining)}`
                    ) : requestedEmail ? (
                        "Reenviar enlace"
                    ) : (
                        <>
                            Enviar enlace <ArrowRight className="size-4" aria-hidden="true" />
                        </>
                    )}
                </Button>
                {requestedEmail && (
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
                        <button
                            type="button"
                            disabled={isSubmitting}
                            className="text-meevent-ink min-h-11 rounded font-medium underline underline-offset-2 disabled:opacity-50"
                            onClick={() => {
                                setRequestedEmail(null);
                                setResult(null);
                                reset();
                                requestAnimationFrame(() => setFocus("email"));
                            }}
                        >
                            Usar otro correo
                        </button>
                        <Link
                            href="/iniciar-sesion"
                            className="text-meevent-ink flex min-h-11 items-center rounded font-medium underline underline-offset-2"
                        >
                            Volver a iniciar sesión
                        </Link>
                    </div>
                )}
            </form>
        </div>
    );
}
