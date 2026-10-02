import type { Metadata } from "next";

import { AuthCard } from "@/features/auth/components/auth-card";
import { RegisterForm } from "@/features/auth/components/register-form";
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
            <AuthCard
                title="Registro no disponible"
                description="No pudimos cargar las condiciones necesarias para crear tu cuenta. Intenta nuevamente en unos momentos."
            >
                <a
                    href="/register"
                    className="text-meevent-primary text-sm font-semibold hover:underline"
                >
                    Reintentar
                </a>
            </AuthCard>
        );
    }
    return (
        <AuthCard
            title="Crea tu cuenta"
            description="Encuentra tu próximo plan o empieza a organizarlo. Tú eliges."
            wide
        >
            <RegisterForm versions={versions} />
        </AuthCard>
    );
}
