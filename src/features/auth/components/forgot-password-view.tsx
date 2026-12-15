"use client";

import Image from "next/image";
import { useState } from "react";

import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";

export function ForgotPasswordView() {
    const [linkSent, setLinkSent] = useState(false);

    return (
        <AuthPageShell
            heroSrc={
                linkSent ? "/auth/forgot-password-sent-hero.webp" : "/auth/forgot-password-hero.webp"
            }
            heroAlt={
                linkSent
                    ? "Asistentes disfrutando de un evento"
                    : "Asistente disfrutando de un evento"
            }
            backHref="/iniciar-sesion"
        >
            <div className="flex w-full flex-1 flex-col items-center gap-10 pb-2">
                <h1 className="shrink-0 text-center text-[32px] leading-10 font-medium tracking-[-0.035em]">
                    Recupera tu contraseña
                </h1>

                <div className="flex w-full flex-1 flex-col items-center gap-10">
                    <div className="flex w-full flex-col items-center gap-4 text-center">
                        <Image
                            src="/auth/forgot-password-lock.svg"
                            alt=""
                            width={92}
                            height={92}
                            className="size-[92px]"
                            priority
                        />
                        <p className="max-w-[430px] text-base leading-6">
                            Compártenos tu correo y te enviaremos un enlace de recuperación.
                        </p>
                    </div>

                    <ForgotPasswordForm onSent={() => setLinkSent(true)} />
                </div>
            </div>
        </AuthPageShell>
    );
}
