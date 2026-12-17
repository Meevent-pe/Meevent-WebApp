import type { Metadata } from "next";
import { getAuthLinkToken } from "@/features/auth/server/auth-link.server";

import { ShieldCheck } from "lucide-react";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";

export const metadata: Metadata = {
    title: "Restablecer contraseña",
};

interface ResetPasswordPageProps {
    searchParams: Promise<{ solicitud?: string }>;
}

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
    const { solicitud } = await searchParams;
    const requestId = (await getAuthLinkToken("reset", solicitud)) ? solicitud : undefined;

    return (
        <AuthPageShell
            heroSrc="/auth/register-hero.webp"
            heroAlt="Artista durante un evento"
            backHref="/iniciar-sesion"
        >
            <div className="flex w-full flex-1 flex-col items-center gap-10 pb-2">
                <h1 className="text-center text-[32px] leading-10 font-medium tracking-[-0.035em]">
                    Crea una nueva contraseña
                </h1>
                <ShieldCheck
                    className="size-[92px] fill-[#ffb3c0] text-[#f2405c]"
                    strokeWidth={1.5}
                    aria-hidden="true"
                />
                <p className="text-center text-base leading-6">
                    Ingresa tu nueva contraseña para completar el proceso de restablecimiento.
                </p>
                <ResetPasswordForm requestId={requestId} />
            </div>
        </AuthPageShell>
    );
}
