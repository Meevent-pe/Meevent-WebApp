import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";
import { backendRequest } from "@/shared/services/backend-client.server";
import { complaintBookSchema } from "@/features/legal/complaint-contract";
import { ComplaintForm } from "@/features/legal/complaint-form";

export const metadata = {
    title: "Libro de Reclamaciones | Meevent",
    description: "Presenta un reclamo o una queja sobre tu experiencia en Meevent y recibe tu constancia.",
    alternates: { canonical: "/libro-de-reclamaciones" },
};

export default async function ClaimsBookPage() {
    const book = await backendRequest("/public/complaints/book")
        .then((value) => complaintBookSchema.parse(value))
        .catch(() => null);

    return (
        <main id="contenido-principal" tabIndex={-1} className="mx-auto max-w-3xl space-y-5 px-4 py-10 sm:px-6">
            <Link href="/" className="text-meevent-ink inline-flex items-center gap-2 text-sm font-medium hover:underline print:hidden">
                <ArrowLeft className="size-4" aria-hidden="true" /> Volver a Meevent
            </Link>
            <header className="space-y-3 rounded-xl border border-rose-100 bg-rose-50/50 p-5 sm:p-7">
                <BookOpen className="text-meevent-ink size-6" aria-hidden="true" />
                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Libro de Reclamaciones</h1>
                {book?.available && book.provider && (
                    <>
                        <dl className="grid gap-1 text-sm text-neutral-700">
                            <div><dt className="sr-only">Proveedor</dt><dd className="font-medium">{book.provider.name}</dd></div>
                            <div><dt className="inline font-medium">RUC </dt><dd className="inline">{book.provider.ruc}</dd></div>
                            <div><dt className="sr-only">Domicilio del proveedor</dt><dd>{book.provider.address}</dd></div>
                        </dl>
                        <p className="text-sm text-neutral-700">Responderemos dentro de un máximo de 15 días hábiles. Puedes consultar cómo tratamos tus datos en la <Link href="/politica-de-privacidad" className="text-meevent-ink underline">Política de Privacidad</Link>.</p>
                    </>
                )}
            </header>
            {book?.available && book.provider ? <ComplaintForm /> : (
                <p role="status" className="rounded-xl border bg-white p-5 text-sm text-neutral-700">
                    El formulario no está disponible en este momento. Para recibir ayuda, escríbenos a{" "}
                    <a href="mailto:team@meevent.com.pe" className="text-meevent-ink underline">team@meevent.com.pe</a>.
                </p>
            )}
        </main>
    );
}
