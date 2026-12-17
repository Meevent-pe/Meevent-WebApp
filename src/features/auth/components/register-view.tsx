"use client";

import { Mail } from "lucide-react";
import Link from "next/link";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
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
    const [showConfirmation, setShowConfirmation] = useState(false);
    const [googleRegistration, setGoogleRegistration] = useState<{
        redirectTo?: string;
    } | null>(null);

    if (googleRegistration) {
        return <AuthWelcomeView redirectTo={googleRegistration.redirectTo} />;
    }

    return (
        <AuthPageShell
            showEventStories
            storyAudience={accountType}
            heroSrc="/auth/register-hero.webp"
            heroAlt="Artista durante un evento"
        >
            <div className="w-full space-y-3 sm:space-y-6">
                <header className="space-y-1 text-center sm:space-y-1.5 lg:text-left">
                    <h1 className="text-[1.625rem] leading-tight font-bold tracking-[-0.04em] lg:text-4xl">
                        {accountType === "ORGANIZER" ? "Cuenta de organizador" : "Crea tu cuenta"}
                    </h1>
                    <p className="text-[13px] leading-5 text-[#624954] lg:text-sm">
                        Completa tus datos y verifica tu correo.
                    </p>
                </header>
                <RegisterForm
                    versions={versions}
                    accountType={accountType}
                    next={next}
                    onRegistered={(email) => {
                        setRegisteredEmail(email);
                        setShowConfirmation(true);
                    }}
                    onGoogleRegistered={(redirectTo) =>
                        setGoogleRegistration({ redirectTo: eventReturnPath(next) ?? redirectTo })
                    }
                />
                {registeredEmail && (
                    <button
                        type="button"
                        onClick={() => setShowConfirmation(true)}
                        className="text-meevent-ink text-sm font-medium underline underline-offset-2"
                    >
                        Consultar el aviso de verificación
                    </button>
                )}
            </div>
            <AlertDialog open={showConfirmation} onOpenChange={setShowConfirmation}>
                <AlertDialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl border-[#ebdfe3] bg-white text-[#291820]">
                    <div className="text-meevent-ink grid size-12 place-items-center rounded-xl bg-rose-50">
                        <Mail className="size-6" aria-hidden="true" />
                    </div>
                    <AlertDialogTitle>Comprueba tu correo electrónico</AlertDialogTitle>
                    <AlertDialogDescription className="leading-relaxed">
                        Enviamos un enlace de verificación a{" "}
                        <strong className="font-semibold break-all text-[#291820]">
                            {registeredEmail}
                        </strong>
                        . Abre el correo para activar tu cuenta.
                    </AlertDialogDescription>
                    <div className="space-y-2 border-t border-rose-100 pt-4">
                        <p className="text-sm text-neutral-600">
                            Si el mensaje no llega, revisa la carpeta de spam o solicita otro
                            enlace.
                        </p>
                        {registeredEmail && (
                            <ResendVerificationForm initialEmail={registeredEmail} compact />
                        )}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <Link
                            href={
                                next
                                    ? `/iniciar-sesion?${new URLSearchParams({ next })}`
                                    : "/iniciar-sesion"
                            }
                            className="text-meevent-ink text-sm font-medium underline underline-offset-2"
                        >
                            Ir a iniciar sesión
                        </Link>
                        <AlertDialogCancel>Entendido</AlertDialogCancel>
                    </div>
                </AlertDialogContent>
            </AlertDialog>
        </AuthPageShell>
    );
}
