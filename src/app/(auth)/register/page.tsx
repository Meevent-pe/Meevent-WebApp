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
                description="No se pudieron cargar las versiones legales del backend. Intenta recargar cuando esté disponible."
            >
                <a href="/register" className="underline">
                    Reintentar
                </a>
            </AuthCard>
        );
    }
    return (
        <AuthCard
            title="Crea tu cuenta"
            description="Completa tus datos y verifica tu correo para activar la cuenta."
            wide
        >
            <RegisterForm versions={versions} />
        </AuthCard>
    );
}
