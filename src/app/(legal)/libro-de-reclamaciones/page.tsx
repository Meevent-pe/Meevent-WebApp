import Link from "next/link";
import { ArrowLeft, BookOpen, Mail } from "lucide-react";

export const metadata = { title: "Libro de Reclamaciones | Meevent" };

export default function ClaimsBookPage() {
    return (
        <main
            id="contenido-principal"
            tabIndex={-1}
            className="mx-auto max-w-3xl space-y-5 px-4 py-10 sm:px-6"
        >
            <Link
                href="/"
                className="text-meevent-ink inline-flex items-center gap-2 text-sm font-medium hover:underline"
            >
                <ArrowLeft className="size-4" aria-hidden="true" /> Volver a Meevent
            </Link>
            <section className="space-y-4 rounded-xl border border-rose-100 bg-rose-50/50 p-5 sm:p-7">
                <BookOpen className="text-meevent-ink size-6" aria-hidden="true" />
                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                    Libro de Reclamaciones
                </h1>
                <p className="text-sm leading-relaxed text-neutral-700">
                    El formulario del Libro de Reclamaciones todavía no está habilitado. Para
                    consultas de soporte, escríbenos por correo.
                </p>
                <a
                    href="mailto:team@meevent.com.pe"
                    className="text-meevent-ink inline-flex items-center gap-2 font-medium hover:underline"
                >
                    <Mail className="size-4" aria-hidden="true" /> team@meevent.com.pe
                </a>
            </section>
        </main>
    );
}
