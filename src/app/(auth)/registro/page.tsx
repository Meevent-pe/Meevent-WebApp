import type { Metadata } from "next";
import { GoogleOAuthProvider } from "@/features/auth/components/google-oauth-provider";

import { AuthStateLayout } from "@/features/auth/components/auth-state-layout";
import { RegisterView } from "@/features/auth/components/register-view";
import { authApi } from "@/features/auth/server/auth-api.server";
import { registrationHref, registrationJourney } from "@/features/auth/lib/auth-navigation";

export const metadata: Metadata = {
    title: "Crear cuenta",
};

export default async function RegisterPage({
    searchParams,
}: {
    searchParams: Promise<{ next?: string }>;
}) {
    const { accountType, next } = registrationJourney((await searchParams).next);
    let versions;
    try {
        versions = await authApi.legalVersions();
    } catch {
        return (
            <AuthStateLayout title="Registro no disponible" iconSrc="/auth/connection-error.svg">
                <p>
                    No pudimos cargar las condiciones necesarias para crear tu cuenta. Intenta
                    nuevamente en unos momentos.
                </p>
                <a
                    href={registrationHref(next)}
                    className="text-meevent-primary text-sm font-semibold hover:underline"
                >
                    Reintentar
                </a>
            </AuthStateLayout>
        );
    }
    return (
        <GoogleOAuthProvider>
            <RegisterView
                key={next ?? accountType}
                versions={versions}
                accountType={accountType}
                next={next}
            />
        </GoogleOAuthProvider>
    );
}
