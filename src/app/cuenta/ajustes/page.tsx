import { ArrowLeft, ArrowUpRight, CalendarDays } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/features/auth/session.server";
import { accountApi } from "@/features/auth/server/account-api.server";
import { AuthCard } from "@/features/auth/components/auth-card";
import { GoogleOAuthProvider } from "@/features/auth/components/google-oauth-provider";
import { AccountSettingsForm } from "@/features/auth/components/account-settings-form";
import { MeeventLogo } from "@/shared/components/ui/MeeventLogo";
import { BackendApiError } from "@/shared/services/backend-client.server";

export const metadata = { title: "Mi cuenta | Meevent", robots: { index: false, follow: false } };
export default async function AccountSettingsPage() {
    const session = await getSession();
    if (!session) redirect("/iniciar-sesion?next=/cuenta/ajustes");
    let methods;
    try {
        methods = await accountApi.loginMethods(session.accessToken);
    } catch (error) {
        if (error instanceof BackendApiError && error.status === 401)
            redirect("/iniciar-sesion?next=/cuenta/ajustes");
        return (
            <AuthCard
                title="No pudimos cargar tu cuenta"
                description="Tus cambios no se han enviado. Puedes intentarlo nuevamente en unos momentos."
            >
                <Link
                    href="/cuenta/ajustes"
                    className="text-meevent-primary font-medium hover:underline"
                >
                    Reintentar
                </Link>
            </AuthCard>
        );
    }
    const home = session.role === "ORGANIZER" ? "/organizador/resumen" : "/";
    return (
        <main className="meevent-account-ui min-h-screen bg-neutral-50 px-4 py-6 sm:px-8">
            <div className="mx-auto max-w-5xl">
                <header className="mb-10 flex items-center justify-between">
                    <Link
                        href={home}
                        className="text-meevent-primary w-28 sm:w-32"
                        aria-label="Meevent, volver"
                    >
                        <MeeventLogo className="h-auto w-full" />
                    </Link>
                    <Link
                        href={home}
                        className="flex items-center gap-2 text-sm text-neutral-600 hover:text-neutral-950"
                    >
                        <ArrowLeft className="size-4" aria-hidden="true" />
                        {session.role === "ORGANIZER" ? "Volver al dashboard" : "Volver al inicio"}
                    </Link>
                </header>
                <div className="mb-8">
                    <p className="text-meevent-primary text-xs font-semibold tracking-[0.15em] uppercase">
                        Tu espacio en Meevent
                    </p>
                    <h1 className="mt-2 text-3xl font-semibold tracking-tight">Mi cuenta</h1>
                    <p className="mt-2 text-sm text-neutral-500">
                        Administra tus accesos y mantén el control de tu cuenta.
                    </p>
                    <p className="mt-3 inline-block max-w-full rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm break-all text-neutral-700">
                        {session.email}
                    </p>
                </div>
                <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_17rem]">
                    <GoogleOAuthProvider>
                        <AccountSettingsForm enabledMethods={methods.enabledMethods} />
                    </GoogleOAuthProvider>
                    <aside className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 lg:sticky lg:top-6">
                        <span className="bg-meevent-primary/10 text-meevent-primary flex size-11 items-center justify-center rounded-xl">
                            <CalendarDays className="size-5" aria-hidden="true" />
                        </span>
                        <h2 className="text-lg font-semibold">
                            {session.role === "ATTENDEE"
                                ? "¿Tienes un evento en mente?"
                                : "Tus eventos, tu espacio"}
                        </h2>
                        <p className="text-sm leading-6 text-neutral-500">
                            {session.role === "ATTENDEE"
                                ? "Activa tu perfil de organizador sin crear otra cuenta. Mantendrás tus funciones de asistente."
                                : "Gestiona tus eventos y completa la información de tu organización desde el dashboard."}
                        </p>
                        {session.role !== "ARTIST" && (
                            <Link
                                href={
                                    session.role === "ATTENDEE"
                                        ? "/organizador/activacion"
                                        : "/organizador/resumen"
                                }
                                className="text-meevent-primary inline-flex items-center gap-2 text-sm font-semibold hover:underline"
                            >
                                {session.role === "ATTENDEE"
                                    ? "Quiero organizar"
                                    : "Ir al dashboard"}
                                <ArrowUpRight className="size-4" aria-hidden="true" />
                            </Link>
                        )}
                    </aside>
                </div>
            </div>
        </main>
    );
}
