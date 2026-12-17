import Link from "next/link";
import { notFound } from "next/navigation";
import { registrationHref } from "@/features/auth/lib/auth-navigation";
import { getSession } from "@/features/auth/session.server";

export const metadata = {
    title: "Prueba funcional de autenticación | Meevent",
    robots: { index: false, follow: false },
};
export default async function AuthPreviewPage() {
    if (process.env.NODE_ENV === "production") notFound();
    const session = await getSession();
    return (
        <main
            id="contenido-principal"
            tabIndex={-1}
            className="mx-auto max-w-2xl space-y-5 px-4 py-10"
        >
            <h1 className="text-2xl font-semibold">Prueba funcional de autenticación</h1>
            <p>
                Interfaz temporal para probar los contratos del backend, sin modificar la landing.
            </p>
            <p>
                {session
                    ? `Sesión local: ${session.email} (${session.role}). El backend valida vigencia y permisos en cada operación.`
                    : "Sin sesión local."}
            </p>
            <nav className="flex flex-col gap-3">
                {[
                    ["/registro", "Registrar asistente"],
                    [registrationHref("/organizador/activacion"), "Registrar organizador"],
                    ["/iniciar-sesion", "Iniciar sesión"],
                    ["/reenviar-verificacion", "Reenviar verificación"],
                    ["/recuperar-contrasena", "Recuperar contraseña"],
                    ["/cuenta/ajustes", "Configurar métodos de acceso / cerrar sesiones"],
                    [
                        "/organizador/activacion",
                        "Activar organizador desde una cuenta de asistente",
                    ],
                    ["/organizador/resumen", "Dashboard de organizador"],
                    ["/organizador/perfil", "Completar perfil"],
                    ["/organizador/eventos/nuevo", "Probar creación de eventos"],
                ].map(([href, label]) => (
                    <Link key={href} href={href} className="underline">
                        {label}
                    </Link>
                ))}
            </nav>
        </main>
    );
}
