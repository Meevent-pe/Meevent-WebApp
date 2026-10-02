import type { Metadata } from "next";
import Link from "next/link";
import { AuthBrand } from "@/features/auth/components/auth-brand";

export const metadata: Metadata = {
    title: "Términos y Condiciones | Meevent",
    robots: { index: false, follow: false },
};

export default function TermsPage() {
    return (
        <main className="min-h-screen bg-white px-6 py-12 text-[#1a1c1e]">
            <article className="mx-auto max-w-2xl space-y-8">
                <AuthBrand />
                <header className="space-y-3">
                    <h1 className="text-3xl font-medium">Términos y Condiciones</h1>
                    <p className="text-sm leading-6 text-neutral-600">
                        Vista provisional para las pruebas del MVP. El contenido legal definitivo se
                        publicará aquí; este resumen no lo sustituye.
                    </p>
                </header>
                <section className="space-y-3">
                    <h2 className="text-xl font-medium">Tu cuenta</h2>
                    <p className="leading-7">
                        Meevent permite acceder con contraseña o Google. Mantén tus credenciales
                        seguras y proporciona información correcta al registrar y completar tu
                        cuenta.
                    </p>
                </section>
                <section id="organizadores" className="space-y-3">
                    <h2 className="text-xl font-medium">Organizadores</h2>
                    <p className="leading-7">
                        Puedes crear una cuenta de organizador y acceder al dashboard. Para crear
                        eventos debes completar el perfil requerido y tener al menos 18 años. La
                        aceptación de las condiciones de organizador es independiente de la
                        aceptación general.
                    </p>
                </section>
                <section className="space-y-3">
                    <h2 className="text-xl font-medium">Privacidad</h2>
                    <p className="leading-7">
                        La política de privacidad y los detalles definitivos sobre el tratamiento de
                        datos se incorporarán a esta vista antes de la publicación del servicio.
                    </p>
                </section>
                <Link href="/" className="inline-block text-[#f2405c] underline underline-offset-2">
                    Volver a Meevent
                </Link>
            </article>
        </main>
    );
}
