import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/features/auth/session.server";
import { accountApi } from "@/features/auth/server/account-api.server";
import { GoogleOAuthProvider } from "@/features/auth/components/google-oauth-provider";
import { AccountSettingsForm } from "@/features/auth/components/account-settings-form";
import { BackendApiError } from "@/shared/services/backend-client.server";

export const metadata = {
    title: "Configuración de acceso | Meevent",
    robots: { index: false, follow: false },
};
export default async function AccountSettingsPage() {
    const session = await getSession();
    if (!session) redirect("/login?next=/account/settings");
    let methods;
    try {
        methods = await accountApi.loginMethods(session.accessToken);
    } catch (error) {
        if (error instanceof BackendApiError && error.status === 401)
            redirect("/login?next=/account/settings");
        return (
            <main className="p-8">
                No se pudo consultar tu cuenta.{" "}
                <Link href="/account/settings" className="underline">
                    Reintentar
                </Link>
            </main>
        );
    }
    return (
        <main className="mx-auto max-w-2xl space-y-6 px-4 py-10">
            <Link
                className="underline"
                href={session.role === "ORGANIZER" ? "/organizer/dashboard" : "/"}
            >
                Volver
            </Link>
            <h1 className="text-2xl font-semibold">Configuración de acceso</h1>
            <p>{session.email}</p>
            <GoogleOAuthProvider>
                <AccountSettingsForm enabledMethods={methods.enabledMethods} />
            </GoogleOAuthProvider>
            {session.role === "ATTENDEE" && (
                <Link className="block underline" href="/organizer/onboarding">
                    Activar perfil de organizador
                </Link>
            )}
        </main>
    );
}
