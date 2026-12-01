import type { Metadata } from "next";

import { AuthStateLayout } from "@/features/auth/components/auth-state-layout";
import { RegisterView } from "@/features/auth/components/register-view";
import { authApi } from "@/features/auth/server/auth-api.server";

export const metadata: Metadata = {
    title: "Crear cuenta",
};

export default async function RegisterPage() {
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
                    href="/registro"
                    className="text-meevent-primary text-sm font-semibold hover:underline"
                >
                    Reintentar
                </a>
            </AuthStateLayout>
        );
    }
    return <RegisterView versions={versions} />;
}
