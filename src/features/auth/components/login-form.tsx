"use client";

import type { ActionResult } from "@/shared/types/action-result.types";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { loginAction } from "@/features/auth/actions/auth.actions";
import { GoogleAuthButton } from "@/features/auth/components/google-auth-button";
import { PasswordInput } from "@/features/auth/components/password-input";
import { registrationHref } from "@/features/auth/lib/auth-navigation";
import { loginSchema, type LoginFormValues } from "@/features/auth/schemas/auth.schemas";
import { Input } from "@/shared/components/ui/input";
import { applyActionFieldErrors } from "@/shared/lib/apply-action-field-errors";
import { TurnstileChallenge } from "@/features/checkout/turnstile";
import { useAuthTurnstile } from "@/features/auth/hooks/use-auth-turnstile";

interface LoginFormProps {
    initialMessage?: string;
    redirectTo?: string;
    compact?: boolean;
}

const subscribeToHydration = () => () => undefined;

export function LoginForm({ initialMessage, redirectTo, compact = false }: LoginFormProps) {
    const router = useRouter();
    const captcha = useAuthTurnstile();
    const isHydrated = useSyncExternalStore(
        subscribeToHydration,
        () => true,
        () => false
    );
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<LoginFormValues>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: "",
            password: "",
        },
    });

    useEffect(() => {
        const currentUrl = new URL(window.location.href);
        const hadSensitiveQuery =
            currentUrl.searchParams.has("email") || currentUrl.searchParams.has("password");

        if (hadSensitiveQuery) {
            currentUrl.searchParams.delete("email");
            currentUrl.searchParams.delete("password");
            window.history.replaceState(window.history.state, "", currentUrl);
        }

        if (initialMessage) {
            toast.success(initialMessage);
        }
    }, [initialMessage]);

    const onSubmit = handleSubmit(async (values) => {
        const token = captcha.takeToken();
        if (!token) return;
        const actionResult: ActionResult = await loginAction(values, token).catch(() => ({
            success: false,
            message: "No se pudo iniciar sesión. Intenta nuevamente.",
            code: "CONNECTION_ERROR",
        })).finally(captcha.resetChallenge);

        if (!actionResult.success) {
            applyActionFieldErrors(actionResult.fieldErrors, setError);
            toast.error(actionResult.message);
            return;
        }

        router.replace(redirectTo ?? actionResult.redirectTo ?? "/");
        router.refresh();
    });

    return (
        <div className="min-w-0">
            <form method="post" onSubmit={onSubmit} className="flex flex-col" noValidate>
                <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-2">
                        <label htmlFor="email" className="text-sm leading-none font-medium">
                            Correo
                        </label>
                        <Input
                            id="email"
                            type="email"
                            autoComplete="email"
                            aria-invalid={!!errors.email}
                            aria-describedby={errors.email ? "email-error" : undefined}
                            className="h-11 rounded-lg border-[#ebdfe3] bg-white px-3.5 text-base leading-5 text-[#291820] shadow-none placeholder:text-neutral-500 focus-visible:border-[#f2405c] focus-visible:ring-[#f2405c]/15 sm:text-sm"
                            {...register("email")}
                        />
                        {errors.email ? (
                            <p id="email-error" className="text-xs leading-3 text-[#ff2e2e]">
                                {errors.email.message}
                            </p>
                        ) : null}
                    </div>

                    <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 text-sm leading-tight">
                            <label htmlFor="password" className="font-medium">
                                Contraseña
                            </label>
                            <Link
                                href="/recuperar-contrasena"
                                className="text-meevent-ink text-xs underline-offset-2 hover:underline sm:text-sm"
                            >
                                ¿Olvidaste tu contraseña?
                            </Link>
                        </div>
                        <PasswordInput
                            id="password"
                            autoComplete="current-password"
                            aria-invalid={!!errors.password}
                            aria-describedby={errors.password ? "password-error" : undefined}
                            className="h-11 rounded-lg border-[#ebdfe3] bg-white px-3.5 pr-12 text-base leading-5 text-[#291820] shadow-none placeholder:text-neutral-500 focus-visible:border-[#f2405c] focus-visible:ring-[#f2405c]/15 aria-invalid:border-[#f2405c] aria-invalid:ring-0 sm:text-sm"
                            {...register("password")}
                        />
                        {errors.password?.message ? (
                            <p
                                id="password-error"
                                role="alert"
                                className="text-xs leading-3 text-[#ff2e2e]"
                            >
                                {errors.password.message}
                            </p>
                        ) : null}
                    </div>
                </div>

                <TurnstileChallenge key={captcha.challenge} action="login" onToken={captcha.onToken} />
                <button
                    type="submit"
                    disabled={isSubmitting || !isHydrated || !captcha.ready}
                    className="bg-meevent-ink hover:bg-meevent-ink/90 mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold text-white transition-colors focus-visible:ring-2 focus-visible:ring-[#f2405c]/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {isSubmitting ? (
                        <>
                            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                            Procesando...
                        </>
                    ) : (
                        "Iniciar sesión"
                    )}
                </button>
            </form>

            <div className="mt-4 space-y-3">
                <GoogleAuthButton
                    mode="login"
                    redirectTo={redirectTo}
                    designed
                    disabled={isSubmitting || !captcha.ready}
                    captcha={captcha}
                />
            </div>

            <p className="mt-5 text-center text-sm leading-relaxed text-[#624954]">
                ¿No tienes una cuenta?{" "}
                <Link
                    href={registrationHref(redirectTo)}
                    className="text-meevent-ink font-semibold underline-offset-2 hover:underline"
                >
                    Regístrate
                </Link>
            </p>

            {isSubmitting && !compact ? (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-white/90 lg:left-auto lg:w-[42%] lg:min-w-[28rem]"
                    role="status"
                    aria-live="polite"
                >
                    <div className="flex flex-col items-center gap-2 p-2 text-center">
                        <LoaderCircle
                            className="size-12 animate-spin text-[#f2405c]"
                            aria-hidden="true"
                        />
                        <p className="text-2xl leading-10 font-semibold tracking-[-0.01em]">
                            Iniciando sesión
                        </p>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
