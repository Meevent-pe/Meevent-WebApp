import Link from "next/link";
import { headers } from "next/headers";
import { EVENT_RETURN_PATH_HEADER, eventReturnPath } from "@/features/auth/lib/auth-navigation";
import { getSession } from "@/features/auth/session.server";
import { SwitchEventAccount } from "@/features/events/catalog/event-access-links";
import { MeeventLogo } from "@/shared/components/ui/MeeventLogo";
import { buttonVariants } from "@/shared/components/ui/button";

export default async function EventNotFound() {
    const [session, requestHeaders] = await Promise.all([getSession(), headers()]);
    const next = eventReturnPath(requestHeaders.get(EVENT_RETURN_PATH_HEADER));
    const query = next ? `?${new URLSearchParams({ next })}` : "";
    return (
        <main id="contenido-principal" tabIndex={-1} className="grid min-h-screen place-items-center bg-neutral-50 px-4 py-8">
            <article className="w-full max-w-md space-y-5 rounded-2xl border bg-white p-6 shadow-xs">
                <Link
                    href="/"
                    className="text-meevent-primary block w-28"
                    aria-label="Meevent, inicio"
                >
                    <MeeventLogo />
                </Link>
                <h1 className="text-2xl font-semibold">Evento no disponible</h1>
                <p className="text-sm text-neutral-600">
                    Si recibiste una invitación, verifica el enlace e inicia sesión con el mismo
                    correo al que te la enviaron.
                </p>
                {session ? (
                    <SwitchEventAccount loginHref={`/iniciar-sesion${query}`} />
                ) : (
                    <div className="flex flex-wrap gap-3">
                        <Link className={buttonVariants()} href={`/iniciar-sesion${query}`}>Iniciar sesión</Link>
                        <Link className={buttonVariants({ variant: "outline" })} href={`/registro${query}`}>Crear cuenta</Link>
                    </div>
                )}
                <Link
                    className="text-meevent-primary block text-sm font-medium hover:underline"
                    href="/"
                >
                    Explorar otros eventos
                </Link>
            </article>
        </main>
    );
}
