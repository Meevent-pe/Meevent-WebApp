import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { backendRequest, BackendApiError } from "@/shared/services/backend-client.server";
import { publicEventSchema } from "@/features/events/schemas/public-event.schemas";

export const dynamic = "force-dynamic";
export const metadata = { title: "Evento | Meevent" };
export default async function PublicEventPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    if (!/^[a-z0-9-]+$/.test(slug) || slug.length > 120) notFound();
    let event;
    try {
        event = publicEventSchema.parse(
            await backendRequest(`/public/events/${encodeURIComponent(slug)}`)
        );
    } catch (error) {
        if (error instanceof BackendApiError && error.status === 404) notFound();
        return (
            <main className="mx-auto max-w-3xl space-y-4 px-5 py-10">
                <Link href="/" className="underline">
                    Meevent
                </Link>
                <h1 className="text-xl font-semibold">No se pudo cargar el evento</h1>
                <p>Intenta recargar en unos minutos.</p>
            </main>
        );
    }
    const paused =
        event.salesBlockReason === "EVENT_UPDATE_PENDING" &&
        event.publicationStatus !== "CANCELLED";
    const date = (value: string) =>
        new Date(value).toLocaleString("es-PE", {
            dateStyle: "long",
            timeStyle: "short",
            timeZone: "America/Lima",
        });
    return (
        <main className="mx-auto max-w-3xl space-y-6 px-5 py-10">
            <Link href="/" className="text-meevent-primary font-semibold">
                Meevent
            </Link>
            {event.bannerUrl && (
                <div className="relative aspect-video overflow-hidden rounded-xl">
                    <Image src={event.bannerUrl} alt="" fill className="object-cover" />
                </div>
            )}
            <header className="space-y-2">
                <h1 className="text-3xl font-semibold">{event.title}</h1>
                <p className="text-sm text-neutral-600">
                    Organiza: {event.organizerDisplayName ?? "Organizador del evento"}
                </p>
            </header>
            {event.publicationStatus === "CANCELLED" ? (
                <section className="rounded-lg border border-red-200 bg-red-50 p-4">
                    <h2 className="font-semibold">Evento cancelado</h2>
                    <p>{event.cancellationReason}</p>
                </section>
            ) : paused ? (
                <section className="rounded-lg border bg-amber-50 p-4">
                    Estamos actualizando la información del evento. La compra está temporalmente
                    pausada. Vuelve a consultar en unos minutos.
                </section>
            ) : null}
            {!paused && (
                <section className="space-y-4">
                    <p className="whitespace-pre-wrap">{event.description}</p>
                    {event.startDate && <p>Inicio: {date(event.startDate)} (Lima)</p>}
                    {event.endDate && <p>Fin: {date(event.endDate)} (Lima)</p>}
                    {event.location && <p>{event.location}</p>}
                    <p className="text-sm text-neutral-600">
                        {event.situation} · Disponibilidad: {event.availability}
                    </p>
                </section>
            )}
            {!paused && event.ticketTypes.length > 0 && (
                <section className="space-y-3">
                    <h2 className="text-lg font-semibold">Tipos de entrada</h2>
                    {event.ticketTypes.map((ticket) => (
                        <article key={ticket.id} className="rounded-lg border p-4">
                            <h3 className="font-medium">{ticket.name}</h3>
                            <p>{ticket.description}</p>
                            <p>
                                {ticket.priceCents === 0
                                    ? "Gratis"
                                    : new Intl.NumberFormat("es-PE", {
                                          style: "currency",
                                          currency: "PEN",
                                      }).format(ticket.priceCents / 100)}
                            </p>
                        </article>
                    ))}
                </section>
            )}
            {event.salesEnabled &&
                event.publicationStatus === "PUBLISHED" &&
                !paused &&
                !event.salesBlockReason && (
                    <Link
                        className="bg-meevent-primary inline-block rounded-lg px-5 py-3 font-medium text-white"
                        href={`/eventos/${encodeURIComponent(event.slug)}/inscripcion`}
                    >
                        Reservar entradas
                    </Link>
                )}
        </main>
    );
}
