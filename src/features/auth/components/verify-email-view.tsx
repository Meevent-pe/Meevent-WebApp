"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { verifyEmailAction } from "@/features/auth/actions/auth.actions";
import { AuthBrand } from "@/features/auth/components/auth-brand";
import { AuthStateLayout } from "@/features/auth/components/auth-state-layout";
import { AuthWelcomeView } from "@/features/auth/components/auth-welcome-view";
import { ResendVerificationForm } from "@/features/auth/components/resend-verification-form";

type VerificationState =
    | { status: "loading" }
    | { status: "success"; redirectTo?: string }
    | { status: "invalid" }
    | { status: "connection-error" };

interface VerifyEmailViewProps {
    token?: string;
}

export function VerifyEmailView({ token }: VerifyEmailViewProps) {
    const started = useRef(false);
    const [attempt, setAttempt] = useState(0);
    const [state, setState] = useState<VerificationState>(
        token ? { status: "loading" } : { status: "invalid" }
    );

    useEffect(() => {
        if (!token || started.current) return;

        started.current = true;
        void verifyEmailAction({ token })
            .then((result) => {
                window.history.replaceState({}, "", "/verificar-correo");
                if (result.success) {
                    setState({ status: "success", redirectTo: result.redirectTo });
                    return;
                }

                setState(
                    result.code === "CONNECTION_ERROR"
                        ? { status: "connection-error" }
                        : { status: "invalid" }
                );
            })
            .catch(() => {
                window.history.replaceState({}, "", "/verificar-correo");
                setState({ status: "connection-error" });
            });
    }, [token, attempt]);

    if (state.status === "loading") {
        return (
            <main className="relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-white px-4 py-10 text-[#1a1c1e]">
                <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-linear-to-b from-[rgba(184,10,55,0.05)] to-transparent" />
                <div className="pointer-events-none absolute -top-32 right-[-10rem] size-[34rem] rounded-full bg-[rgba(253,140,157,0.18)] blur-3xl" />
                <div className="pointer-events-none absolute -bottom-56 left-[-12rem] size-[32rem] rounded-full bg-[rgba(253,140,157,0.16)] blur-3xl" />
                <section
                    className="relative z-10 flex flex-col items-center gap-5 text-center"
                    role="status"
                    aria-live="polite"
                >
                    <AuthBrand />
                    <h1 className="text-[32px] leading-10 font-semibold tracking-[-0.01em]">
                        Validando correo
                    </h1>
                    <Image
                        src="/auth/validating-email.png"
                        alt="Ilustración de verificación de correo"
                        width={446}
                        height={379}
                        priority
                        className="h-auto w-[min(446px,88vw)]"
                    />
                    <p className="text-2xl leading-10">Espera un momento...</p>
                </section>
            </main>
        );
    }

    if (state.status === "connection-error") {
        return (
            <AuthStateLayout title="Error de conexión" iconSrc="/auth/connection-error.svg">
                <p className="max-w-[480px] text-base leading-6">
                    Estamos experimentando fallos en la conexión. Por favor, intenta nuevamente más
                    tarde.
                </p>
                <button
                    type="button"
                    onClick={() => {
                        started.current = false;
                        setState({ status: "loading" });
                        setAttempt((current) => current + 1);
                    }}
                    className="mt-2 h-14 w-full rounded-lg bg-linear-[187deg] from-[#ff3e5d] to-[#ff798e] px-4 text-base font-medium text-white"
                >
                    Volver a intentar
                </button>
                <Link href="/" className="text-sm text-neutral-600 underline underline-offset-2">
                    Volver al inicio
                </Link>
            </AuthStateLayout>
        );
    }

    if (state.status === "invalid") {
        return (
            <AuthStateLayout title="Enlace inválido" iconSrc="/auth/link-invalid.svg">
                <p className="max-w-[480px] text-base leading-6">
                    Puede haber expirado o haber sido utilizado. Solicita uno nuevo para continuar
                    con tu registro.
                </p>
                <ResendVerificationForm
                    onConnectionError={() => setState({ status: "connection-error" })}
                />
            </AuthStateLayout>
        );
    }

    return <AuthWelcomeView redirectTo={state.redirectTo} />;
}
