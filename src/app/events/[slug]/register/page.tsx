import Link from "next/link";
import { notFound } from "next/navigation";
import { backendRequest, BackendApiError } from "@/shared/services/backend-client.server";
import { publicEventSchema } from "@/features/events/schemas/public-event.schemas";
import { formFieldsSchema } from "@/features/events/schemas/workflow.schemas";
import { RegistrationForm } from "@/features/checkout/registration-form";

export const dynamic = "force-dynamic";
export const metadata = {
    title: "Reservar entradas | Meevent",
    robots: { index: false, follow: false },
    referrer: "no-referrer" as const,
};
export default async function RegisterPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    if (!/^[a-z0-9-]{1,120}$/.test(slug)) notFound();
    try {
        const event = publicEventSchema.parse(
            await backendRequest(`/public/events/${encodeURIComponent(slug)}`)
        );
        const questions = formFieldsSchema.parse(
            event.formSchemaJson ? JSON.parse(event.formSchemaJson) : []
        );
        return (
            <main className="mx-auto max-w-2xl space-y-6 px-5 py-10">
                <Link className="underline" href={`/events/${slug}`}>
                    Volver al evento
                </Link>
                <h1 className="text-2xl font-semibold">{event.title}</h1>
                {event.salesEnabled &&
                event.publicationStatus === "PUBLISHED" &&
                !event.salesBlockReason ? (
                    <RegistrationForm event={event} questions={questions} />
                ) : (
                    <p>Este evento no admite nuevas reservas en este momento.</p>
                )}
            </main>
        );
    } catch (error) {
        if (error instanceof BackendApiError && error.status === 404) notFound();
        return (
            <main className="mx-auto max-w-2xl p-8">
                <h1>No se pudo cargar el registro</h1>
                <p>Recarga el evento antes de continuar.</p>
            </main>
        );
    }
}
