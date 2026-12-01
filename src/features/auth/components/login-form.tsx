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
import { loginSchema, type LoginFormValues } from "@/features/auth/schemas/auth.schemas";
import { Input } from "@/shared/components/ui/input";
import { applyActionFieldErrors } from "@/shared/lib/apply-action-field-errors";

interface LoginFormProps {
    initialMessage?: string;
    redirectTo?: string;
}

const subscribeToHydration = () => () => undefined;

export function LoginForm({ initialMessage, redirectTo }: LoginFormProps) {
    const router = useRouter();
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
        const actionResult: ActionResult = await loginAction(values).catch(() => ({
            success: false,
            message: "No se pudo iniciar sesión. Intenta nuevamente.",
            code: "CONNECTION_ERROR",
        }));

        if (!actionResult.success) {
            applyActionFieldErrors(actionResult.fieldErrors, setError);
            toast.error(actionResult.message);
            return;
        }

        router.replace(redirectTo ?? actionResult.redirectTo ?? "/");
        router.refresh();
    });

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <form
                method="post"
                action="/iniciar-sesion"
                onSubmit={onSubmit}
                className="flex flex-col"
                noValidate
            >
                <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-2">
                        <label htmlFor="email" className="text-sm leading-none font-medium">
                            Correo
                        </label>
                        <Input
                            id="email"
                            type="email"
                            autoComplete="email"
                            placeholder="Escribe aquí"
                            aria-invalid={!!errors.email}
                            aria-describedby={errors.email ? "email-error" : undefined}
                            className="h-12 rounded-xl border-[#e7e7e7] bg-white px-4 text-[15px] leading-5 font-medium text-[#454545] shadow-none placeholder:text-[#454545] focus-visible:border-[#f2405c] focus-visible:ring-[#f2405c]/15"
                            {...register("email")}
                        />
                        {errors.email ? (
                            <p id="email-error" className="text-xs leading-3 text-[#ff2e2e]">
                                {errors.email.message}
                            </p>
                        ) : null}
                    </div>

                    <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between text-sm leading-none">
                            <label htmlFor="password" className="font-medium">
                                Contraseña
                            </label>
                            <Link
                                href="/recuperar-contrasena"
                                className="text-[#4b4b4b] underline underline-offset-2"
                            >
                                ¿Olvidaste tu contraseña?
                            </Link>
                        </div>
                        <PasswordInput
                            id="password"
                            autoComplete="current-password"
                            placeholder="Escribe aquí"
                            aria-invalid={!!errors.password}
                            aria-describedby={errors.password ? "password-error" : undefined}
                            className="h-12 rounded-[10px] border-[#e7e7e7] bg-white px-4 pr-12 text-[15px] leading-5 font-medium text-[#454545] shadow-none placeholder:text-[#454545] focus-visible:border-[#f2405c] focus-visible:ring-[#f2405c]/15 aria-invalid:border-[#f2405c] aria-invalid:ring-0"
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

                <button
                    type="submit"
                    disabled={isSubmitting || !isHydrated}
                    className="mt-8 flex h-[52px] w-full items-center justify-center gap-2 rounded-lg bg-linear-[188.89deg] from-[#ff3e5d] to-[#ff798e] px-2 text-[15px] leading-5 font-medium text-[#ebf2ff] transition-opacity hover:opacity-95 focus-visible:ring-2 focus-visible:ring-[#f2405c]/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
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
                <GoogleAuthButton mode="login" redirectTo={redirectTo} designed />
            </div>

            <p className="mt-auto pt-6 text-center text-sm leading-none text-black">
                ¿No tienes una cuenta?{" "}
                <Link href="/registro" className="text-[#f2405c]">
                    Regístrate
                </Link>
            </p>

            {isSubmitting ? (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-white/90 lg:left-auto lg:w-2/5 lg:min-w-[560px]"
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
