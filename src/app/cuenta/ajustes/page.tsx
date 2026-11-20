import { KeyRound, Mail, Settings2, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/features/auth/session.server";
import { accountApi } from "@/features/auth/server/account-api.server";
import { GoogleOAuthProvider } from "@/features/auth/components/google-oauth-provider";
import { AccountSettingsForm } from "@/features/auth/components/account-settings-form";
import { JourneyError } from "@/features/admissions/components/journey-ui";
import { BackendApiError } from "@/shared/services/backend-client.server";

export const metadata = {
    title: "Ajustes de cuenta | Meevent",
    robots: { index: false, follow: false },
};

export default async function AccountSettingsPage() {
    const session = await getSession();
    if (!session) redirect("/iniciar-sesion?next=/cuenta/ajustes");
    if (session.role === "ORGANIZER") redirect("/organizador/ajustes");

    let methods: Awaited<ReturnType<typeof accountApi.loginMethods>> | null = null;
    try {
        methods = await accountApi.loginMethods(session.accessToken);
    } catch (error) {
        if (error instanceof BackendApiError && error.status === 401)
            redirect("/iniciar-sesion?next=/cuenta/ajustes");
    }

    return (
        <>
            <header className="flex items-start gap-3 sm:gap-4">
                <span className="text-meevent-ink grid size-11 shrink-0 place-items-center rounded-xl bg-[#f8e8ee] sm:size-13">
                    <Settings2 className="size-5 sm:size-6" aria-hidden="true" />
                </span>
                <div>
                    <h1 className="text-3xl font-bold tracking-[-.045em] sm:text-4xl">
                        Ajustes de cuenta
                    </h1>
                    <p className="mt-1 text-sm leading-6 text-neutral-600 sm:text-base">
                        Gestiona tus métodos de acceso y tus sesiones.
                    </p>
                </div>
            </header>
            {methods ? (
                <>
                    <section
                        className="grid gap-4 rounded-xl border border-[#ebdfe3] bg-linear-to-br from-[#fcf0f4] to-white p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:p-5"
                        aria-label="Métodos de acceso"
                    >
                        <div className="flex min-w-0 items-start gap-3">
                            <Mail
                                className="text-meevent-ink mt-0.5 size-5 shrink-0"
                                aria-hidden="true"
                            />
                            <div className="min-w-0">
                                <h2 className="text-sm font-semibold">Correo de acceso</h2>
                                <p className="mt-1 text-sm wrap-anywhere text-neutral-700">
                                    {session.email}
                                </p>
                            </div>
                        </div>
                        <ul className="grid gap-2 text-sm sm:border-l sm:border-[#ebdfe3] sm:pl-5">
                            <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                <KeyRound className="text-meevent-ink size-4" aria-hidden="true" />
                                <span className="font-medium">Contraseña</span>
                                <span className="text-neutral-700">
                                    {methods.enabledMethods.includes("PASSWORD")
                                        ? "Habilitada"
                                        : "Sin habilitar"}
                                </span>
                            </li>
                            <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                <ShieldCheck
                                    className="text-meevent-ink size-4"
                                    aria-hidden="true"
                                />
                                <span className="font-medium">Google</span>
                                <span className="text-neutral-700">
                                    {methods.enabledMethods.includes("GOOGLE")
                                        ? "Vinculado"
                                        : "Sin vincular"}
                                </span>
                            </li>
                        </ul>
                    </section>
                    <GoogleOAuthProvider>
                        <AccountSettingsForm
                            enabledMethods={methods.enabledMethods}
                            dashboard
                            compactPasswordHelp
                        />
                    </GoogleOAuthProvider>
                </>
            ) : (
                <div className="space-y-3">
                    <JourneyError message="No pudimos cargar tus métodos de acceso." />
                    <Link
                        href="/cuenta/ajustes"
                        className="text-meevent-ink text-sm font-semibold hover:underline"
                    >
                        Reintentar
                    </Link>
                </div>
            )}
        </>
    );
}
