import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ScreenSkeleton } from "@/shared/components/ui/screen-skeleton";
import { getSession } from "@/features/auth/session.server";
import { authApi } from "@/features/auth/server/auth-api.server";
import { AuthCard } from "@/features/auth/components/auth-card";
import { OrganizerOnboardingForm } from "@/features/organizer/components/organizer-onboarding-form";

export const metadata: Metadata = {
    title: "Empieza a organizar | Meevent",
    robots: { index: false, follow: false },
};
export default async function OrganizerOnboardingPage() {
    const session = await getSession();
    if (!session) redirect("/iniciar-sesion?next=/organizador/activacion");
    if (session.role === "ORGANIZER") redirect("/organizador/resumen");
    if (session.role !== "ATTENDEE") redirect("/");
    return (
        <Suspense
            fallback={
                <AuthCard
                    title="Activa tu perfil"
                    description="Revisa las condiciones para organizar eventos en Meevent."
                >
                    <ScreenSkeleton label="Cargando condiciones…" kind="form" />
                </AuthCard>
            }
        >
            <OrganizerActivation />
        </Suspense>
    );
}

async function OrganizerActivation() {
    let versions;
    try {
        versions = await authApi.legalVersions();
    } catch {
        return (
            <AuthCard
                title="No pudimos cargar las condiciones"
                description="Tu cuenta sigue igual. Intenta nuevamente para activar tu perfil de organizador."
            >
                <Link
                    href="/organizador/activacion"
                    className="text-meevent-primary font-medium hover:underline"
                >
                    Reintentar
                </Link>
            </AuthCard>
        );
    }
    return (
        <AuthCard
            title="De una idea a un gran evento"
            description="Activa tu perfil de organizador y empieza desde tu propio dashboard."
            animatedBackground
        >
            <p className="mb-5 text-center text-sm leading-6 text-neutral-600">
                Tu cuenta sigue siendo la misma. Conservas tus métodos de acceso y tus funciones de
                asistente.
            </p>
            <OrganizerOnboardingForm version={versions.organizer_legal_version} />
            <Link
                href="/cuenta/ajustes"
                className="mt-6 block text-center text-sm text-neutral-500 hover:text-neutral-950"
            >
                Ahora no, volver a mi cuenta
            </Link>
        </AuthCard>
    );
}
