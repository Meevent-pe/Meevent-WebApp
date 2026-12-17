import { ArrowUpRight, KeyRound, Mail, Settings, Ticket } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/features/auth/session.server";
import { accountApi } from "@/features/auth/server/account-api.server";
import { AccountSettingsForm } from "@/features/auth/components/account-settings-form";
import { GoogleOAuthProvider } from "@/features/auth/components/google-oauth-provider";
import { legalLinks } from "@/features/legal/links";
import { requireOrganizerProfile } from "@/features/organizer/server/current-profile.server";
import { FormAlert } from "@/shared/components/forms/form-alert";
import { buttonVariants } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { BackendApiError } from "@/shared/services/backend-client.server";

export const metadata = {
    title: "Ajustes de cuenta | Meevent",
    robots: { index: false, follow: false },
};
const path = "/organizador/ajustes";

export default async function OrganizerAccountSettings() {
    await requireOrganizerProfile();
    const session = (await getSession())!;
    const methods = await accountApi.loginMethods(session.accessToken).catch((error: unknown) => {
        if (error instanceof BackendApiError && error.status === 401)
            redirect(`/iniciar-sesion?next=${path}`);
        return null;
    });

    return (
        <div className="@container/settings space-y-6">
            <header className="flex items-start gap-3">
                <span className="text-meevent-ink grid size-10 shrink-0 place-items-center rounded-lg bg-rose-100/75 sm:size-11">
                    <Settings className="size-5" aria-hidden="true" />
                </span>
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">
                        Ajustes de cuenta
                    </h1>
                    <p className="mt-1 text-sm text-neutral-600">Gestiona el acceso a tu cuenta.</p>
                </div>
            </header>
            <div className="grid max-w-5xl items-start gap-4 @3xl/settings:grid-cols-[minmax(0,1fr)_17rem] @3xl/settings:gap-6">
                {methods ? (
                    <GoogleOAuthProvider>
                        <AccountSettingsForm enabledMethods={methods.enabledMethods} dashboard />
                    </GoogleOAuthProvider>
                ) : (
                    <div className="space-y-3">
                        <FormAlert
                            type="error"
                            message="No pudimos consultar tus métodos de acceso."
                        />
                        <a href={path} className={buttonVariants({ variant: "outline" })}>
                            Reintentar
                        </a>
                    </div>
                )}
                <aside aria-label="Datos de acceso">
                    <Card className="gap-0 rounded-lg border-neutral-200 bg-white py-0 shadow-none">
                        <div className="flex gap-3 p-4">
                            <span className="text-meevent-ink grid size-9 shrink-0 place-items-center rounded-lg bg-rose-50">
                                <Mail className="size-4" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                                <h2 className="text-sm font-semibold">Correo de acceso</h2>
                                <p className="mt-1 text-sm wrap-anywhere text-neutral-700">
                                    {session.email}
                                </p>
                            </div>
                        </div>
                        {methods && (
                            <section
                                aria-labelledby="account-methods-heading"
                                className="border-t border-neutral-100 px-4 py-3"
                            >
                                <h2
                                    id="account-methods-heading"
                                    className="text-xs font-medium text-neutral-600"
                                >
                                    Métodos de acceso
                                </h2>
                                <dl className="mt-1 divide-y divide-neutral-100">
                                    {[
                                        {
                                            name: "Contraseña",
                                            icon: (
                                                <KeyRound
                                                    className="text-meevent-ink size-4"
                                                    aria-hidden="true"
                                                />
                                            ),
                                            active: methods.enabledMethods.includes("PASSWORD"),
                                            on: "Habilitada",
                                            off: "Sin contraseña",
                                        },
                                        {
                                            name: "Google",
                                            icon: (
                                                <Image
                                                    src="/auth/google.svg"
                                                    alt=""
                                                    width={16}
                                                    height={16}
                                                />
                                            ),
                                            active: methods.enabledMethods.includes("GOOGLE"),
                                            on: "Vinculado",
                                            off: "Sin vincular",
                                        },
                                    ].map(({ name, icon, active, on, off }) => (
                                        <div
                                            key={name}
                                            className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                                        >
                                            <dt className="flex items-center gap-2 text-sm font-medium">
                                                {icon}
                                                {name}
                                            </dt>
                                            <dd>
                                                <Badge
                                                    variant="outline"
                                                    className={
                                                        active
                                                            ? "border-emerald-100 bg-emerald-50 text-emerald-800"
                                                            : "border-neutral-200 bg-neutral-50 text-neutral-600"
                                                    }
                                                >
                                                    {active ? on : off}
                                                </Badge>
                                            </dd>
                                        </div>
                                    ))}
                                </dl>
                            </section>
                        )}
                        <Link
                            href="/cuenta/entradas"
                            className="text-meevent-ink flex items-center gap-2 border-t border-neutral-100 px-4 py-3 text-sm font-medium hover:bg-rose-50/50"
                        >
                            <Ticket className="size-4" aria-hidden="true" /> Mis entradas
                            <ArrowUpRight className="ml-auto size-3.5" aria-hidden="true" />
                        </Link>
                    </Card>
                </aside>
            </div>
            <nav aria-label="Documentos legales" className="flex max-w-5xl flex-wrap gap-x-5 gap-y-2 border-t border-neutral-200 pt-4 text-sm text-neutral-600">
                {Object.values(legalLinks).map(({ href, label }) => (
                    <Link key={href} href={href} className="hover:text-meevent-ink hover:underline">
                        {label}
                    </Link>
                ))}
            </nav>
        </div>
    );
}
