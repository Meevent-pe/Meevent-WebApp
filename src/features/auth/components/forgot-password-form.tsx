"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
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
import { cn } from "@/shared/lib/utils";
import type { ActionResult } from "@/shared/types/action-result.types";

interface ForgotPasswordFormProps {
    onSent?: () => void;
}

export function ForgotPasswordForm({ onSent }: ForgotPasswordFormProps) {
    const [result, setResult] = useState<ActionResult | null>(null);
    const [linkSent, setLinkSent] = useState(false);
    const [successVisible, setSuccessVisible] = useState(false);
    const { isCoolingDown, secondsRemaining, startCooldown } = useAuthEmailCooldown();
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<ForgotPasswordFormValues>({
        resolver: zodResolver(forgotPasswordSchema),
        defaultValues: { email: "" },
    });

    const onSubmit = handleSubmit(async (values) => {
        setResult(null);
        const actionResult: ActionResult = await forgotPasswordAction(values).catch(() => ({
            success: false,
            message: "No se pudo procesar la solicitud. Intenta nuevamente.",
            code: "CONNECTION_ERROR",
        }));
        setResult(actionResult);

        if (!actionResult.success) {
            applyActionFieldErrors(actionResult.fieldErrors, setError);

            if (actionResult.code === "AUTH_EMAIL_RATE_LIMITED") {
                startCooldown(actionResult.retryAfterSeconds);
            }

            return;
        }

        setLinkSent(true);
        setSuccessVisible(true);
        startCooldown();
        onSent?.();
    });

    const resendLocked = isCoolingDown;

    return (
        <form onSubmit={onSubmit} className="w-full space-y-4" noValidate>
            <div className="space-y-3">
                <label htmlFor="recoveryEmail" className="block text-sm leading-none font-medium">
                    Correo
                </label>
                <Input
                    id="recoveryEmail"
                    type="email"
                    autoComplete="email"
                    placeholder="nombre@correo.com"
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? "recoveryEmail-error" : undefined}
                    className="h-[54px] rounded-xl border-[#e7e7e7] bg-white px-4 text-base shadow-none md:text-base"
                    {...register("email")}
                />
                {errors.email?.message ? (
                    <p id="recoveryEmail-error" className="text-xs text-red-600">
                        {errors.email.message}
                    </p>
                ) : null}
            </div>

            {result && !result.success ? (
                <FormAlert type="error" message={result.message} traceId={result.traceId} />
            ) : null}

            {linkSent && successVisible ? (
                <div
                    role="status"
                    className="flex items-start gap-3 rounded-xl border border-[#064115] bg-[#bef9cc] p-3 text-[#064115]"
                >
                    <Image
                        src="/auth/forgot-password-success.svg"
                        alt=""
                        width={28}
                        height={28}
                        className="size-7 shrink-0"
                    />
                    <p className="min-w-0 flex-1 text-sm leading-5 font-medium">
                        Si el correo está registrado, recibirás un enlace para cambiar tu contraseña
                    </p>
                    <button
                        type="button"
                        onClick={() => setSuccessVisible(false)}
                        className="flex size-5 shrink-0 items-center justify-center rounded-sm focus-visible:ring-2 focus-visible:ring-[#064115] focus-visible:outline-none"
                        aria-label="Cerrar mensaje"
                    >
                        <Image
                            src="/auth/toast-close.svg"
                            alt=""
                            width={8}
                            height={8}
                            className="size-2"
                        />
                    </button>
                </div>
            ) : null}

            <div className={cn("space-y-2", !linkSent && "pt-0")}>
                {linkSent || resendLocked ? (
                    <p className="text-center text-base leading-6">
                        {resendLocked
                            ? "Podrás solicitar otro enlace en:"
                            : "Si el enlace no llegó, solicita otro enlace"}
                    </p>
                ) : null}

                <Button
                    type="submit"
                    size="lg"
                    disabled={isSubmitting || resendLocked}
                    className={cn(
                        "h-14 w-full rounded-lg text-base text-[#ebf2ff] shadow-none disabled:opacity-100",
                        resendLocked
                            ? "bg-[#d2d0ce] text-[#6f6e6d]"
                            : "bg-[linear-gradient(187deg,#ff3e5d_0%,#ff798e_100%)] hover:brightness-95"
                    )}
                >
                    {isSubmitting ? (
                        <>
                            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                            Enviando...
                        </>
                    ) : resendLocked ? (
                        formatAuthEmailCooldown(secondsRemaining)
                    ) : linkSent ? (
                        "Enviar otro enlace"
                    ) : (
                        "Enviar"
                    )}
                </Button>
            </div>
        </form>
    );
}
