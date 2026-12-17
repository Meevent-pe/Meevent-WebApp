"use client";

import Image from "next/image";
import { useState } from "react";

import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { AuthWelcomeView } from "@/features/auth/components/auth-welcome-view";
import { RegisterForm } from "@/features/auth/components/register-form";
import { eventReturnPath } from "@/features/auth/lib/auth-navigation";
import type { RegisterFormValues } from "@/features/auth/schemas/auth.schemas";
import { ResendVerificationForm } from "@/features/auth/components/resend-verification-form";

export function RegisterView({
    versions,
    accountType,
    next,
}: {
    versions: { legal_version: string; organizer_legal_version: string };
    accountType: RegisterFormValues["accountType"];
    next?: string;
}) {
    const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
    const [googleRegistration, setGoogleRegistration] = useState<{
        redirectTo?: string;
    } | null>(null);

    if (googleRegistration) {
        return <AuthWelcomeView redirectTo={googleRegistration.redirectTo} />;
    }

    return (
        <AuthPageShell
            showEventStories={!registeredEmail}
            storyAudience={accountType}
            heroSrc={registeredEmail ? "/auth/verification-hero.webp" : "/auth/register-hero.webp"}
            heroAlt={
                registeredEmail
                    ? "Asistentes disfrutando de un evento"
                    : "Artista durante un evento"
            }
        >
            {registeredEmail ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-10 text-center">
                    <header className="space-y-10">
                        <h1 className="text-[32px] leading-10 font-medium">Verificación</h1>
                        <Image
                            src="/auth/send-mail.svg"
                            alt=""
                            width={92}
                            height={92}
                            className="mx-auto size-[92px]"
                        />
                    </header>
                    <div className="w-full space-y-14">
                        <div className="space-y-4">
                            <h2 className="text-2xl leading-6 font-medium">
                                Comprueba tu dirección de correo electrónico
                            </h2>
                            <p className="text-base leading-6">
                                Hemos enviado un enlace de verificación a{" "}
                                <strong className="font-medium">{registeredEmail}</strong>.<br />
                                Revisa tu bandeja de entrada para continuar.
                            </p>
                        </div>
                        <div className="space-y-2">
                            <p className="text-base">Si el enlace no llegó, solicita otro enlace</p>
                            <ResendVerificationForm initialEmail={registeredEmail} compact />
                        </div>
                    </div>
                </div>
            ) : (
                <div className="w-full space-y-3 sm:space-y-6">
                    <header className="space-y-1 text-center sm:space-y-1.5 lg:text-left">
                        <h1 className="text-[1.625rem] leading-tight font-bold tracking-[-0.04em] lg:text-4xl">
                            {accountType === "ORGANIZER"
                                ? "Cuenta de organizador"
                                : "Crea tu cuenta"}
                        </h1>
                        <p className="text-[13px] leading-5 text-[#624954] lg:text-sm">
                            Completa tus datos y verifica tu correo.
                        </p>
                    </header>
                    <RegisterForm
                        versions={versions}
                        accountType={accountType}
                        next={next}
                        onRegistered={setRegisteredEmail}
                        onGoogleRegistered={(redirectTo) =>
                            setGoogleRegistration({
                                redirectTo: eventReturnPath(next) ?? redirectTo,
                            })
                        }
                    />
                </div>
            )}
        </AuthPageShell>
    );
}
